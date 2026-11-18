-- Additive student review, support and contributions inbox.
-- Apply on staging and verify before deploying routes that depend on this table.
create table if not exists public.student_feedback (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('review','problem','suggestion','contribution','contact')),
  area text not null default 'exam-practice' check (char_length(area) between 1 and 80),
  display_name text not null check (char_length(display_name) between 2 and 100),
  email text check (email is null or char_length(email) <= 254),
  subject text not null check (char_length(subject) between 3 and 180),
  message text not null check (char_length(message) between 10 and 4000),
  rating smallint check (rating between 1 and 5),
  status text not null default 'new' check (status in ('new','in_review','resolved','rejected')),
  approved_for_public boolean not null default false,
  admin_note text,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_feedback_review_rating check (
    (category = 'review' and rating is not null) or
    (category <> 'review' and rating is null)
  ),
  constraint student_feedback_public_only_reviews check (
    not approved_for_public or (category = 'review' and status <> 'rejected')
  )
);
create index if not exists student_feedback_created_idx on public.student_feedback(created_at desc);
create index if not exists student_feedback_status_idx on public.student_feedback(status,created_at desc);
create index if not exists student_feedback_ip_idx on public.student_feedback(ip_hash,created_at desc);
create index if not exists student_feedback_email_idx on public.student_feedback(email,created_at desc);

alter table public.student_feedback enable row level security;
-- No anon/authenticated SELECT or write policies: records contain private contact information.
-- Only server routes with service-role access can read or write after application-level validation.
revoke all on public.student_feedback from anon, authenticated;
grant select, insert, update on public.student_feedback to service_role;
