create table public.unibix_campus_requests (
 id uuid primary key default gen_random_uuid(),
 university text not null check (length(university) between 3 and 120),
 state text not null check (length(state) between 2 and 30),
 requests integer not null default 1,
 last_requested timestamptz not null default now(),
 reviewed boolean not null default false
);
create unique index unibix_campus_identity on public.unibix_campus_requests (lower(university), state);
create index unibix_campus_inbox on public.unibix_campus_requests (reviewed,last_requested desc);
create table public.unibix_campus_limits (
 ticket uuid primary key, bucket text not null, at_time timestamptz not null default now()
);
create index unibix_campus_expiry on public.unibix_campus_limits(at_time);
create index unibix_campus_bucket on public.unibix_campus_limits(bucket,at_time);
alter table public.unibix_campus_requests enable row level security;
alter table public.unibix_campus_limits enable row level security;
revoke all on public.unibix_campus_requests,public.unibix_campus_limits from public,anon,authenticated;
grant select,insert,update on public.unibix_campus_requests to service_role;
grant select,insert,delete on public.unibix_campus_limits to service_role;

create function public.request_unibix_campus(p_university text,p_state text,p_ticket uuid,p_bucket text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(p_bucket,0));
 delete from public.unibix_campus_limits where at_time < now()-interval '24 hours';
 if exists(select 1 from public.unibix_campus_limits where ticket=p_ticket) then return true; end if;
 if (select count(*) from public.unibix_campus_limits where bucket=p_bucket and at_time>now()-interval '1 hour')>=20 then return false; end if;
 insert into public.unibix_campus_limits(ticket,bucket) values(p_ticket,p_bucket) on conflict do nothing;
 if not found then return true; end if;
 insert into public.unibix_campus_requests as c(university,state) values(p_university,p_state)
 on conflict (lower(university),state) do update set requests=c.requests+1,last_requested=now(),reviewed=false;
 return true;
end $$;
revoke all on function public.request_unibix_campus(text,text,uuid,text) from public,anon,authenticated;
grant execute on function public.request_unibix_campus(text,text,uuid,text) to service_role;
