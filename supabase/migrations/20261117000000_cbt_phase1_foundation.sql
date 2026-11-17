-- Phase 1: additive CBT foundation. REVIEW ONLY; do not run until approved.
-- Existing practice_exams/practice_questions/exam_attempts/exam_answers remain unchanged.
-- Prefix avoids collisions with the site's existing departments table.

create table if not exists public.cbt_schools (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists public.cbt_departments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.cbt_schools(id),
  name text not null,
  unique(school_id,name)
);
create table if not exists public.cbt_courses (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.cbt_departments(id),
  level text not null,
  code text not null,
  title text not null,
  unique(department_id,level,code)
);
create table if not exists public.cbt_exam_sets (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.cbt_courses(id),
  title text not null,
  description text,
  duration_minutes integer not null default 30 check(duration_minutes between 1 and 1440),
  exam_type text not null default 'timed' check (exam_type in ('practice','timed','past_question')),
  publish_status text not null default 'draft' check(publish_status in ('draft','published')),
  legacy_exam_id uuid unique,
  created_at timestamptz not null default now()
);
create table if not exists public.cbt_questions (
  id uuid primary key default gen_random_uuid(),
  exam_set_id uuid not null references public.cbt_exam_sets(id) on delete cascade,
  question_text text not null,
  explanation text,
  topic text,
  difficulty text not null default 'medium' check(difficulty in ('easy','medium','hard')),
  sort_order integer not null default 0
);
create table if not exists public.cbt_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.cbt_questions(id) on delete cascade,
  label text not null check(label in ('a','b','c','d')),
  option_text text not null,
  is_correct boolean not null default false,
  unique(question_id,label)
);
create unique index if not exists cbt_one_correct_option on public.cbt_options(question_id) where is_correct;
create table if not exists public.cbt_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_set_id uuid not null references public.cbt_exam_sets(id),
  attempt_mode text not null check(attempt_mode in ('practice','exam')),
  attempt_status text not null default 'in_progress' check(attempt_status in ('in_progress','submitted')),
  started_at timestamptz not null default now(),
  ends_at timestamptz,
  submitted_at timestamptz,
  total_questions integer not null,
  correct_answers integer,
  percentage numeric(5,2),
  check (attempt_mode='practice' or ends_at is not null)
);
create table if not exists public.cbt_attempt_answers (
  attempt_id uuid not null references public.cbt_attempts(id) on delete cascade,
  question_id uuid not null references public.cbt_questions(id),
  option_id uuid not null references public.cbt_options(id),
  answered_at timestamptz not null default now(),
  primary key(attempt_id,question_id)
);
create table if not exists public.cbt_bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.cbt_questions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,question_id)
);
create index if not exists cbt_questions_set_idx on public.cbt_questions(exam_set_id,sort_order);
create index if not exists cbt_attempts_owner_idx on public.cbt_attempts(user_id,started_at desc);
create index if not exists cbt_answers_attempt_idx on public.cbt_attempt_answers(attempt_id);

-- Additive backfill with stable legacy UUIDs, safe to rerun.
insert into public.cbt_schools(name)
select distinct coalesce(nullif(trim(school),''),'Federal University Oye-Ekiti')
from public.practice_exams on conflict(name) do nothing;
insert into public.cbt_departments(school_id,name)
select distinct s.id, coalesce(nullif(trim(e.department),''),'Unspecified')
from public.practice_exams e
join public.cbt_schools s on s.name=coalesce(nullif(trim(e.school),''),'Federal University Oye-Ekiti')
on conflict(school_id,name) do nothing;
insert into public.cbt_courses(department_id,level,code,title)
select distinct on (d.id,e.level,coalesce(nullif(trim(e.course_code),''),nullif(trim(e.subject),''),'UNKNOWN'))
  d.id,e.level,coalesce(nullif(trim(e.course_code),''),nullif(trim(e.subject),''),'UNKNOWN'),e.subject
from public.practice_exams e
join public.cbt_schools s on s.name=coalesce(nullif(trim(e.school),''),'Federal University Oye-Ekiti')
join public.cbt_departments d on d.school_id=s.id and d.name=coalesce(nullif(trim(e.department),''),'Unspecified')
order by d.id,e.level,coalesce(nullif(trim(e.course_code),''),nullif(trim(e.subject),''),'UNKNOWN'),e.created_at
on conflict(department_id,level,code) do nothing;
insert into public.cbt_exam_sets(id,course_id,title,description,duration_minutes,exam_type,publish_status,legacy_exam_id)
select e.id,c.id,e.title,e.description,e.duration_minutes,
  case when lower(e.title) like '%past question%' then 'past_question' else 'timed' end,
  case when e.published then 'published' else 'draft' end,e.id
from public.practice_exams e
join public.cbt_schools s on s.name=coalesce(nullif(trim(e.school),''),'Federal University Oye-Ekiti')
join public.cbt_departments d on d.school_id=s.id and d.name=coalesce(nullif(trim(e.department),''),'Unspecified')
join public.cbt_courses c on c.department_id=d.id and c.level=e.level and c.code=coalesce(nullif(trim(e.course_code),''),nullif(trim(e.subject),''),'UNKNOWN')
on conflict(id) do nothing;
insert into public.cbt_questions(id,exam_set_id,question_text,explanation,topic,difficulty)
select q.id,q.exam_id,q.question_text,q.explanation,q.topic,q.difficulty
from public.practice_questions q join public.cbt_exam_sets s on s.id=q.exam_id
on conflict(id) do nothing;
insert into public.cbt_options(question_id,label,option_text,is_correct)
select q.id,v.label,v.option_text,v.label=q.correct_option
from public.practice_questions q
cross join lateral (values ('a',q.option_a),('b',q.option_b),('c',q.option_c),('d',q.option_d)) v(label,option_text)
join public.cbt_questions cq on cq.id=q.id
on conflict(question_id,label) do nothing;

-- Every table has RLS, including non-public answer storage.
alter table public.cbt_schools enable row level security;
alter table public.cbt_departments enable row level security;
alter table public.cbt_courses enable row level security;
alter table public.cbt_exam_sets enable row level security;
alter table public.cbt_questions enable row level security;
alter table public.cbt_options enable row level security;
alter table public.cbt_attempts enable row level security;
alter table public.cbt_attempt_answers enable row level security;
alter table public.cbt_bookmarks enable row level security;

create policy "cbt schools readable" on public.cbt_schools for select to anon,authenticated using(true);
create policy "cbt departments readable" on public.cbt_departments for select to anon,authenticated using(true);
create policy "cbt courses readable" on public.cbt_courses for select to anon,authenticated using(true);
create policy "cbt published sets readable" on public.cbt_exam_sets for select to anon,authenticated using(publish_status='published');
create policy "cbt own attempts readable" on public.cbt_attempts for select to authenticated using(user_id=(select auth.uid()));
create policy "cbt own bookmarks readable" on public.cbt_bookmarks for select to authenticated using(user_id=(select auth.uid()));
-- No direct question, option, answer INSERT/UPDATE/SELECT policies for students.
revoke all on public.cbt_questions,public.cbt_options,public.cbt_attempt_answers from anon,authenticated;
revoke insert,update,delete on public.cbt_attempts from anon,authenticated;
revoke insert,update,delete on public.cbt_exam_sets,public.cbt_courses,public.cbt_departments,public.cbt_schools from anon,authenticated;
revoke insert,update,delete on public.cbt_bookmarks from anon,authenticated;
grant select on public.cbt_schools,public.cbt_departments,public.cbt_courses,public.cbt_exam_sets to anon,authenticated;
grant select on public.cbt_attempts,public.cbt_bookmarks to authenticated;

-- Privileged RPCs check authenticated user and row ownership explicitly.
create or replace function public.cbt_start_attempt(p_exam_set_id uuid,p_mode text default 'exam')
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_set public.cbt_exam_sets%rowtype; v_count integer; v_attempt public.cbt_attempts%rowtype; v_mode text;
begin
 if v_user is null then raise exception 'Sign in to start an exam' using errcode='28000'; end if;
 select * into v_set from public.cbt_exam_sets where id=p_exam_set_id and publish_status='published';
 if not found then raise exception 'Exam unavailable'; end if;
 v_mode:=case when v_set.exam_type='past_question' then 'exam' else p_mode end;
 if v_mode not in ('practice','exam') then raise exception 'Invalid attempt mode'; end if;
 select count(*) into v_count from public.cbt_questions where exam_set_id=p_exam_set_id;
 if v_count=0 then raise exception 'No questions in this exam'; end if;
 if exists (
   select 1 from public.cbt_questions q where q.exam_set_id=p_exam_set_id and
   (select count(*) from public.cbt_options o where o.question_id=q.id)<>4
 ) then raise exception 'Exam contains incomplete questions'; end if;
 insert into public.cbt_attempts(user_id,exam_set_id,attempt_mode,ends_at,total_questions)
 values(v_user,p_exam_set_id,v_mode,case when v_mode='exam' then now()+make_interval(mins=>v_set.duration_minutes) else null end,v_count)
 returning * into v_attempt;
 return jsonb_build_object('attempt_id',v_attempt.id,'mode',v_mode,'started_at',v_attempt.started_at,'ends_at',v_attempt.ends_at,'total_questions',v_count);
end $$;

create or replace function public.cbt_get_attempt_questions(p_attempt_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a public.cbt_attempts%rowtype;
begin
 select * into a from public.cbt_attempts where id=p_attempt_id and user_id=auth.uid();
 if not found then raise exception 'Attempt not found'; end if;
 if a.attempt_status<>'in_progress' then raise exception 'Attempt already submitted'; end if;
 if a.ends_at is not null and now()>a.ends_at then raise exception 'Exam time has expired'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'question_text',q.question_text,'topic',q.topic,'options',
   (select jsonb_agg(jsonb_build_object('id',o.id,'label',o.label,'text',o.option_text) order by o.label)
    from public.cbt_options o where o.question_id=q.id)) order by q.sort_order,q.id)
  from public.cbt_questions q where q.exam_set_id=a.exam_set_id),'[]'::jsonb);
end $$;

create or replace function public.cbt_save_answer(p_attempt_id uuid,p_question_id uuid,p_option_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a public.cbt_attempts%rowtype; v_correct boolean; v_explanation text;
begin
 select * into a from public.cbt_attempts where id=p_attempt_id and user_id=auth.uid() for update;
 if not found then raise exception 'Attempt not found'; end if;
 if a.attempt_status<>'in_progress' or (a.ends_at is not null and now()>a.ends_at) then raise exception 'Attempt closed'; end if;
 if not exists(select 1 from public.cbt_questions q join public.cbt_options o on o.question_id=q.id
               where q.id=p_question_id and q.exam_set_id=a.exam_set_id and o.id=p_option_id)
 then raise exception 'Invalid option for this attempt'; end if;
 insert into public.cbt_attempt_answers(attempt_id,question_id,option_id)
 values(p_attempt_id,p_question_id,p_option_id)
 on conflict(attempt_id,question_id) do update set option_id=excluded.option_id,answered_at=now();
 if a.attempt_mode='practice' then
   select o.is_correct,q.explanation into v_correct,v_explanation
   from public.cbt_options o join public.cbt_questions q on q.id=o.question_id where o.id=p_option_id;
   return jsonb_build_object('saved',true,'is_correct',v_correct,'explanation',v_explanation);
 end if;
 return jsonb_build_object('saved',true);
end $$;

create or replace function public.cbt_submit_attempt(p_attempt_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a public.cbt_attempts%rowtype; v_correct integer; v_percentage numeric;
begin
 select * into a from public.cbt_attempts where id=p_attempt_id and user_id=auth.uid() for update;
 if not found then raise exception 'Attempt not found'; end if;
 if a.attempt_status='submitted' then return public.cbt_get_attempt_result(p_attempt_id); end if;
 select count(*) filter(where o.is_correct) into v_correct
 from public.cbt_attempt_answers aa join public.cbt_options o on o.id=aa.option_id
 where aa.attempt_id=p_attempt_id;
 v_percentage:=round(v_correct*100.0/nullif(a.total_questions,0),2);
 update public.cbt_attempts set attempt_status='submitted',submitted_at=now(),correct_answers=v_correct,percentage=v_percentage where id=p_attempt_id;
 return public.cbt_get_attempt_result(p_attempt_id);
end $$;

create or replace function public.cbt_get_attempt_result(p_attempt_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a public.cbt_attempts%rowtype; v_answered integer;
begin
 select * into a from public.cbt_attempts where id=p_attempt_id and user_id=auth.uid() and attempt_status='submitted';
 if not found then raise exception 'Submitted attempt not found'; end if;
 select count(*) into v_answered from public.cbt_attempt_answers where attempt_id=a.id;
 return jsonb_build_object('attempt_id',a.id,'total_questions',a.total_questions,'correct_answers',a.correct_answers,
   'wrong_answers',v_answered-a.correct_answers,'unanswered_questions',a.total_questions-v_answered,
   'percentage',a.percentage,'started_at',a.started_at,'submitted_at',a.submitted_at,
   'timed_out',a.ends_at is not null and a.submitted_at>a.ends_at);
end $$;

create or replace function public.cbt_get_attempt_review(p_attempt_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a public.cbt_attempts%rowtype;
begin
 select * into a from public.cbt_attempts where id=p_attempt_id and user_id=auth.uid() and attempt_status='submitted';
 if not found then raise exception 'Submitted attempt not found'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('question_id',q.id,'question_text',q.question_text,'explanation',q.explanation,
 'selected_option_id',aa.option_id,'correct_option_id',(select o.id from public.cbt_options o where o.question_id=q.id and o.is_correct),
 'options',(select jsonb_agg(jsonb_build_object('id',o.id,'label',o.label,'text',o.option_text) order by o.label)
 from public.cbt_options o where o.question_id=q.id)) order by q.sort_order,q.id)
 from public.cbt_questions q left join public.cbt_attempt_answers aa on aa.attempt_id=a.id and aa.question_id=q.id
 where q.exam_set_id=a.exam_set_id),'[]'::jsonb);
end $$;

create or replace function public.cbt_toggle_bookmark(p_question_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_removed integer;
begin
 if v_user is null then raise exception 'Sign in required' using errcode='28000'; end if;
 if not exists (select 1 from public.cbt_questions q join public.cbt_exam_sets s on s.id=q.exam_set_id
                where q.id=p_question_id and s.publish_status='published') then raise exception 'Question unavailable'; end if;
 delete from public.cbt_bookmarks where user_id=v_user and question_id=p_question_id;
 get diagnostics v_removed=row_count;
 if v_removed>0 then return jsonb_build_object('bookmarked',false); end if;
 insert into public.cbt_bookmarks(user_id,question_id) values(v_user,p_question_id) on conflict do nothing;
 return jsonb_build_object('bookmarked',true);
end $$;

-- Re-creating functions above is idempotent; explicit grants limit exposed RPCs.
revoke execute on function public.cbt_start_attempt(uuid,text) from public,anon;
revoke execute on function public.cbt_get_attempt_questions(uuid) from public,anon;
revoke execute on function public.cbt_save_answer(uuid,uuid,uuid) from public,anon;
revoke execute on function public.cbt_submit_attempt(uuid) from public,anon;
revoke execute on function public.cbt_get_attempt_result(uuid) from public,anon;
revoke execute on function public.cbt_get_attempt_review(uuid) from public,anon;
revoke execute on function public.cbt_toggle_bookmark(uuid) from public,anon;
grant execute on function public.cbt_start_attempt(uuid,text) to authenticated;
grant execute on function public.cbt_get_attempt_questions(uuid) to authenticated;
grant execute on function public.cbt_save_answer(uuid,uuid,uuid) to authenticated;
grant execute on function public.cbt_submit_attempt(uuid) to authenticated;
grant execute on function public.cbt_get_attempt_result(uuid) to authenticated;
grant execute on function public.cbt_get_attempt_review(uuid) to authenticated;
grant execute on function public.cbt_toggle_bookmark(uuid) to authenticated;

-- Publish safety: all questions must have exactly four choices and one correct choice.
create or replace function public.cbt_validate_publish() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.publish_status='published' and (tg_op='INSERT' or old.publish_status is distinct from 'published') then
   if not exists(select 1 from public.cbt_questions where exam_set_id=new.id) or
   exists(select 1 from public.cbt_questions q where q.exam_set_id=new.id
     and ((select count(*) from public.cbt_options o where o.question_id=q.id)<>4 or
          (select count(*) from public.cbt_options o where o.question_id=q.id and o.is_correct)<>1))
   then raise exception 'Every question needs four options and exactly one correct answer before publishing'; end if;
 end if;
 return new;
end $$;
drop trigger if exists cbt_check_publish on public.cbt_exam_sets;
create trigger cbt_check_publish before insert or update of publish_status on public.cbt_exam_sets
for each row execute function public.cbt_validate_publish();
revoke execute on function public.cbt_validate_publish() from public,anon,authenticated;
