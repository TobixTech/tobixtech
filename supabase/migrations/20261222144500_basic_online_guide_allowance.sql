begin;
-- Preserve current Basic allowance for all existing customers. No Plus, Trial,
-- offline, payment, sales or reward policy changes.
alter table public.plus_policy add column basic_chapters integer not null default 2
  check (basic_chapters between 1 and 100);
create or replace function public.plus_access(p_user uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.plus_policy; verified timestamptz; early boolean; trial timestamptz; expiry timestamptz; paid boolean;
 d date:=(now() at time zone 'Africa/Lagos')::date; sets int; ai int; bonus int; extra int; guides int; level text;
begin
 select * into strict p from public.plus_policy;
 select email_confirmed_at into verified from auth.users where id=p_user and deleted_at is null and not is_anonymous;
 if verified is null then raise exception 'verified account required'; end if;
 early:=verified<=p.activated;
 trial:=case when early then p.activated+make_interval(days=>p.transition_days) else verified+make_interval(days=>p.trial_days) end;
 select max(expires) into expiry from public.plus_ledger where owner_id=p_user and status='paid';
 paid:=coalesce(expiry>now(),false);
 level:=case when paid then 'Plus' when p.activated is null or not p.sales then 'Preview' when trial>now() then 'Trial' else 'Basic' end;
 select count(*) filter(where kind='set'),count(*) filter(where kind='ai'),count(*) filter(where kind='bonus_set'),count(*) filter(where kind='bonus_ai'),count(*) filter(where kind='bonus_guide')
 into sets,ai,bonus,extra,guides from public.plus_usage where subject=p_user::text and day=d and state<>'failed';
 early:=coalesce(early,false) and not exists(select from public.plus_ledger where owner_id=p_user and kind in('founding','standard') and paid_at is not null);
 return jsonb_build_object('level',level,'sales',p.sales,'months',p.months,'price',case when early then p.founding else p.standard end,'founding',early,
 'expires',case when paid then expiry when level='Trial' then trial end,'sets',case when not p.sales then null else greatest(0,(case when level='Basic' then p.basic_sets else p.plus_sets end)+bonus-sets) end,
 'ai',case when p.ai_meter then greatest(0,(case when level='Basic' then p.basic_ai else p.plus_ai end)+extra*2-ai) end,
 'chapters',case when level='Basic' then p.basic_chapters+guides*2 end,'departments',p.departments,'rentals',p.rentals,'rewards',p.rewards,'rewardsLeft',case when p.rewards then greatest(0,3-bonus-extra-guides) else 0 end);
end $$;

create or replace function public.plus_manage(p_actor uuid,p_action text,p_detail jsonb) returns void
language plpgsql security invoker set search_path='' as $$
declare p public.plus_policy; begin
 if p_action='policy' then
 select * into strict p from public.plus_policy for update;
 -- Reject malformed values instead of allowing a cast to silently round.
 if p_detail ? 'basic_chapters' and (
   jsonb_typeof(p_detail->'basic_chapters') is distinct from 'number'
   or coalesce(p_detail->>'basic_chapters','') !~ '^[0-9]+
 update public.plus_policy w set standard=p.standard,founding=p.founding,months=p.months,trial_days=p.trial_days,
 transition_days=p.transition_days,basic_sets=p.basic_sets,plus_sets=p.plus_sets,basic_ai=p.basic_ai,plus_ai=p.plus_ai,basic_chapters=p.basic_chapters,
 daily_usd=p.daily_usd,monthly_usd=p.monthly_usd,ai_meter=p.ai_meter,departments=p.departments,rentals=p.rentals,
 rewards=p.rewards,single_login=p.single_login,sales=p.sales,activated=coalesce(w.activated,p.activated) where id=1;
 elsif p_action='cost' then
 insert into public.plus_costs(label,season,paid_on,amount_ngn,actor) values(p_detail->>'label',p_detail->>'season',(p_detail->>'paid_on')::date,(p_detail->>'amount_ngn')::numeric,p_actor);
 elsif p_action='group' then
 insert into public.plus_groups(department,representative,seats) values(p_detail->>'department',(p_detail->>'representative')::uuid,(p_detail->>'seats')::int);
 elsif p_action='toggle' then
 update public.plus_groups set active=(p_detail->>'active')::boolean where id=(p_detail->>'id')::uuid;
 if not found then raise exception 'invalid invitation'; end if;
 else raise exception 'unknown action'; end if;
 insert into public.plus_audit(actor,action,detail) values(p_actor,p_action,p_detail);
end $$;

 ) then raise exception 'invalid Basic guide allowance'; end if;
 p:=jsonb_populate_record(p,p_detail);
 update public.plus_policy w set standard=p.standard,founding=p.founding,months=p.months,trial_days=p.trial_days,
 transition_days=p.transition_days,basic_sets=p.basic_sets,plus_sets=p.plus_sets,basic_ai=p.basic_ai,plus_ai=p.plus_ai,
 daily_usd=p.daily_usd,monthly_usd=p.monthly_usd,ai_meter=p.ai_meter,departments=p.departments,rentals=p.rentals,
 rewards=p.rewards,single_login=p.single_login,sales=p.sales,activated=coalesce(w.activated,p.activated) where id=1;
 elsif p_action='cost' then
 insert into public.plus_costs(label,season,paid_on,amount_ngn,actor) values(p_detail->>'label',p_detail->>'season',(p_detail->>'paid_on')::date,(p_detail->>'amount_ngn')::numeric,p_actor);
 elsif p_action='group' then
 insert into public.plus_groups(department,representative,seats) values(p_detail->>'department',(p_detail->>'representative')::uuid,(p_detail->>'seats')::int);
 elsif p_action='toggle' then
 update public.plus_groups set active=(p_detail->>'active')::boolean where id=(p_detail->>'id')::uuid;
 if not found then raise exception 'invalid invitation'; end if;
 else raise exception 'unknown action'; end if;
 insert into public.plus_audit(actor,action,detail) values(p_actor,p_action,p_detail);
end $$;

commit;
