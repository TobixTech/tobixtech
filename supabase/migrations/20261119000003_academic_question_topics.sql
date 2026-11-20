-- Topic labels from existing question tags only. No invented study notes.
alter table public.academic_course_topics
 drop constraint if exists academic_course_topics_content_type_check;
alter table public.academic_course_topics
 add constraint academic_course_topics_content_type_check
 check(content_type in ('official_outline','tobix_study_guide','practice_topic'));
with tagged as (
  select distinct l.catalog_course_id as course_id,trim(q.topic) as title
  from public.academic_practice_links l
  join public.practice_questions q on q.exam_id=l.exam_id
  where length(trim(q.topic)) between 3 and 180
), ranked as (
  select course_id,title,
    row_number() over(partition by course_id order by lower(title)) as position
  from tagged
)
insert into public.academic_course_topics(course_id,position,title,summary,content,content_type,source_url)
select r.course_id,r.position,r.title,
  'Practice topic derived from existing questions. Not a verified official course outline.',
  null,'practice_topic',null
from ranked r
where not exists (
  select 1 from public.academic_course_topics t
  where t.course_id=r.course_id and lower(trim(t.title))=lower(r.title)
);