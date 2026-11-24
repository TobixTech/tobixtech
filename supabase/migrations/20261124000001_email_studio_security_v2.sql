-- Email Studio v2: explicit preferences and auditable notification outbox.
-- Apply in staging before deploying Email Studio v2; review existing subscriptions first.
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
