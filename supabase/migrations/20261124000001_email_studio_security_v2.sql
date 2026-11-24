-- Email Studio v2: explicit preferences, verified identity and auditable notification outbox.
-- Apply in staging before deploying Email Studio v2; review existing subscriptions first.
alter table public.user_profiles
 add column if not exists auth_user_id uuid references auth.users(id);
create unique index if not exists user_profiles_auth_user_unique
 on public.user_profiles(auth_user_id) where auth_user_id is not null;
create unique index if not exists user_profiles_email_casefold
 on public.user_profiles(lower(email)) where email is not null;

alter table public.email_preferences
  add column if not exists consent_source text,
  add column if not exists consented_at timestamptz,
  add column if not exists cbt_updates boolean not null default false,
  add column if not exists community_updates boolean not null default false,
  add column if not exists accommodation_updates boolean not null default false;

create table if not exists public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  recipient_email text not null,
  subject text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check(status in ('pending','sending','sent','failed','canceled')),
  attempts integer not null default 0 check(attempts>=0),
  scheduled_at timestamptz not null default now(),
  sent_at timestamptz,
  provider_id text,
  last_error text,
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notification_outbox_due
  on public.notification_outbox (scheduled_at,created_at)
  where status in ('pending','failed');
alter table public.notification_outbox enable row level security;
revoke all on public.notification_outbox from anon,authenticated;
-- Only trusted service-role requests may access this queue.

create table if not exists public.notification_delivery_events (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid references public.notification_outbox(id) on delete cascade,
  provider_id text,
  event_type text not null,
  occurred_at timestamptz not null default now()
);
alter table public.notification_delivery_events enable row level security;
revoke all on public.notification_delivery_events from anon,authenticated;

-- Atomically claim a bounded batch; stale attempts can be safely retried.
create or replace function public.notification_claim_due(p_limit integer default 15)
returns setof public.notification_outbox
language plpgsql security definer set search_path=''
as $$
begin
  return query
  with claimed as (
    select id from public.notification_outbox
    where (status in ('pending','failed') and scheduled_at<=now() and attempts<5)
       or (status='sending' and updated_at<now()-interval '15 minutes' and attempts<5)
    order by scheduled_at,created_at
    for update skip locked
    limit greatest(1,least(coalesce(p_limit,15),30))
  )
  update public.notification_outbox o
  set status='sending', attempts=o.attempts+1,updated_at=now()
  from claimed where o.id=claimed.id
  returning o.*;
end $$;
revoke execute on function public.notification_claim_due(integer) from public,anon,authenticated;
grant execute on function public.notification_claim_due(integer) to service_role;
