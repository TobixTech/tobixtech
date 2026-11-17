-- Phase 5: let the owner reload non-answer-key questions after a deadline.
-- Saving or changing answers is STILL blocked by cbt_save_answer's server-side ends_at check.
-- This permits an expired test to load and submit the answers previously saved.
create or replace function public.cbt_get_attempt_questions(p_attempt_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a public.cbt_attempts%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='28000'; end if;
  select * into a from public.cbt_attempts where id=p_attempt_id and user_id=auth.uid();
  if not found then raise exception 'Attempt not found'; end if;
  if a.attempt_status <> 'in_progress' then raise exception 'Attempt already submitted'; end if;
  -- Deliberately do not block question retrieval when ends_at has passed.
  -- This function NEVER returns correct option IDs, is_correct, or explanations.
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id',q.id,'question_text',q.question_text,'topic',q.topic,
        'options',(
          select jsonb_agg(
            jsonb_build_object('id',o.id,'label',o.label,'text',o.option_text)
            order by o.label
          ) from public.cbt_options o where o.question_id=q.id
        )
      ) order by q.sort_order,q.id
    )
    from public.cbt_questions q where q.exam_set_id=a.exam_set_id
  ),'[]'::jsonb);
end $$;
revoke execute on function public.cbt_get_attempt_questions(uuid) from public,anon;
grant execute on function public.cbt_get_attempt_questions(uuid) to authenticated;
