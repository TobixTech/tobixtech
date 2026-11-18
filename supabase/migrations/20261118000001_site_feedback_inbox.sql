-- TobixFuoye unified feedback, support requests and moderated platform reviews.
-- REVIEW ONLY. Run in Supabase after approving the schema. Do not alter live data automatically.
-- Public inputs are accepted exclusively via server routes using a service-role client.
create table if not exists public.site_feedback (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('review','bug','suggestion','feature','contribution','contact')),
  status text not null default 'new' check (status in ('new','in_progress','resolved','closed')),
  display_name text not null check (char_length(display_name) between 2 and 100),
  email text not null check (char_length(email) between 5 and 254),
  subject text not null check (char_length(subject) between 3 and 160),
  message text not null check (char_length(message) between 10 and 3000),
  rating smallint check (rating between 1 and 5),
  page_path text check (page_path is null or char_length(page_path) <= 255),
  approved boolean not null default false,
  admin_note text,
  ip_hash text not null check (char_length(ip_hash) = 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  constraint feedback_review_rating check ((kind = 'review' and rating is not null) or (kind <> 'review' and rating is null)),
  constraint feedback_approved_review check (not approved or kind = 'review')
);
create index if not exists site_feedback_created_idx on public.site_feedback (created_at desc);
create index if not exists site_feedback_status_idx on public.site_feedback (status, kind, created_at desc);
create index if not exists site_feedback_public_reviews_idx on public.site_feedback (created_at desc) where kind = 'review' and approved = true;
create index if not exists site_feedback_rate_idx on public.site_feedback (ip_hash, created_at desc);
create index if not exists site_feedback_email_idx on public.site_feedback (email, created_at desc);

alter table public.site_feedback enable row level security;
-- No policies: public and signed-in clients cannot directly read private
-- contact details, submissions, ratings awaiting moderation or admin notes.
revoke all on table public.site_feedback from public, anon, authenticated;
grant select, insert, update, delete on table public.site_feedback to service_role;
comment on table public.site_feedback is
  'Private feedback inbox. Only reviewed ratings may be exposed by the server public API, with emails and admin notes excluded.';
