begin;
create table if not exists public.learning_publication_pairs (
  exam_id uuid primary key references public.practice_exams(id) on delete cascade,
  resource_id uuid not null unique references public.student_resources(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{0,219}$'),
  reader jsonb not null check (jsonb_typeof(reader) = 'object'),
  created_at timestamptz not null default now()
);
alter table public.learning_publication_pairs enable row level security;
revoke all on table public.learning_publication_pairs from public, anon, authenticated;
grant select, insert, update, delete on table public.learning_publication_pairs to service_role;
create or replace function public.publish_learning_pairs(p_kind text, p_ids uuid[])
returns table (selected_id uuid, exam_id uuid, resource_id uuid, published boolean, reason text)
language plpgsql security invoker set search_path = '' as $$
declare
  p record;
  e public.practice_exams%rowtype;
  r public.student_resources%rowtype;
  total integer;
  unique_stems integer;
  bad integer;
  section_count integer;
  target_path text;
  fixture_pattern constant text := '^(?:(?:admin|system|smoke|qa|internal|temporary|staging)\s+(?:test|demo|fixture)\y|(?:test|demo|sample|placeholder|dummy|fixture)(?:[[:space:]_-]+(?:[0-9]+|[ivxlcdm]+))?\s*$|(?:test|demo|sample|placeholder|dummy|fixture)\s*[:–—-])';
begin
  if p_kind is null or p_kind not in ('exam','resource') or coalesce(cardinality(p_ids),0) not between 1 and 50 then
    raise exception 'Choose between 1 and 50 exams or resources';
  end if;
  for p in select x.* from public.learning_publication_pairs x
    where (p_kind='exam' and x.exam_id=any(p_ids)) or (p_kind='resource' and x.resource_id=any(p_ids))
    order by x.exam_id for share
  loop
    selected_id := case when p_kind='exam' then p.exam_id else p.resource_id end;
    exam_id := p.exam_id; resource_id := p.resource_id; published := false; reason := null;
    select * into e from public.practice_exams pe where pe.id=p.exam_id for update;
    select * into r from public.student_resources sr where sr.id=p.resource_id for update;
    target_path := '/study-resources/guides/' || p.slug;
    if e.id is null or r.id is null then
      reason := 'The linked exam or study guide is missing.';
    elsif e.id in ('d7676be6-faa5-4917-87aa-ea03321b760e','bba1f08b-b787-456c-810b-901a777d9acf')
      or btrim(e.title) ~* fixture_pattern or btrim(r.title) ~* fixture_pattern then
      reason := 'Private test or demonstration record.';
    elsif e.published and r.is_published then
      published := true;
    elsif nullif(btrim(e.title),'') is null or nullif(btrim(r.title),'') is null or nullif(btrim(r.category),'') is null
      or r.file_type is distinct from 'study_guide' or e.school is distinct from r.school or e.department is distinct from r.department
      or e.course_code is distinct from r.course_code or nullif(btrim(e.course_code),'') is null or e.level is distinct from r.level
      or r.resource_url not in (target_path, 'https://tobixfuoye.com.ng' || target_path, 'https://www.tobixfuoye.com.ng' || target_path)
      or r.resource_url is null
      or (p.reader->>'slug') is distinct from p.slug or (p.reader->>'code') is distinct from e.course_code
      or nullif(btrim(p.reader->>'title'),'') is null
      or (p.reader->>'url') is distinct from target_path
      or jsonb_typeof(p.reader->'sections') is distinct from 'array' then
      reason := 'The exam and its on-site study guide do not match.';
    elsif e.total_questions is null or e.total_questions not between 2 and 500 then
      reason := 'The exam needs a verified bank of 2 to 500 questions.';
    else
      select count(*) into section_count from jsonb_array_elements(p.reader->'sections') z(sec);
      if section_count=0 or exists(select 1 from jsonb_array_elements(p.reader->'sections') z(sec)
         where nullif(btrim(sec->>'topic'),'') is null or nullif(btrim(sec->>'lesson'),'') is null
           or nullif(btrim(sec->>'example'),'') is null) then
        reason := 'The study guide is missing a lesson or worked example.';
      else
        perform 1 from public.practice_questions q where q.exam_id=e.id for share;
        select count(*),count(distinct lower(regexp_replace(btrim(q.question_text),'[[:space:]]+',' ','g'))),
          count(*) filter(where nullif(btrim(q.question_text),'') is null or q.correct_option is null or q.correct_option !~ '^[a-d]$'
                or (select count(distinct nullif(lower(regexp_replace(btrim(o.val),'[[:space:]]+',' ','g')),''))
                      from (values(q.option_a),(q.option_b),(q.option_c),(q.option_d)) o(val))<>4)
        into total, unique_stems, bad from public.practice_questions q where q.exam_id=e.id;
        if total <> e.total_questions or unique_stems <> total or bad <> 0 then
          reason := 'Question count, duplicate stems or answer options need review.';
        else
          update public.student_resources sr set is_published=true, updated_at=now() where sr.id=r.id and sr.is_published is not true;
          update public.practice_exams pe set published=true where pe.id=e.id and pe.published is not true;
          published := true;
        end if;
      end if;
    end if;
    return next;
  end loop;
end;
$$;
revoke all on function public.publish_learning_pairs(text, uuid[]) from public, anon, authenticated;
grant execute on function public.publish_learning_pairs(text, uuid[]) to service_role;
notify pgrst, 'reload schema';
commit;
