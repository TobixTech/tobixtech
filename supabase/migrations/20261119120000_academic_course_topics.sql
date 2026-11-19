-- Course topics and first-party study guides. Populated only after source review.
create table if not exists public.academic_course_topics (
 id uuid primary key default gen_random_uuid(),
 course_id uuid not null references public.academic_course_catalog(id) on delete cascade,
 position integer not null check (position > 0),
 title text not null check (length(trim(title)) between 3 and 180),
 summary text,
 content text,
 content_type text not null default 'official_outline' check(content_type in ('official_outline','tobix_study_guide')),
 source_url text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (course_id,position,content_type)
);
create index if not exists academic_course_topics_course_idx on public.academic_course_topics(course_id,position);
alter table public.academic_course_topics enable row level security;
revoke all on public.academic_course_topics from anon,authenticated;
-- Only trusted server-role reads are permitted. No public write access.
