
-- Preserve original schedule and historical results. No round is ended by this migration.
alter table public.unibix_cbt_rounds add column ended_at timestamptz;
alter table public.unibix_cbt_rounds add constraint unibix_cbt_early_end_valid check(ended_at is null or (state='closed' and ended_at between opens_at and closes_at));
alter table public.unibix_cbt_round_attempts add column answers jsonb check(answers is null or jsonb_typeof(answers)='object');
-- Existing historical legacy answers were not persisted. Never manufacture them.
create function public.unibix_cbt_end_round(p_round uuid,p_revision integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; selected uuid; ended timestamptz;
begin
 select active_round_id into selected from public.unibix_launch_controls where feature='weeklyCbt' for update;
 if not found then raise exception 'round_not_found';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round for update;
 if not found then raise exception 'round_not_found';end if;
 if p_revision is distinct from r.draft_revision then raise exception 'stale_round_revision';end if;
 ended:=least(clock_timestamp(),r.closes_at);
 if selected is distinct from r.id or r.state<>'open' or r.archived_at is not null or ended<r.opens_at
 then raise exception 'round_not_endable';end if;
 update public.unibix_cbt_rounds set ended_at=ended,state='closed',draft_revision=draft_revision+1 where id=r.id returning * into r;
 return jsonb_build_object('id',r.id,'state',r.state,'draft_revision',r.draft_revision,'archived_at',r.archived_at,'ended_at',r.ended_at);
end $$;
revoke all on function public.unibix_cbt_end_round(uuid,integer) from public,anon,authenticated;
grant execute on function public.unibix_cbt_end_round(uuid,integer) to service_role;

create or replace function public.unibix_cbt_guard_round() returns trigger
language plpgsql security invoker set search_path='' as $$
declare a uuid; privileged boolean; selected uuid;
begin
 if old.ended_at is distinct from new.ended_at then
  select current_user=pg_get_userbyid(proowner) into privileged from pg_proc where oid='public.unibix_cbt_end_round(uuid,integer)'::regprocedure;
  select active_round_id into selected from public.unibix_launch_controls where feature='weeklyCbt';
  if privileged is distinct from true or old.state<>'open' or new.state<>'closed' or old.ended_at is not null
    or new.ended_at is null or new.ended_at<old.opens_at or new.ended_at>least(clock_timestamp(),old.closes_at)
    or selected is distinct from old.id or old.archived_at is distinct from new.archived_at or new.draft_revision<>old.draft_revision+1
    or (new.id,new.slug,new.title,new.opens_at,new.closes_at,new.duration_seconds,new.builder_version)
       is distinct from (old.id,old.slug,old.title,old.opens_at,old.closes_at,old.duration_seconds,old.builder_version)
  then raise exception 'round_not_endable';end if;
  for a in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id
    where t.round_id=old.id and x.submitted_at is null order by x.id
  loop perform public.unibix_cbt_builder_seal(a,new.ended_at);end loop;
  update public.unibix_cbt_round_attempts set submitted_at=least(deadline,new.ended_at),score=0 where round_id=old.id and submitted_at is null;
  return new;
 end if;
 if old.builder_version<>new.builder_version then raise exception 'round_version_locked';end if;
 if old.state='closed' then raise exception 'round_closed';end if;
 -- For privileged lifecycle transitions only, confirm owner of the narrowly scoped definer RPC.
 -- This uses the database role, not a forgeable request header or custom GUC.
 if old.archived_at is distinct from new.archived_at or (old.state='open' and new.state='draft') then
  select current_user=pg_get_userbyid(proowner) into privileged from pg_proc where oid='public.unibix_cbt_manage_round(uuid,integer,text)'::regprocedure;
  if privileged is distinct from true or new.draft_revision<>old.draft_revision+1 or
    (new.id,new.slug,new.title,new.opens_at,new.closes_at,new.duration_seconds) is distinct from (old.id,old.slug,old.title,old.opens_at,old.closes_at,old.duration_seconds)
    or public.unibix_cbt_round_has_history(old.id) then raise exception 'round_lifecycle_locked';end if;
  select active_round_id into selected from public.unibix_launch_controls where feature='weeklyCbt';
  if old.state='open' and new.state='draft' then
   if old.archived_at is not null or new.archived_at is not null or old.opens_at<=clock_timestamp() or selected is distinct from old.id
   or exists(select 1 from public.unibix_cbt_builder_pool p join public.unibix_cbt_builder_tracks t on t.id=p.track_id where t.round_id=old.id)
   then raise exception 'round_not_unschedulable';end if;
  elsif old.state<>'draft' or new.state<>'draft' or selected is not distinct from old.id
   then raise exception 'round_lifecycle_locked';
  end if;
  return new;
 end if;
 if old.archived_at is not null then raise exception 'round_archived';end if;
 if old.state='open' and (new.state<>'closed' or
   (new.id,new.slug,new.title,new.opens_at,new.closes_at,new.duration_seconds) is distinct from
   (old.id,old.slug,old.title,old.opens_at,old.closes_at,old.duration_seconds)) then raise exception 'round_locked';end if;
 if old.state='open' and new.state='closed' and clock_timestamp()<old.closes_at then raise exception 'round_not_ended';end if;
 if old.state='draft' then
  if new.state='closed' then raise exception 'invalid_round_transition';end if;
  if new.state='open' then
   if old.builder_version=1 then perform public.unibix_cbt_builder_snapshot(old.id);
   elsif (select count(*) from public.unibix_cbt_round_questions q where q.round_id=old.id)<15 then raise exception 'round_question_bank_incomplete';end if;
  end if;
 elsif old.builder_version=1 and new.state='closed' then
  if clock_timestamp()<old.closes_at then raise exception 'round_not_ended';end if;
  for a in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id
    where t.round_id=old.id and x.submitted_at is null order by x.id
  loop perform public.unibix_cbt_builder_seal(a,clock_timestamp());end loop;
 end if;
 return new;
end $$;

create or replace function public.unibix_cbt_submit(p_round uuid,p_user uuid,p_attempt uuid,p_answers jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  r public.unibix_cbt_rounds%rowtype;
  a public.unibix_cbt_round_attempts%rowtype;
  t timestamptz;
  n integer;
begin
  select * into r from public.unibix_cbt_rounds where id = p_round for share;
  select * into a from public.unibix_cbt_round_attempts
  where id = p_attempt and user_id = p_user and round_id = p_round for update;
  if a.id is null then raise exception 'attempt_not_found'; end if;
  if a.submitted_at is not null then return jsonb_build_object('submittedAt',a.submitted_at); end if;
  t := clock_timestamp();
  if r.state <> 'open' or t > a.deadline or t > r.closes_at then raise exception 'attempt_closed'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then raise exception 'invalid_answers'; end if;
  if exists (
    select 1 from jsonb_each(p_answers) e(key,value)
    left join public.unibix_cbt_round_questions q on q.round_id = p_round and q.position::text = e.key
    where q.position is null or e.value not in ('1'::jsonb,'2'::jsonb,'3'::jsonb,'4'::jsonb)
  ) then raise exception 'invalid_answers'; end if;
  select count(*)::integer into n from public.unibix_cbt_round_questions q
  where q.round_id = p_round and p_answers -> (q.position::text) = to_jsonb(q.correct_option);
  update public.unibix_cbt_round_attempts set score = n, submitted_at = t, answers = p_answers where id = a.id;
  return jsonb_build_object('submittedAt',t);
end;
$$;


-- Service-role only; pseudonymous identifiers are derived from attempt ID, not student account ID.
create function public.unibix_cbt_admin_rows(p_round uuid)
returns table("attemptId" uuid,label text,track text,"trackKind" text,"prizeEligible" boolean,"startedAt" timestamptz,deadline timestamptz,"submittedAt" timestamptz,score integer,total integer,status text,rank integer,"elapsedSeconds" integer,"signalCount" integer)
language sql stable security invoker set search_path='' as $$
 with base as (select a.id as "attemptId",coalesce((select case when count(*)=1 then nullif(left(btrim(min(up.name)),64),'') end from public.user_profiles up where up.auth_user_id=a.user_id),'Student')||' · '||substr(replace(a.id::text,'-',''),1,10) label,'Legacy challenge'::text track,'legacy'::text "trackKind",true "prizeEligible",a.started_at "startedAt",a.deadline,a.submitted_at "submittedAt",a.score,
 (select count(*)::integer from public.unibix_cbt_round_questions q where q.round_id=a.round_id) total,
 case when a.submitted_at is not null then 'submitted' when a.deadline<=now() then 'expired' else 'ongoing' end status,a.round_id lane,0 "signalCount"
 from public.unibix_cbt_round_attempts a where a.round_id=p_round
 union all
 select a.id,coalesce((select case when count(*)=1 then nullif(left(btrim(min(up.name)),64),'') end from public.user_profiles up where up.auth_user_id=a.user_id),'Student')||' · '||substr(replace(a.id::text,'-',''),1,10),t.title,t.kind,t.prize_eligible,a.started_at,a.deadline,a.submitted_at,a.score,t.question_count,
 case when a.submitted_at is not null then 'submitted' when a.deadline<=now() then 'expired' else 'ongoing' end,a.track_id,(select coalesce(sum(s.count),0)::integer from public.unibix_cbt_builder_signals s where s.attempt_id=a.id)
 from public.unibix_cbt_builder_attempts a join public.unibix_cbt_builder_tracks t on t.id=a.track_id where t.round_id=p_round)
 select b."attemptId",b.label,b.track,b."trackKind",b."prizeEligible",b."startedAt",b.deadline,b."submittedAt",b.score,b.total,b.status,
 case when b."submittedAt" is not null then dense_rank() over(partition by b.lane order by b.score desc nulls last)::integer end,
 case when b."submittedAt" is not null then greatest(0,floor(extract(epoch from (b."submittedAt"-b."startedAt")))::integer) end,b."signalCount" from base b
$$;
create function public.unibix_cbt_admin_report(p_round uuid,p_offset integer,p_limit integer)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('round',jsonb_build_object('id',r.id,'title',r.title,'state',r.state,'opens_at',r.opens_at,'closes_at',r.closes_at,'ended_at',r.ended_at,'archived_at',r.archived_at,'draft_revision',r.draft_revision,'builder_version',r.builder_version),
 'summary',(select jsonb_build_object('attempts',count(*),'submitted',count(*) filter(where status='submitted'),'ongoing',count(*) filter(where status='ongoing'),'expired',count(*) filter(where status='expired')) from public.unibix_cbt_admin_rows(r.id)),
 'leaderboardPublished',exists(select 1 from public.unibix_cbt_leaderboard_releases where round_id=r.id),
 'rewardCount',coalesce((select awarded_count from public.unibix_cbt_airtime_rewards where round_id=r.id),0),
 'total',(select count(*) from public.unibix_cbt_admin_rows(r.id)),
 'rows',(select coalesce(jsonb_agg(to_jsonb(x) order by x."prizeEligible" desc,x.rank nulls last,x.score desc nulls last,x."startedAt" desc,x."attemptId"),'[]'::jsonb) from (select * from public.unibix_cbt_admin_rows(r.id) order by "prizeEligible" desc,rank nulls last,score desc nulls last,"startedAt" desc,"attemptId" limit greatest(1,least(coalesce(p_limit,30),100)) offset greatest(0,least(coalesce(p_offset,0),100000))) x))
 from public.unibix_cbt_rounds r where r.id=p_round
$$;
create function public.unibix_cbt_admin_attempt(p_round uuid,p_attempt uuid)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare item record; r public.unibix_cbt_rounds%rowtype; answers jsonb; qs jsonb;
begin
 select * into r from public.unibix_cbt_rounds where id=p_round;
 if not found then return null;end if;
 select * into item from public.unibix_cbt_admin_rows(p_round) where "attemptId"=p_attempt;
 if not found then return null;end if;
 if r.builder_version=1 then
  select a.answers into answers from public.unibix_cbt_builder_attempts a join public.unibix_cbt_builder_tracks t on t.id=a.track_id where a.id=p_attempt and t.round_id=p_round;
  select jsonb_agg(jsonb_build_object('position',q.position,'prompt',q.prompt,'options',q.options,
    'selectedOption',answers->q.position::text,'correctOption',case when r.state='closed' then q.correct_option end,
    'isCorrect',case when r.state='closed' and item."submittedAt" is not null then coalesce(answers->q.position::text=to_jsonb(q.correct_option),false) end) order by q.position)
   into qs from public.unibix_cbt_builder_questions q where q.attempt_id=p_attempt;
 else
  select a.answers into answers from public.unibix_cbt_round_attempts a where a.id=p_attempt and a.round_id=p_round;
  select jsonb_agg(jsonb_build_object('position',q.position,'prompt',q.prompt,'options',q.options,
    'selectedOption',answers->q.position::text,'correctOption',case when r.state='closed' then q.correct_option end,
    'isCorrect',case when r.state='closed' and answers is not null and item."submittedAt" is not null then coalesce(answers->q.position::text=to_jsonb(q.correct_option),false) end) order by q.position)
   into qs from public.unibix_cbt_round_questions q where q.round_id=p_round;
 end if;
 return to_jsonb(item)||jsonb_build_object('questions',coalesce(qs,'[]'::jsonb),'answersAvailable',answers is not null,
 'signals',case when r.builder_version=1 then (select coalesce(jsonb_agg(jsonb_build_object('kind',s.kind,'count',s.count) order by s.kind),'[]'::jsonb) from public.unibix_cbt_builder_signals s where s.attempt_id=p_attempt) else '[]'::jsonb end);
end $$;
revoke all on function public.unibix_cbt_admin_rows(uuid),public.unibix_cbt_admin_report(uuid,integer,integer),public.unibix_cbt_admin_attempt(uuid,uuid) from public,anon,authenticated;
grant execute on function public.unibix_cbt_admin_rows(uuid),public.unibix_cbt_admin_report(uuid,integer,integer),public.unibix_cbt_admin_attempt(uuid,uuid) to service_role;

-- Effective end only unlocks an explicitly released closed-round result. Original schedule remains unchanged.
CREATE OR REPLACE FUNCTION public.unibix_cbt_builder_leaderboard(p_round uuid, p_track uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare tr public.unibix_cbt_builder_tracks%rowtype; standings jsonb;
begin
 if not exists(select 1 from public.unibix_cbt_rounds r join public.unibix_cbt_leaderboard_releases l on l.round_id=r.id where r.id=p_round and r.builder_version=1 and r.state='closed' and coalesce(r.ended_at,r.closes_at)<=now() and l.released_at<=now()) then return null;end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 select coalesce(jsonb_agg(jsonb_build_object('place',placement,'score',score,'label',label) order by placement,label),'[]'::jsonb) into standings from (
   select * from (select dense_rank() over(order by score desc) placement,score,'Student '||substr(replace(id::text,'-',''),1,10) label
   from public.unibix_cbt_builder_attempts where track_id=tr.id and submitted_at is not null) ranked where placement<=10 order by placement,label limit 100
 ) top_scores;
 return standings;
end $function$;

-- Effective end only unlocks an explicitly released closed-round result. Original schedule remains unchanged.
CREATE OR REPLACE FUNCTION public.unibix_cbt_builder_status(p_round uuid, p_user uuid, p_track uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.unibix_cbt_rounds%rowtype; tr public.unibix_cbt_builder_tracks%rowtype; a public.unibix_cbt_builder_attempts%rowtype; idd uuid; released boolean; choices jsonb; n timestamptz:=clock_timestamp();
begin
 if p_user is null then raise exception 'identity_required';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round and builder_version=1 for share;
 if not found or r.state='draft' then raise exception 'round_not_open';end if;
 tr:=public.unibix_cbt_builder_pick(p_round,p_track);
 for idd in select x.id from public.unibix_cbt_builder_attempts x join public.unibix_cbt_builder_tracks t on t.id=x.track_id
 where t.round_id=p_round and x.user_id=p_user and x.submitted_at is null and x.deadline<=n order by x.id
 loop perform public.unibix_cbt_builder_seal(idd,n);end loop;
 released:=r.state='closed' and coalesce(r.ended_at,r.closes_at)<=n and exists(select 1 from public.unibix_cbt_leaderboard_releases where round_id=p_round and released_at<=n);
 select * into a from public.unibix_cbt_builder_attempts where track_id=tr.id and user_id=p_user;
 select jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'kind',t.kind,'prizeEligible',t.prize_eligible,'questionCount',t.question_count,'duration_seconds',t.duration_seconds,
 'attempt',case when x.id is not null then jsonb_build_object('deadline',x.deadline,'submitted_at',x.submitted_at) end,
 'result',case when released and x.submitted_at is not null then jsonb_build_object('score',x.score,'total',t.question_count) end)
 order by t.kind,t.title,t.id) into choices
 from public.unibix_cbt_builder_tracks t left join public.unibix_cbt_builder_attempts x on x.track_id=t.id and x.user_id=p_user where t.round_id=p_round;
 return jsonb_build_object('round',jsonb_build_object('id',r.id,'title',r.title,'state',r.state,'opens_at',r.opens_at,'closes_at',r.closes_at,'ended_at',r.ended_at,'duration_seconds',tr.duration_seconds,'questionCount',tr.question_count),
 'trackId',tr.id,'tracks',choices,'attempt',case when a.id is not null then jsonb_build_object('deadline',a.deadline,'submitted_at',a.submitted_at) end,
 'leaderboardReleased',released,'result',case when released and a.submitted_at is not null then jsonb_build_object('score',a.score,'total',tr.question_count) end,'serverNow',n);
end $function$;

-- Effective end only unlocks an explicitly released closed-round result. Original schedule remains unchanged.
CREATE OR REPLACE FUNCTION public.unibix_cbt_leaderboard(p_round uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select case when exists (
    select 1 from public.unibix_cbt_rounds r
    join public.unibix_cbt_leaderboard_releases l on l.round_id = r.id
    where r.id = p_round and r.state = 'closed' and coalesce(r.ended_at,r.closes_at) <= now() and l.released_at <= now()
  ) then coalesce((
    with ranked as (
      select dense_rank() over(order by a.score desc) as placement, a.score,
        ('Student ' || substr(replace(a.id::text, '-', ''),1,10)) as label
      from public.unibix_cbt_round_attempts a where a.round_id = p_round and a.submitted_at is not null
    )
    select jsonb_agg(jsonb_build_object('place',placement,'score',score,'label',label) order by placement,label)
    from (select * from ranked where placement <= 10 order by placement,label limit 100) top_scores
  ), '[]'::jsonb) else null end;
$function$;
