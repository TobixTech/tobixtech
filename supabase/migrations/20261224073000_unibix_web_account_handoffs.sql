-- Ephemeral, service-only browser authorization transactions. No profile or
-- entitlement records are copied or modified. Expired rows are pruned at start.
create table public.unibix_web_account_handoffs (
 request_hash text primary key check (request_hash ~ '^[a-f0-9]{64}$'),
 verifier_hash text not null check (verifier_hash ~ '^[a-f0-9]{64}$'),
 return_view text not null check (return_view in ('me','attempts')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '5 minutes'),
 consent_hash text check (consent_hash ~ '^[a-f0-9]{64}$'),
 auth_user_id uuid,
 profile_id uuid,
 destination_profile_id uuid,
 authorization_hash text check (authorization_hash ~ '^[a-f0-9]{64}$'),
 approved_at timestamptz,
 check (expires_at>created_at and expires_at<=created_at+interval '5 minutes'),
 check ((consent_hash is null and auth_user_id is null and profile_id is null) or (consent_hash is not null and auth_user_id is not null and profile_id is not null)),
 check ((authorization_hash is null and approved_at is null) or (authorization_hash is not null and approved_at is not null and consent_hash is not null))
);
create index unibix_web_account_handoffs_expiry on public.unibix_web_account_handoffs(expires_at);
alter table public.unibix_web_account_handoffs enable row level security;
revoke all on public.unibix_web_account_handoffs from public,anon,authenticated;
grant select,insert,update,delete on public.unibix_web_account_handoffs to service_role;

-- Start requests are public. A service-only atomic rate gate and bounded expiry
-- cleanup avoid unbounded DELETE/INSERT churn; no raw IP or user email stored.
create table public.unibix_web_handoff_rates (
 rate_key text not null check (rate_key ~ '^[a-f0-9]{64}$'),
 bucket bigint not null,
 hit_count integer not null check (hit_count>0 and hit_count<=600),
 expires_at timestamptz not null,
 primary key(rate_key,bucket)
);
create index unibix_web_handoff_rates_expiry on public.unibix_web_handoff_rates(expires_at);
alter table public.unibix_web_handoff_rates enable row level security;
revoke all on public.unibix_web_handoff_rates from public,anon,authenticated;
grant select,insert,update,delete on public.unibix_web_handoff_rates to service_role;

create or replace function public.unibix_web_handoff_start(
 p_request_hash text,p_verifier_hash text,p_return_view text,p_rate_key text,
 p_destination_profile_id uuid,p_previous_request text,p_previous_verifier text
) returns text
language plpgsql security invoker set search_path=''
as $$
declare
 b bigint := floor(extract(epoch from clock_timestamp())/60);
 global_key text := repeat('0',64);
begin
 if p_request_hash !~ '^[a-f0-9]{64}$' or p_verifier_hash !~ '^[a-f0-9]{64}$'
  or p_rate_key !~ '^[a-f0-9]{64}$' or p_rate_key=global_key or p_return_view not in ('me','attempts')
  or p_request_hash is null or p_verifier_hash is null or p_rate_key is null or p_return_view is null then
  raise exception 'invalid request';
 end if;
 -- Reserve global capacity first, so a saturated global bucket never inserts
 -- per-address rows. This exception block is a subtransaction: a rejected
 -- per-address claim rolls back the global reservation as well.
 begin
 insert into public.unibix_web_handoff_rates as r(rate_key,bucket,hit_count,expires_at)
 values(global_key,b,1,to_timestamp((b+2)*60))
 on conflict(rate_key,bucket) do update set hit_count=r.hit_count+1 where r.hit_count<600;
 if not found then raise sqlstate 'UBX01' using message='rate limited'; end if;
 insert into public.unibix_web_handoff_rates as r(rate_key,bucket,hit_count,expires_at)
 values(p_rate_key,b,1,to_timestamp((b+2)*60))
 on conflict(rate_key,bucket) do update set hit_count=r.hit_count+1 where r.hit_count<8;
 if not found then raise sqlstate 'UBX01' using message='rate limited'; end if;
 delete from public.unibix_web_handoff_rates r
 using (select rate_key,bucket from public.unibix_web_handoff_rates
 where expires_at<now() order by expires_at limit 50) stale
 where r.rate_key=stale.rate_key and r.bucket=stale.bucket;
 delete from public.unibix_web_account_handoffs h
 using (select request_hash from public.unibix_web_account_handoffs
 where expires_at<now() order by expires_at limit 50) stale
 where h.request_hash=stale.request_hash;
 if p_previous_request is not null and p_previous_verifier is not null then
  delete from public.unibix_web_account_handoffs where request_hash=p_previous_request and verifier_hash=p_previous_verifier;
 end if;
 insert into public.unibix_web_account_handoffs(request_hash,verifier_hash,return_view,destination_profile_id)
 values(p_request_hash,p_verifier_hash,p_return_view,p_destination_profile_id);
 return 'ok';
 exception when sqlstate 'UBX01' then
  return 'rate_limited';
 end;
end $$;
revoke all on function public.unibix_web_handoff_start(text,text,text,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.unibix_web_handoff_start(text,text,text,text,uuid,text,text) to service_role;
