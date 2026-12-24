-- Released, privacy-minimised standings. No grants, winner assignment, or public results are changed.
-- Keep the active selector, effective-end and explicit human release checks in the same snapshot.
create function public.unibix_cbt_released_standings(p_round uuid,p_track uuid default null)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
 r public.unibix_cbt_rounds%rowtype;
 t public.unibix_cbt_builder_tracks%rowtype;
 v_track uuid;
 v_total integer;
 v_lane text;
 v_now timestamptz:=now();
 v_rows jsonb;
 v_ai_count integer;
 v_airtime_count integer:=0;
begin
 select rr.* into r from public.unibix_cbt_rounds rr
 join public.unibix_launch_controls c on c.feature='weeklyCbt' and c.enabled and c.active_round_id=rr.id
 join public.unibix_cbt_leaderboard_releases rel on rel.round_id=rr.id
 where rr.id=p_round and rr.state='closed' and rr.archived_at is null and rr.paused_at is null
 and coalesce(rr.ended_at,rr.effective_closes_at,rr.closes_at)<=v_now and rel.released_at<=v_now;
 if not found then return null; end if;
 if r.builder_version not in (0,1) then return null; end if;
 if r.builder_version=1 then
   t:=public.unibix_cbt_builder_pick(r.id,p_track);
   v_track:=t.id; v_total:=t.question_count;
   v_lane:=case when t.kind='mixed' and t.prize_eligible then 'official' else 'revision' end;
   -- Public callers omit the track and can obtain only the official mixed competition.
   if p_track is null and v_lane<>'official' then return null; end if;
 else
   if p_track is not null then raise exception 'invalid_track'; end if;
   select count(*)::integer into v_total from public.unibix_cbt_round_questions where round_id=r.id;
   v_lane:='official';
   -- Existing airtime records attest assignment only, not individual delivery. Never infer recipients.
   select coalesce(max(awarded_count),0) into v_airtime_count from public.unibix_cbt_airtime_rewards
   where round_id=r.id and awarded_at<=v_now;
 end if;
 if v_total is null or v_total not between 1 and 30 then return null; end if;
 with eligible as (
   select a.id,a.user_id,a.score from public.unibix_cbt_round_attempts a
    where r.builder_version<>1 and a.round_id=r.id and a.submitted_at is not null and a.score between 0 and v_total
   union all
   select a.id,a.user_id,a.score from public.unibix_cbt_builder_attempts a
    where r.builder_version=1 and a.track_id=v_track and a.submitted_at is not null and a.score between 0 and v_total
 ), ranked as (
   select e.*,dense_rank() over(order by e.score desc)::integer place from eligible e
 ), with_awards as (
   select x.*,case when v_lane='official' then aw.units end ai_units
   from ranked x left join public.unibix_cbt_ai_awards aw on aw.round_id=r.id
    and aw.attempt_id=x.id and aw.recipient=x.user_id and aw.award_type='ai_credits'
    and aw.units between 1 and 20 and aw.awarded_at<=v_now and x.place=1 and x.score>0
 ), masked_rows as (
   -- Only a single identity-bound student profile may supply the mask. Strict ASCII alphabetic
   -- prefixes avoid revealing email/phone-like inputs or unsafe Unicode fragments; all else is anonymous.
   -- Never expose the source name, email, attempt UUID, user UUID, response content, signals or timings.
   select a.id,a.place,a.score,a.ai_units,
    case when p.name ~ '^[A-Za-z]{3}[A-Za-z ''-]{0,61}$'
      and lower(p.name) !~ '^(https?|www|student|anonymous|guest|unknown)( |$)'
     then upper(left(p.name,1))||lower(substr(p.name,2,1))||'•••' else '•••••' end label
   from (select * from with_awards where place<=10 order by place,id limit 100) a
   left join lateral (select case when count(*)=1 then btrim(min(up.name)) end name
       from public.user_profiles up where up.auth_user_id=a.user_id) p on true
 )
 select coalesce((select jsonb_agg(jsonb_build_object(
   'place',place,'label',label,'score',score,'total',v_total,'aiCreditsAwarded',ai_units
 ) order by place,id) from masked_rows),'[]'::jsonb),
 (select count(ai_units)::integer from with_awards)
 into v_rows,v_ai_count;
 return jsonb_build_object('lane',v_lane,'roundTitle',left(r.title,160),'standings',v_rows,
 'aiAwardedCount',v_ai_count,'airtimeAssignedCount',v_airtime_count);
end $$;
revoke all on function public.unibix_cbt_released_standings(uuid,uuid) from public,anon,authenticated;
grant execute on function public.unibix_cbt_released_standings(uuid,uuid) to service_role;
