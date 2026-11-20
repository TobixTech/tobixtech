-- Additional reviewed matches: shared GST 102/104 question sets, and exact same-department title matches.
-- Applied to the Supabase project containing the existing 631-entry FUOYE catalog.
insert into public.academic_practice_links(catalog_course_id,exam_id,match_method)
select c.id,e.id,'admin_reviewed'
from public.academic_course_catalog c
join public.practice_exams e
 on regexp_replace(upper(trim(c.course_code)),'[^A-Z0-9]','','g') =
    regexp_replace(upper(trim(coalesce(nullif(e.course_code,''),e.subject))),'[^A-Z0-9]','','g')
 and c.level = nullif(regexp_replace(e.level,'[^0-9]','','g'),'')::integer
 and lower(trim(c.semester))=lower(trim(e.semester))
where e.published=true
 and exists(select 1 from public.practice_questions q where q.exam_id=e.id)
 and (
   (upper(trim(c.course_code)) in ('GST 102','GST 104')
    and upper(trim(e.department))='GENERAL STUDIES (ALL DEPARTMENTS)'
    and upper(trim(e.subject))=upper(trim(e.course_code)))
   or (
     lower(trim(c.department))=lower(trim(e.department))
     and regexp_replace(lower(trim(c.course_title)),'s$','','g')=
         regexp_replace(lower(trim(e.subject)),'s$','','g')
   )
 )
on conflict(catalog_course_id,exam_id) do nothing;