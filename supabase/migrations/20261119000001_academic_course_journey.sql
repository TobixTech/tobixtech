-- TobixFuoye academic journey: production-compatible, additive schema.
-- Preserves academic_course_catalog (631 records), practice_exams,
-- practice_questions, exam_attempts, and exam_answers unchanged.
-- Legacy exam links are explicitly mapped to catalog rows, not copied.
create table if not exists public.academic_practice_links (
  catalog_course_id uuid not null references public.academic_course_catalog(id) on delete cascade,
  exam_id uuid not null references public.practice_exams(id) on delete cascade,
  linked_at timestamptz not null default now(),
  match_method text not null check(match_method in ('exact_code_title_level_semester','admin_reviewed')),
  primary key(catalog_course_id,exam_id)
);
create index if not exists academic_practice_links_exam_idx
 on public.academic_practice_links(exam_id);
create index if not exists academic_course_catalog_lookup_idx
 on public.academic_course_catalog(lower(trim(department)),level,semester);
alter table public.academic_practice_links enable row level security;
drop policy if exists "Public published academic practice links" on public.academic_practice_links;
create policy "Public published academic practice links" on public.academic_practice_links
  for select to anon,authenticated using (
    exists (select 1 from public.practice_exams e where e.id=exam_id and e.published=true)
  );
revoke insert,update,delete on public.academic_practice_links from anon,authenticated;
grant select on public.academic_practice_links to anon,authenticated;

-- Conservative matching: exact code + title + level + semester, and valid
-- question rows; a published exam can be linked to multiple departments.
-- Distinct departments with the same course code but different titles are
-- deliberately not conflated.
insert into public.academic_practice_links(catalog_course_id,exam_id,match_method)
select c.id,e.id,'exact_code_title_level_semester'
from public.academic_course_catalog c
join public.practice_exams e
  on regexp_replace(upper(trim(c.course_code)),'[^A-Z0-9]','','g') =
     regexp_replace(upper(trim(coalesce(nullif(e.course_code,''),e.subject))),'[^A-Z0-9]','','g')
 and lower(regexp_replace(trim(c.course_title),'\\s+',' ','g')) =
     lower(regexp_replace(trim(e.subject),'\\s+',' ','g'))
 and c.level = nullif(regexp_replace(e.level,'[^0-9]','','g'),'')::int
 and lower(trim(c.semester))=lower(trim(e.semester))
where e.published=true
  and exists(select 1 from public.practice_questions q where q.exam_id=e.id)
on conflict(catalog_course_id,exam_id) do nothing;
