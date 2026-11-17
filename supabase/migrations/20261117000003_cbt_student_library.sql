-- Phase 5: safely list saved questions and recent attempts.
-- Review and execute ONLY in an isolated staging database before any production migration.
-- No changes to the existing legacy exam tables.
create or replace function public.cbt_get_bookmarks()
returns jsonb language plpgsql security definer set search_path=''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode='28000';
  end if;
  -- No answer key or explanation is returned by this function.
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'question_id', q.id,
        'question_text', q.question_text,
        'topic', q.topic,
        'exam_set_id', e.id,
        'exam_title', e.title,
        'course_id', e.course_id,
        'created_at', b.created_at
      ) order by b.created_at desc)
    from public.cbt_bookmarks b
    join public.cbt_questions q on q.id=b.question_id
    join public.cbt_exam_sets e on e.id=q.exam_set_id
    where b.user_id=auth.uid()
  ), '[]'::jsonb);
end $$;
revoke execute on function public.cbt_get_bookmarks() from public,anon;
grant execute on function public.cbt_get_bookmarks() to authenticated;

create or replace function public.cbt_get_recent_attempts(p_limit integer default 20)
returns jsonb language plpgsql security definer set search_path=''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode='28000';
  end if;
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'attempt_id', a.id,
        'exam_set_id', a.exam_set_id,
        'exam_title', e.title,
        'status', a.attempt_status,
        'mode', a.attempt_mode,
        'started_at', a.started_at,
        'submitted_at', a.submitted_at,
        'percentage', a.percentage,
        'total_questions', a.total_questions,
        'correct_answers', a.correct_answers
      ) order by a.started_at desc)
    from (
      select * from public.cbt_attempts
      where user_id=auth.uid()
      order by started_at desc
      limit greatest(1,least(coalesce(p_limit,20),50))
    ) a
    join public.cbt_exam_sets e on e.id=a.exam_set_id
  ),'[]'::jsonb);
end $$;
revoke execute on function public.cbt_get_recent_attempts(integer) from public,anon;
grant execute on function public.cbt_get_recent_attempts(integer) to authenticated;
