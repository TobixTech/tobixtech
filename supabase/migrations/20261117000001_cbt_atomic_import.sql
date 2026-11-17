-- Phase 1: transactional admin CSV import.
-- Callable only with the server's service_role key after a trusted admin check.
create or replace function public.cbt_admin_import_questions(
  p_exam_set_id uuid,
  p_rows jsonb
) returns integer
language plpgsql security definer set search_path=''
as $$
declare
  v_set public.cbt_exam_sets%rowtype;
  v_row jsonb;
  v_id uuid;
  v_count integer := 0;
  v_label text;
  v_correct text;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Service role only' using errcode='42501';
  end if;
  select * into v_set from public.cbt_exam_sets where id=p_exam_set_id for update;
  if not found or v_set.publish_status<>'draft' then
    raise exception 'Draft exam set not found';
  end if;
  if jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows) not between 1 and 500 then
    raise exception 'Question batch must contain 1-500 rows';
  end if;

  for v_row in select value from jsonb_array_elements(p_rows)
  loop
    v_correct := lower(v_row->>'correct_option');
    if jsonb_typeof(v_row)<>'object'
       or nullif(trim(v_row->>'question_text'),'') is null
       or v_correct not in ('a','b','c','d')
       or coalesce(v_row->>'difficulty','medium') not in ('easy','medium','hard')
    then raise exception 'Invalid question at row %',v_count+1; end if;
    insert into public.cbt_questions(exam_set_id,question_text,explanation,topic,difficulty,sort_order)
    values(p_exam_set_id,v_row->>'question_text',v_row->>'explanation',v_row->>'topic',
      coalesce(v_row->>'difficulty','medium'),
      (select count(*) from public.cbt_questions where exam_set_id=p_exam_set_id))
    returning id into v_id;
    foreach v_label in array array['a','b','c','d']
    loop
      if nullif(trim(v_row->>('option_'||v_label)),'') is null then
        raise exception 'Missing option % at row %',v_label,v_count+1;
      end if;
      insert into public.cbt_options(question_id,label,option_text,is_correct)
      values(v_id,v_label,v_row->>('option_'||v_label),v_label=v_correct);
    end loop;
    v_count:=v_count+1;
  end loop;
  return v_count;
end $$;
revoke all on function public.cbt_admin_import_questions(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.cbt_admin_import_questions(uuid,jsonb) to service_role;
