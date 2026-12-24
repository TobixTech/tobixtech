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
