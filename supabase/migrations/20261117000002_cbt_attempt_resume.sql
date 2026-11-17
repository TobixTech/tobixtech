-- Phase 2: resume only the signed-in student's current attempt.
-- Do not run against production without isolated staging validation.
create or replace function public.cbt_get_attempt_state(p_attempt_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a public.cbt_attempts%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='28000'; end if;
  select * into a from public.cbt_attempts
  where id=p_attempt_id and user_id=auth.uid();
  if not found then raise exception 'Attempt not found'; end if;
  return jsonb_build_object(
    'attempt_id',a.id,'exam_set_id',a.exam_set_id,
    'attempt_mode',a.attempt_mode,'attempt_status',a.attempt_status,
    'started_at',a.started_at,'ends_at',a.ends_at,'total_questions',a.total_questions,
    'answers',coalesce((
      select jsonb_agg(jsonb_build_object('question_id',aa.question_id,'option_id',aa.option_id))
      from public.cbt_attempt_answers aa where aa.attempt_id=a.id
    ),'[]'::jsonb)
  );
end $$;
revoke execute on function public.cbt_get_attempt_state(uuid) from public,anon;
grant execute on function public.cbt_get_attempt_state(uuid) to authenticated;
