-- Review-only schema migration: manual semester controls for both CBT engines.
-- Applying the migration does not change any existing published or question data.
begin;

alter table public.practice_exams
  add column if not exists semester text not null default 'unspecified'
  check (semester in ('first','second','both','unspecified'));
alter table public.practice_exams
  add column if not exists is_frozen boolean not null default false;

-- The new CBT engine may not yet exist in the classic-production database.
-- Apply this migration again after installing the new CBT foundation if needed.
do $new_cbt_fields$
begin
  if to_regclass('public.cbt_exam_sets') is not null then
    execute 'alter table public.cbt_exam_sets add column if not exists semester text not null default ''unspecified'' check (semester in (''first'',''second'',''both'',''unspecified''))';
    execute 'alter table public.cbt_exam_sets add column if not exists is_frozen boolean not null default false';
    execute 'comment on column public.cbt_exam_sets.is_frozen is ''Blocks new authenticated CBT starts without unpublishing a set''';
  end if;
end $new_cbt_fields$;

comment on column public.practice_exams.is_frozen is
  'Blocks NEW classic exam attempts, while keeping published catalog entries and completed reviews accessible.';

-- Keep a concurrent admin freeze from racing an in-flight classic API insert.
create or replace function public.prevent_frozen_classic_exam_attempt()
returns trigger language plpgsql security invoker set search_path=''
as $$
begin
  if exists (
    select 1 from public.practice_exams e
    where e.id = new.exam_id and e.is_frozen = true
  ) then
    raise exception 'Exam frozen for this semester' using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists protect_frozen_classic_attempts on public.exam_attempts;
create trigger protect_frozen_classic_attempts
  before insert on public.exam_attempts
  for each row execute function public.prevent_frozen_classic_exam_attempt();

-- Preserve existing CBT ownership, timing and assessment logic; introduce
-- only the additional freeze guard inside the existing start function.
do $new_cbt_freeze$
begin
  if to_regclass('public.cbt_exam_sets') is not null
     and to_regprocedure('public.cbt_start_attempt(uuid,text)') is not null then
    execute $new_cbt_sql$
create or replace function public.cbt_start_attempt(p_exam_set_id uuid,p_mode text default 'exam')
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_set public.cbt_exam_sets%rowtype; v_count integer; v_attempt public.cbt_attempts%rowtype; v_mode text;
begin
 if v_user is null then raise exception 'Sign in to start an exam' using errcode='28000'; end if;
 select * into v_set from public.cbt_exam_sets where id=p_exam_set_id and publish_status='published';
 if not found then raise exception 'Exam unavailable'; end if;
 if v_set.is_frozen then raise exception 'This exam is frozen for the semester' using errcode='P0001'; end if;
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
$new_cbt_sql$;
    execute 'revoke execute on function public.cbt_start_attempt(uuid,text) from public, anon';
    execute 'grant execute on function public.cbt_start_attempt(uuid,text) to authenticated';
  end if;
end $new_cbt_freeze$;

commit;
