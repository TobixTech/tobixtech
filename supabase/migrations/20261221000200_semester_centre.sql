begin;
-- Private commerce records. Browser and app clients go through authenticated handlers.
create table public.plus_policy(
 id int primary key default 1 check(id=1), activated timestamptz, sales boolean default false not null,
 standard int not null default 4000, founding int not null default 2500, months int not null default 6,
 transition_days int not null default 14, trial_days int not null default 7,
 basic_sets int not null default 2, plus_sets int not null default 10,
 basic_ai int not null default 3, plus_ai int not null default 10,
 ai_meter boolean not null default false, daily_usd numeric not null default 0, monthly_usd numeric not null default 0,
 departments boolean not null default false, rentals boolean not null default false,
 single_login boolean not null default false, rewards boolean not null default false,
 check (standard between 100 and 100000 and founding between 100 and standard and months between 1 and 12),
 check (transition_days between 0 and 90 and trial_days between 0 and 90),
 check (basic_sets between 1 and 100 and plus_sets between basic_sets and 200),
 check (basic_ai between 0 and 100 and plus_ai between basic_ai and 200),
 check (daily_usd between 0 and 10000 and monthly_usd between daily_usd and 100000 and (not ai_meter or daily_usd>0)),
 check(not sales or activated is not null)
);
insert into public.plus_policy(id) values(1);
create table public.plus_ledger(
 ref text primary key, owner_id uuid not null, amount int not null check(amount>=0), months int not null,
 kind text not null check(kind in ('founding','standard','sponsored','grant')),
 status text not null default 'pending' check(status in ('pending','paid','refunded','failed')),
 created_at timestamptz not null default now(), paid_at timestamptz, starts timestamptz, expires timestamptz,
 fee integer not null default 0, transaction_id text unique, url text,
 check(months between 1 and 12)
);
create index plus_owner on public.plus_ledger(owner_id,status,expires);
create table public.plus_groups(
 id uuid primary key default gen_random_uuid(), department text not null, representative uuid not null,
 seats int not null check(seats between 0 and 10000), active boolean not null default true,
 created_at timestamptz not null default now()
);
create table public.plus_invites(
 group_id uuid not null references public.plus_groups, member uuid not null unique, sponsored boolean not null,
 joined timestamptz not null default now(), primary key(group_id,member)
);
create table public.plus_usage(
 ticket text primary key, subject text not null, day date not null default (now() at time zone 'Africa/Lagos')::date,
 kind text not null check(kind in ('ai','set','bonus_set','bonus_ai','bonus_guide')),
 model text, cost_usd numeric not null default 0, input_tokens int, output_tokens int,
 state text not null default 'done' check(state in ('pending','done','failed')),
 created_at timestamptz not null default now()
);
create index plus_meter on public.plus_usage(day,kind,subject);
create table public.plus_audit(
 id bigint generated always as identity primary key, actor uuid not null, action text not null,
 detail jsonb not null, created_at timestamptz default now() not null
);
create table public.plus_costs(
 id uuid primary key default gen_random_uuid(), label text not null, season text not null,
 paid_on date not null, amount_ngn numeric not null check(amount_ngn>0), actor uuid not null
);
create table public.plus_sessions(
 owner_id uuid primary key, current_id uuid not null, logged_in timestamptz not null,
 device text not null, last_seen timestamptz not null default now()
);
create table public.plus_visits(
 id uuid primary key default gen_random_uuid(), student uuid not null, listing uuid not null references public.accommodations(id),
 mode text not null check(mode in ('student','representative','video')),
 status text not null default 'enquiry' check(status in ('enquiry','checking','available','unavailable','inspection','inspected','approved','held','expired','closed')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 hold_until timestamptz, confirmed_at timestamptz, inspection_note text, quoted_ngn int check(quoted_ngn>0)
);
create unique index plus_single_hold on public.plus_visits(listing) where status='held';
create unique index plus_single_visit on public.plus_visits(student,listing) where status not in ('closed','unavailable','expired');
create table public.plus_messages(
 id uuid primary key default gen_random_uuid(), visit uuid not null references public.plus_visits,
 sender uuid not null, staff boolean not null, internal boolean not null default false,
 message text not null check(length(message) between 1 and 1200), created_at timestamptz not null default now(),
 check(not internal or staff)
);
create index plus_conversation on public.plus_messages(visit,created_at);
do $$ declare t text; begin
 foreach t in array array['plus_policy','plus_ledger','plus_usage','plus_groups','plus_invites','plus_costs','plus_sessions','plus_visits','plus_messages','plus_audit'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert,update on public.%I to service_role',t);
 end loop;
end $$;
revoke update on public.plus_audit from service_role;
create function public.plus_access(p_user uuid) returns jsonb language plpgsql security definer set search_path='' as $$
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
 'chapters',case when level='Basic' then 2+guides*2 end,'departments',p.departments,'rentals',p.rentals,'rewards',p.rewards,'rewardsLeft',case when p.rewards then greatest(0,3-bonus-extra-guides) else 0 end);
end $$;

-- Serialise new attempts on the profile. Existing attempts and updates are never charged.
create function public.plus_attempt() returns trigger language plpgsql security definer set search_path='' as $$
declare u uuid; begin
 if not (select sales from public.plus_policy) then return new; end if;
 select auth_user_id into strict u from public.user_profiles where id=new.profile_id for update;
 if exists(select from public.exam_attempts where id<>new.id and profile_id=new.profile_id and exam_id=new.exam_id and status='in_progress') then
 raise exception 'ALREADY_STARTED' using errcode='P2001'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,31));
 if (public.plus_access(u)->>'sets')::int<=0 then raise exception 'DAILY_LIMIT' using errcode='P2002'; end if;
 insert into public.plus_usage(ticket,subject,kind) values('set:'||new.id,u::text,'set');
 return new;
end $$;
create trigger plus_count_start after insert on public.exam_attempts for each row when(new.status='in_progress') execute function public.plus_attempt();

create function public.plus_checkout(p_user uuid) returns public.plus_ledger language plpgsql security invoker set search_path='' as $$
declare a jsonb; item public.plus_ledger; begin
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,31));
 a:=public.plus_access(p_user);
 if not (a->>'sales')::boolean then raise exception 'paused'; end if;
 select * into item from public.plus_ledger where owner_id=p_user and status='pending' and created_at>now()-interval '30 minutes' order by created_at desc limit 1;
 if found then return item; end if;
 insert into public.plus_ledger(ref,owner_id,amount,months,kind)
 values('UBP-KORA-'||gen_random_uuid(),p_user,(a->>'price')::int,(a->>'months')::int,case when (a->>'founding')::boolean then 'founding' else 'standard' end)
 returning * into item; return item;
end $$;
create function public.plus_settle(p_ref text,p_amount bigint,p_tx text,p_fee int) returns boolean language plpgsql security invoker set search_path='' as $$
declare item public.plus_ledger; base timestamptz; begin
 select * into strict item from public.plus_ledger where ref=p_ref for update;
 if p_amount<>item.amount*100 or p_amount is null or p_tx is null or item.kind not in ('standard','founding') then return false; end if;
 if item.status<>'pending' then return item.status='paid' and item.transaction_id=p_tx; end if;
 perform pg_advisory_xact_lock(hashtextextended(item.owner_id::text,31));
 select greatest(now(),max(expires)) into base from public.plus_ledger where owner_id=item.owner_id and status='paid';
 update public.plus_ledger set transaction_id=p_tx,status='paid',paid_at=now(),starts=base,expires=base+make_interval(months=>item.months),fee=p_fee where ref=p_ref;
 return true;
end $$;

-- Only whole, confirmed reversals remove access. Keep later purchases intact.
create function public.plus_reverse(p_ref text,p_tx text,p_amount bigint) returns boolean language plpgsql security invoker set search_path='' as $$
declare item public.plus_ledger; begin
 select * into strict item from public.plus_ledger where ref=p_ref for update;
 if item.transaction_id is distinct from p_tx or p_tx is null or p_amount is distinct from item.amount*100 or item.kind not in ('standard','founding') then return false; end if;
 if item.status='refunded' then return true; end if;
 if item.status<>'paid' then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended(item.owner_id::text,31));
 update public.plus_ledger set status='refunded' where ref=p_ref;
 update public.plus_ledger set starts=starts-(item.expires-greatest(now(),item.starts)),expires=expires-(item.expires-greatest(now(),item.starts))
 where owner_id=item.owner_id and status='paid' and starts>=item.expires and item.expires>now();
 insert into public.plus_audit(actor,action,detail) values(item.owner_id,'refund.confirmed',jsonb_build_object('ref',p_ref));
 return true;
end $$;

create function public.plus_join(p_user uuid,p_group uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare g public.plus_groups; sponsored_seat boolean; base timestamptz; begin
 if not (select departments from public.plus_policy) then raise exception 'paused'; end if;
 select * into strict g from public.plus_groups where id=p_group and active for update;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,31));
 select sponsored into sponsored_seat from public.plus_invites where member=p_user and group_id=p_group;
 if found then return sponsored_seat; end if;
 sponsored_seat:=g.seats>(select count(*) from public.plus_invites where group_id=p_group and sponsored);
 insert into public.plus_invites(group_id,member,sponsored) values(p_group,p_user,sponsored_seat);
 if sponsored_seat then
 select greatest(now(),max(expires)) into base from public.plus_ledger where owner_id=p_user and status='paid';
 insert into public.plus_ledger(ref,owner_id,amount,kind,months,status,starts,paid_at,expires)
 select 'seat:'||gen_random_uuid(),p_user,0,'sponsored',months,'paid',base,now(),base+make_interval(months=>months) from public.plus_policy;
 end if;
 return sponsored_seat;
end $$;
-- Reserve against the ceiling before any provider work. Failed responses
-- restore student credit, retaining the conservative cost if usage is unknown.
create function public.plus_reserve(p_subject text,p_ticket uuid,p_model text,p_max numeric)
returns text language plpgsql security invoker set search_path='' as $$
declare p public.plus_policy; d date:=(now() at time zone 'Africa/Lagos')::date; daily numeric; monthly numeric;
begin
 select * into strict p from public.plus_policy;
 if not p.ai_meter then return 'off'; end if;
 if p_max<=0 or p_max is null then return 'blocked'; end if;
 perform pg_advisory_xact_lock(413327,10);
 update public.plus_usage set state='failed' where kind='ai' and state='pending' and created_at<now()-interval '5 minutes';
 if left(p_subject,5)='anon:' then
 if (select count(*) from public.plus_usage where subject=p_subject and day=d and state<>'failed')>=1 then return 'limit'; end if;
 elsif (public.plus_access(p_subject::uuid)->>'ai')::int<=0 then return 'limit'; end if;
 select coalesce(sum(cost_usd) filter(where day=d),0),coalesce(sum(cost_usd),0) into daily,monthly from public.plus_usage where kind='ai' and day>=date_trunc('month',d)::date;
 if daily+p_max>p.daily_usd or monthly+p_max>p.monthly_usd then return 'budget'; end if;
 insert into public.plus_usage(ticket,subject,kind,model,cost_usd,state) values(p_ticket::text,p_subject,'ai',p_model,p_max,'pending');
 return 'reserved';
end $$;
create function public.plus_reward(p_owner uuid,p_event text,p_kind text) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if not (select rewards from public.plus_policy) or p_kind not in('bonus_ai','bonus_set','bonus_guide') then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_owner::text,31));
 if (select count(*) from public.plus_usage where day=(now() at time zone 'Africa/Lagos')::date and subject=p_owner::text and kind like 'bonus%')>=3 then return false; end if;
 insert into public.plus_usage(ticket,subject,kind) values('reward:'||p_event,p_owner::text,p_kind) on conflict do nothing;
 return found;
end $$;
create function public.plus_session_ok(p_user uuid,p_session uuid,p_device text)
returns boolean language plpgsql security definer set search_path='' as $$
declare newest auth.sessions%rowtype;
begin
 if not (select single_login from public.plus_policy) then return true; end if;
 select * into newest from auth.sessions where user_id=p_user order by created_at desc,id desc limit 1;
 if newest.id is distinct from p_session or p_session is null then return false; end if;
 insert into public.plus_sessions as s(owner_id,current_id,logged_in,device) values(p_user,p_session,newest.created_at,left(p_device,40))
 on conflict(owner_id) do update set current_id=excluded.current_id,logged_in=excluded.logged_in,device=excluded.device,last_seen=now()
 where s.logged_in<excluded.logged_in or s.current_id=excluded.current_id;
 return found;
end $$;

create function public.plus_visit_step(p_id uuid,p_actor uuid,p_staff boolean,p_next text,p_note text,p_hours int,p_price int)
returns void language plpgsql security invoker set search_path='' as $$
declare v public.plus_visits; allowed boolean; begin
 if not (select rentals from public.plus_policy) then raise exception 'paused'; end if;
 select * into strict v from public.plus_visits where id=p_id for update;
 if not p_staff and v.student<>p_actor then raise exception 'private'; end if;
 allowed:=case when p_staff then
 (v.status='checking' and p_next='available') or
 (v.status='inspection' and p_next='inspected' and length(trim(p_note))>=5 and p_price>0) or
 (v.status='approved' and p_next='held' and p_hours between 1 and 48 and length(trim(p_note))>=5) or
 (v.status not in ('closed','unavailable','expired') and p_next in ('unavailable','closed'))
 else (v.status='enquiry' and p_next='checking') or
 (v.status='available' and p_next='inspection' and v.confirmed_at>now()-interval '48 hours') or
 (v.status='inspected' and p_next='approved' and p_price=v.quoted_ngn)
 end;
 if allowed is not true then raise exception 'invalid transition'; end if;
 if p_next='held' then
 update public.plus_visits set status='expired',updated_at=now() where listing=v.listing and status='held' and hold_until<=now();
 end if;
 update public.plus_visits set status=p_next,updated_at=now(),
 confirmed_at=case when p_next='available' then now() else confirmed_at end,
 inspection_note=case when p_next='inspected' then p_note else inspection_note end,
 quoted_ngn=case when p_next='inspected' then p_price else quoted_ngn end,
 hold_until=case when p_next='held' then now()+make_interval(hours=>p_hours) else hold_until end where id=p_id;
 insert into public.plus_audit(actor,action,detail) values(p_actor,'rental.'||p_next,jsonb_build_object('visit',p_id,'note',p_note,'price',p_price,'hours',p_hours));
end $$;

create function public.plus_manage(p_actor uuid,p_action text,p_detail jsonb) returns void
language plpgsql security invoker set search_path='' as $$
declare p public.plus_policy; begin
 if p_action='policy' then
 select * into strict p from public.plus_policy for update;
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
create function public.plus_summary() returns jsonb language sql security invoker set search_path='' as $$
 with d as (select (now() at time zone 'Africa/Lagos')::date today,date_trunc('month',now() at time zone 'Africa/Lagos')::date m),
 cash as (select coalesce(sum(amount),0) gross,coalesce(sum(fee),0)/100.0 fees from public.plus_ledger,d where status='paid' and paid_at>=m::timestamp at time zone 'Africa/Lagos'),
 expenses as (select coalesce(sum(amount_ngn),0) costs from public.plus_costs,d where paid_on between m and today),
 usage as (select coalesce(sum(cost_usd) filter(where day=today),0) daily,coalesce(sum(cost_usd),0) monthly,
 count(*) filter(where kind='set') sets,count(*) filter(where kind='ai') calls,count(*) filter(where kind='ai' and state='failed') failed from public.plus_usage,d where day>=m)
 select to_jsonb(cash)||to_jsonb(expenses)||to_jsonb(usage)||jsonb_build_object('net',gross-fees-costs,
 'pending',(select count(*) from public.plus_ledger where status='pending'),
 'active',(select count(distinct owner_id) from public.plus_ledger where status='paid' and expires>now() and starts<=now())) from cash,expenses,usage
$$;
do $$ declare f regprocedure; begin
 for f in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in ('plus_access','plus_attempt','plus_checkout','plus_settle','plus_reverse','plus_join','plus_reward','plus_reserve','plus_session_ok','plus_visit_step','plus_manage','plus_summary') loop
 execute format('revoke all on function %s from public,anon,authenticated',f);
 execute format('grant execute on function %s to service_role',f);
 end loop;
end $$;
commit;
