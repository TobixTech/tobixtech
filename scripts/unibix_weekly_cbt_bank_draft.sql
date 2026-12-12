create or replace function public.unibix_cbt_create_bank_draft(
  p_slug text, p_title text, p_opens_at timestamptz, p_closes_at timestamptz,
  p_duration integer, p_exam_ids uuid[], p_total integer
) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  draft_id uuid; bank uuid; bank_index int := 0; quota int; picked int;
  banks int := cardinality(p_exam_ids); seen text[] := '{}'; pool jsonb := '[]';
  counts jsonb := '[]'; chunk jsonb;
begin
  if p_slug is null or p_slug !~ '^[a-z0-9][a-z0-9-]{2,79}$'
    or coalesce(length(btrim(p_title)),0) not between 4 and 120
    or p_duration is null or p_duration not between 60 and 3600
    or p_opens_at is null or p_closes_at is null or not isfinite(p_opens_at) or not isfinite(p_closes_at)
    or p_closes_at < p_opens_at + make_interval(secs => p_duration)
    or p_total is null or p_total not between 15 and 30
    or banks is null or banks not between 1 and 10
    or (select count(distinct id) from unnest(p_exam_ids) as s(id)) <> banks
  then raise exception 'invalid_bank_draft'; end if;

  -- Each requested set must be public, unfrozen, and genuinely a FUOYE set.
  perform id from public.practice_exams
   where id = any(p_exam_ids) and published is true and is_frozen is false
     and school in ('Federal University Oye-Ekiti (FUOYE)', 'FUOYE')
   order by id for share;
  get diagnostics picked = row_count;
  if picked <> banks then raise exception 'invalid_bank_sources'; end if;

  foreach bank in array p_exam_ids loop
    bank_index := bank_index + 1;
    quota := p_total / banks + case when bank_index <= p_total % banks then 1 else 0 end;
    with candidates as (
      select q.id, q.question_text as prompt,
        array[btrim(q.option_a),btrim(q.option_b),btrim(q.option_c),btrim(q.option_d)] as options,
        strpos('abcd', lower(btrim(q.correct_option))) as correct_option,
        regexp_replace(lower(btrim(q.question_text)), '[[:space:]]+', ' ', 'g') as stem
      from public.practice_questions q where q.exam_id = bank
        and lower(btrim(q.correct_option)) in ('a','b','c','d')
        and length(btrim(q.question_text))>0
        and (select count(distinct lower(btrim(v))) from unnest(array[q.option_a,q.option_b,q.option_c,q.option_d]) as a(v) where btrim(v)<>'')=4
    ), unique_items as (
      select distinct on (stem) * from candidates where not (stem = any(seen)) order by stem,id
    ), sample as (
      select * from unique_items order by random() limit quota
    )
    select count(*), coalesce(jsonb_agg(jsonb_build_object('prompt',prompt,'options',options,'correct_option',correct_option)),'[]'),
      seen || coalesce(array_agg(stem),'{}') into picked,chunk,seen from sample;
    if picked <> quota then raise exception 'not_enough_distinct_bank_questions'; end if;
    pool := pool || chunk;
    counts := counts || jsonb_build_array(jsonb_build_object('examId',bank,'count',picked));
  end loop;

  insert into public.unibix_cbt_rounds(slug,title,state,opens_at,closes_at,duration_seconds)
  values(p_slug,btrim(p_title),'draft',p_opens_at,p_closes_at,p_duration)
  on conflict (slug) do nothing returning id into draft_id;
  if draft_id is null then raise exception 'bank_draft_slug_taken'; end if;

  insert into public.unibix_cbt_round_questions(round_id,position,prompt,options,correct_option)
  select draft_id, row_number() over (order by random())::int, prompt, options, correct_option
  from jsonb_to_recordset(pool) as q(prompt text, options text[], correct_option integer);
  return jsonb_build_object('id',draft_id,'state','draft','slug',p_slug,'questionCount',p_total,'sources',counts);
end;
$$;
revoke all on function public.unibix_cbt_create_bank_draft(text,text,timestamptz,timestamptz,integer,uuid[],integer) from public, anon, authenticated;
grant execute on function public.unibix_cbt_create_bank_draft(text,text,timestamptz,timestamptz,integer,uuid[],integer) to service_role;
