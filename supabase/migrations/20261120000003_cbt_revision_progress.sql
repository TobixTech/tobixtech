create table if not exists public.cbt_revision_progress (
 id uuid primary key default gen_random_uuid(),
 profile_id uuid not null references public.user_profiles(id) on delete cascade,
 question_id uuid not null references public.practice_questions(id) on delete cascade,
 repetitions integer not null default 0 check(repetitions between 0 and 1000),
 last_correct boolean,
 due_at timestamptz not null default now(),
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 unique(profile_id,question_id)
);
create index if not exists cbt_revision_progress_due on public.cbt_revision_progress(profile_id,due_at);
alter table public.cbt_revision_progress enable row level security;
revoke all on public.cbt_revision_progress from anon,authenticated;
comment on table public.cbt_revision_progress is 'Private server-managed spaced practice progress; no answer keys exposed in GET API.';
