-- Apply before Worker deployment. Service-only RPC, never returns grading data.
begin;
set local lock_timeout = '3s';
create or replace function public.cbt_save_changes(p_profile uuid,p_exam uuid,p_attempt uuid,p_changes jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare a record; sheet jsonb;
begin
  select t.status,t.started_at,e.duration_minutes into a
    from public.exam_attempts t join public.practice_exams e on e.id=t.exam_id
    where t.id=p_attempt and t.profile_id=p_profile and t.exam_id=p_exam and e.published
    for update of t;
  if not found then return '{"code":"MISSING"}'; end if;
  if a.status is distinct from 'in_progress' then return '{"code":"CLOSED"}'; end if;
  if a.started_at is null or a.duration_minutes is null or
     clock_timestamp() >= a.started_at + make_interval(mins=>a.duration_minutes)
    then return '{"code":"EXPIRED"}'; end if;
  if jsonb_typeof(p_changes) is distinct from 'object' then return '{"code":"INVALID"}'; end if;
  if (select count(*) from jsonb_each(p_changes)) not between 1 and 500 or exists (
    select 1 from jsonb_each_text(p_changes) x left join public.practice_questions q
    on q.id=x.key::uuid and q.exam_id=p_exam
    where q.id is null or x.key<>q.id::text or x.value not in ('a','b','c','d')
  ) then return '{"code":"INVALID"}'; end if;
  delete from public.exam_answers b using jsonb_each_text(p_changes) x
    where b.attempt_id=p_attempt and b.question_id=x.key::uuid and x.value is null;
  insert into public.exam_answers as b(attempt_id,question_id,selected_option,is_correct)
    select p_attempt,q.id,x.value,q.correct_option=x.value
    from jsonb_each_text(p_changes) x join public.practice_questions q on q.id=x.key::uuid
    where x.value is not null and q.exam_id=p_exam
    on conflict(attempt_id,question_id) do update set
      selected_option=excluded.selected_option,is_correct=excluded.is_correct
      where b.selected_option is distinct from excluded.selected_option;
  select jsonb_object_agg(question_id,selected_option) into sheet from public.exam_answers where attempt_id=p_attempt;
  return jsonb_build_object('attempt',jsonb_build_object('id',p_attempt,'status',a.status,'started_at',a.started_at),
    'duration_minutes',a.duration_minutes,'server_now',clock_timestamp(),'answers',coalesce(sheet,'{}'::jsonb));
end $$;
revoke all on function public.cbt_save_changes(uuid,uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.cbt_save_changes(uuid,uuid,uuid,jsonb) to service_role;

lock table public.practice_questions in share row exclusive mode;
alter table public.practice_exams add column if not exists catalog_question_count integer not null default 0;
update public.practice_exams e set catalog_question_count=(select count(*) from public.practice_questions q where q.exam_id=e.id);
create or replace function public.adjust_catalog_count() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' and old.exam_id is not distinct from new.exam_id then return null; end if;
  if tg_op<>'INSERT' then update public.practice_exams set catalog_question_count=catalog_question_count-1 where id=old.exam_id; end if;
  if tg_op<>'DELETE' then update public.practice_exams set catalog_question_count=catalog_question_count+1 where id=new.exam_id; end if;
  return null;
end $$;
revoke all on function public.adjust_catalog_count() from public,anon,authenticated;
drop trigger if exists maintain_catalog_count on public.practice_questions;
create trigger maintain_catalog_count after insert or update of exam_id or delete on public.practice_questions
for each row execute function public.adjust_catalog_count();
commit;
