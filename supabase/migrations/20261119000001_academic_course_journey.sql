-- Academic journey v1. Additive only; review on staging before production.
-- Canonical courses are independent of departments and CBT content.
create table if not exists public.academic_courses (
  id uuid primary key default gen_random_uuid(),
  institution_key text not null default 'FUOYE',
  code text not null,
  title text not null,
  description text,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','reviewed','verified')),
  source_url text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (institution_key,code),
  constraint academic_code_not_blank check (length(trim(code)) > 1)
);
create table if not exists public.academic_course_offerings (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  course_id uuid not null references public.academic_courses(id) on delete restrict,
  level integer not null check (level between 100 and 700 and level % 100 = 0),
  semester text not null check (semester in ('first','second')),
  curriculum_version text not null default 'current',
  units numeric(3,1) check (units between 0 and 20),
  course_type text not null default 'required' check (course_type in ('required','elective')),
  verification_status text not null default 'unverified' check (verification_status in ('unverified','reviewed','verified')),
  source_url text,
  created_at timestamptz not null default now(),
  unique (department_id, course_id, level, semester, curriculum_version)
);
-- A published CBT exam set is reusable from every mapped department's offering.
-- Explicit link keeps unrelated similarly named courses from being merged.
create table if not exists public.academic_cbt_set_links (
  course_id uuid not null references public.academic_courses(id) on delete cascade,
  exam_set_id uuid not null unique references public.cbt_exam_sets(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (course_id,exam_set_id)
);
create index if not exists academic_offerings_department_filter
  on public.academic_course_offerings(department_id,level,semester);
create index if not exists academic_offerings_course_lookup
  on public.academic_course_offerings(course_id);
create index if not exists academic_set_links_course_lookup
  on public.academic_cbt_set_links(course_id);

alter table public.academic_courses enable row level security;
alter table public.academic_course_offerings enable row level security;
alter table public.academic_cbt_set_links enable row level security;
-- Public reads of curriculum; service-role-only edits.
create policy "Read academic courses" on public.academic_courses
 for select to anon,authenticated using (true);
create policy "Read academic offerings" on public.academic_course_offerings
 for select to anon,authenticated using (true);
create policy "Read academic CBT links" on public.academic_cbt_set_links
 for select to anon,authenticated using (
  exists (select 1 from public.cbt_exam_sets s
    where s.id=exam_set_id and s.publish_status='published')
 );
revoke insert,update,delete on public.academic_courses,public.academic_course_offerings,public.academic_cbt_set_links from anon,authenticated;
grant select on public.academic_courses,public.academic_course_offerings,public.academic_cbt_set_links to anon,authenticated;

-- Preserve every existing CBT row. Backfill only valid nonblank codes.
-- The canonical key is institution+normalized course code. Labels are unverified
-- until official curricular evidence is reviewed by an administrator.
insert into public.academic_courses(institution_key,code,title)
select 'FUOYE', upper(trim(code)), min(trim(title))
from public.cbt_courses
where trim(coalesce(code,'')) <> '' and trim(coalesce(title,'')) <> ''
group by upper(trim(code))
-- Do not silently merge different subjects that happen to share a code.
-- Conflicting code/title pairs require manual admin review before linking sets.
having count(distinct lower(trim(title))) = 1
on conflict (institution_key,code) do nothing;

-- Match departments by exact case-insensitive names, avoiding fuzzy collisions.
-- Semester comes from published or draft existing exam sets. No inferred semester.
insert into public.academic_course_offerings
  (department_id,course_id,level,semester,verification_status)
select distinct d.id,ac.id,trim(c.level)::integer, e.semester,'unverified'
from public.cbt_courses c
join public.cbt_departments cd on cd.id=c.department_id
join public.departments d on lower(trim(d.name))=lower(trim(cd.name))
join public.academic_courses ac on ac.institution_key='FUOYE' and ac.code=upper(trim(c.code))
join public.cbt_exam_sets e on e.course_id=c.id
where trim(c.level) ~ '^[1-7]00$'
  and e.semester in ('first','second')
on conflict (department_id,course_id,level,semester,curriculum_version) do nothing;

-- Existing exam sets link to canonical courses, without moving questions/attempts.
insert into public.academic_cbt_set_links(course_id,exam_set_id)
select ac.id,e.id
from public.cbt_exam_sets e
join public.cbt_courses c on c.id=e.course_id
join public.academic_courses ac on ac.institution_key='FUOYE' and ac.code=upper(trim(c.code))
where trim(coalesce(c.code,'')) <> ''
on conflict (exam_set_id) do nothing;

-- No sample curricula or invented academic sources are inserted.
