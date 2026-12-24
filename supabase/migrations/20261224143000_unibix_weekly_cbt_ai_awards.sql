-- Durable, additive, reviewed official-lane AI prizes. Deployment awards no credits.
create table public.unibix_cbt_ai_awards(
 id uuid primary key default gen_random_uuid(),
 round_id uuid not null references public.unibix_cbt_rounds(id),
 attempt_id uuid not null,
 recipient uuid not null,
 award_type text not null default 'ai_credits' check(award_type='ai_credits'),
 units integer not null check(units between 1 and 20),
 awarded_by uuid not null,
 awarded_at timestamptz not null default clock_timestamp(),
 unique(round_id,recipient,award_type),
 unique(round_id,attempt_id,award_type)
);
alter table public.unibix_cbt_ai_awards enable row level security;
revoke all on public.unibix_cbt_ai_awards from public,anon,authenticated,service_role;
grant select on public.unibix_cbt_ai_awards to service_role;
create index unibix_cbt_ai_awards_recipient_idx on public.unibix_cbt_ai_awards(recipient,awarded_at,id);
alter table public.plus_usage add column challenge_ai_award_id uuid references public.unibix_cbt_ai_awards(id),
 add constraint unibix_challenge_ai_usage_kind check(challenge_ai_award_id is null or kind='ai');
create index plus_usage_cbt_award_idx on public.plus_usage(challenge_ai_award_id) where challenge_ai_award_id is not null;
-- Linkage is immutable across direct/queued settlement; failed pending credits are refunded via existing state.
create function public.unibix_cbt_ai_usage_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' and new.challenge_ai_award_id is distinct from old.challenge_ai_award_id then raise exception 'award_usage_locked';end if;
 if tg_op='UPDATE' and old.challenge_ai_award_id is not null and (new.ticket,new.subject,new.kind) is distinct from (old.ticket,old.subject,old.kind) then raise exception 'award_usage_locked';end if;
 if tg_op='DELETE' and old.challenge_ai_award_id is not null then raise exception 'award_usage_locked';end if;
 if tg_op='DELETE' then return old;end if;
 if new.challenge_ai_award_id is not null and not exists(select 1 from public.unibix_cbt_ai_awards a where a.id=new.challenge_ai_award_id and a.recipient::text=new.subject) then raise exception 'award_usage_owner_mismatch';end if;
 return new;
end $$;
create trigger unibix_cbt_ai_usage_guard before insert or update or delete on public.plus_usage for each row execute function public.unibix_cbt_ai_usage_guard();
revoke all on function public.unibix_cbt_ai_usage_guard() from public,anon,authenticated;
grant execute on function public.unibix_cbt_ai_usage_guard() to service_role;

create function public.unibix_cbt_ai_award_remaining(p_user uuid) returns integer
language sql stable security invoker set search_path='' as $$
 select coalesce(sum(greatest(0,a.units-(select count(*) from public.plus_usage u where u.challenge_ai_award_id=a.id and u.state<>'failed'))),0)::integer
 from public.unibix_cbt_ai_awards a where a.recipient=p_user
$$;
revoke all on function public.unibix_cbt_ai_award_remaining(uuid) from public,anon,authenticated;
grant execute on function public.unibix_cbt_ai_award_remaining(uuid) to service_role;

create function public.unibix_cbt_award_ai(p_actor uuid,p_round uuid,p_attempt uuid,p_units integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.unibix_cbt_rounds%rowtype; winner record; recipient_id uuid; prior public.unibix_cbt_ai_awards%rowtype;
begin
 if p_actor is null or p_round is null or p_attempt is null or p_units is null or p_units not between 1 and 20 then raise exception 'invalid_ai_award';end if;
 select * into r from public.unibix_cbt_rounds where id=p_round and state='closed' and coalesce(ended_at,closes_at)<=clock_timestamp() for share;
 if not found then raise exception 'award_round_not_closed';end if;
 select * into winner from public.unibix_cbt_admin_rows(p_round) where "attemptId"=p_attempt;
 if not found or not winner."prizeEligible" or winner.rank is distinct from 1 or winner."submittedAt" is null or coalesce(winner.score,0)<=0 then raise exception 'award_not_winner';end if;
 if r.builder_version=1 then
  select a.user_id into recipient_id from public.unibix_cbt_builder_attempts a join public.unibix_cbt_builder_tracks t on t.id=a.track_id
  where a.id=p_attempt and t.round_id=p_round and t.kind='mixed' and t.prize_eligible;
 else select a.user_id into recipient_id from public.unibix_cbt_round_attempts a where a.id=p_attempt and a.round_id=p_round;end if;
 if recipient_id is null then raise exception 'award_not_winner';end if;
 -- Serialize with the existing global AI reservation lock. This protects concurrent award retries and consumption.
 perform pg_advisory_xact_lock(413327,10);
 select * into prior from public.unibix_cbt_ai_awards where round_id=p_round and recipient=recipient_id and award_type='ai_credits';
 if found then
  if prior.attempt_id<>p_attempt or prior.units<>p_units then raise exception 'award_already_granted';end if;
  return jsonb_build_object('attemptId',prior.attempt_id,'units',prior.units,'awardedAt',prior.awarded_at,'alreadyAwarded',true);
 end if;
 if (public.plus_access(recipient_id)->>'ai') is null then raise exception 'award_meter_inactive';end if;
 insert into public.unibix_cbt_ai_awards(round_id,attempt_id,recipient,units,awarded_by) values(p_round,p_attempt,recipient_id,p_units,p_actor) returning * into prior;
 return jsonb_build_object('attemptId',prior.attempt_id,'units',prior.units,'awardedAt',prior.awarded_at,'alreadyAwarded',false);
end $$;
revoke all on function public.unibix_cbt_award_ai(uuid,uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.unibix_cbt_award_ai(uuid,uuid,uuid,integer) to service_role;

-- Preserve all existing policy and budget logic from the shared meter; only add durable balance.
CREATE OR REPLACE FUNCTION public.plus_access(p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.plus_policy; verified timestamptz; early boolean; trial timestamptz; expiry timestamptz; paid boolean;
 d date:=(now() at time zone 'Africa/Lagos')::date; sets int; ai int; bonus int; extra int; guides int; level text; award_remaining int;
begin
 select * into strict p from public.plus_policy;
 select email_confirmed_at into verified from auth.users where id=p_user and deleted_at is null and not is_anonymous;
 if verified is null then raise exception 'verified account required'; end if;
 early:=verified<=p.activated;
 trial:=case when early then p.activated+make_interval(days=>p.transition_days) else verified+make_interval(days=>p.trial_days) end;
 select max(expires) into expiry from public.plus_ledger where owner_id=p_user and status='paid';
 paid:=coalesce(expiry>now(),false);
 level:=case when paid then 'Plus' when p.activated is null or not p.sales then 'Preview' when trial>now() then 'Trial' else 'Basic' end;
 select count(*) filter(where kind='set'),count(*) filter(where kind='ai' and challenge_ai_award_id is null),count(*) filter(where kind='bonus_set'),count(*) filter(where kind='bonus_ai'),count(*) filter(where kind='bonus_guide')
 into sets,ai,bonus,extra,guides from public.plus_usage where subject=p_user::text and day=d and state<>'failed';
 award_remaining:=public.unibix_cbt_ai_award_remaining(p_user);
 early:=coalesce(early,false) and not exists(select from public.plus_ledger where owner_id=p_user and kind in('founding','standard') and paid_at is not null);
 return jsonb_build_object('level',level,'sales',p.sales,'months',p.months,'price',case when early then p.founding else p.standard end,'founding',early,
 'expires',case when paid then expiry when level='Trial' then trial end,'sets',case when not p.sales then null else greatest(0,(case when level='Basic' then p.basic_sets else p.plus_sets end)+bonus-sets) end,
 'ai',case when p.ai_meter then greatest(0,(case when level='Basic' then p.basic_ai else p.plus_ai end)+extra*2-ai)+award_remaining end,
 'chapters',case when level='Basic' then p.basic_chapters+guides*2 end,'departments',p.departments,'rentals',p.rentals,'rewards',p.rewards,'rewardsLeft',case when p.rewards then greatest(0,3-bonus-extra-guides) else 0 end);
end $function$;

CREATE OR REPLACE FUNCTION public.plus_reserve(p_subject text, p_ticket uuid, p_model text, p_max numeric)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare p public.plus_policy; d date:=(now() at time zone 'Africa/Lagos')::date; daily numeric; monthly numeric; credits integer; award_remaining int; award_id uuid;
begin
 select * into strict p from public.plus_policy;
 if not p.ai_meter then return 'off'; end if;
 if p_max<=0 or p_max is null then return 'blocked'; end if;
 perform pg_advisory_xact_lock(413327,10);
 update public.plus_usage set state='failed' where kind='ai' and state='pending' and created_at<now()-interval '5 minutes';
 if left(p_subject,5)='anon:' then
 if (select count(*) from public.plus_usage where subject=p_subject and day=d and state<>'failed')>=1 then return 'limit'; end if;
 else
  credits:=(public.plus_access(p_subject::uuid)->>'ai')::int;
  if credits<=0 then return 'limit';end if;
  award_remaining:=public.unibix_cbt_ai_award_remaining(p_subject::uuid);
  -- Daily allowance is used first. Only consume durable award credits when daily credits are exhausted.
  if credits<=award_remaining then
    select a.id into award_id from public.unibix_cbt_ai_awards a where a.recipient=p_subject::uuid
      and a.units>(select count(*) from public.plus_usage u where u.challenge_ai_award_id=a.id and u.state<>'failed')
      order by a.awarded_at,a.id limit 1;
    if award_id is null then return 'limit';end if;
  end if;
 end if;
 select coalesce(sum(cost_usd) filter(where day=d),0),coalesce(sum(cost_usd),0) into daily,monthly from public.plus_usage where kind='ai' and day>=date_trunc('month',d)::date;
 if daily+p_max>p.daily_usd or monthly+p_max>p.monthly_usd then return 'budget'; end if;
 insert into public.plus_usage(ticket,subject,kind,model,cost_usd,state,challenge_ai_award_id) values(p_ticket::text,p_subject,'ai',p_model,p_max,'pending',award_id);
 return 'reserved';
end $function$;
