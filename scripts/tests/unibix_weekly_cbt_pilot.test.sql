-- Run against a disposable Postgres/Supabase database after loading the pilot schema.
begin;
set local role service_role;
do $$
declare
  r uuid; u uuid := gen_random_uuid(); v uuid := gen_random_uuid();
  started jsonb; submitted jsonb; a uuid; n integer;
begin
  insert into public.unibix_cbt_rounds(slug,title,opens_at,closes_at,duration_seconds)
  values ('test-pilot','Test pilot',now()-interval '1 hour',now()+interval '1 hour',120) returning id into r;
  begin
    perform public.unibix_cbt_start(r,u);
    raise exception 'unexpected draft access';
  exception when raise_exception then
    if sqlerrm <> 'round_not_open' then raise; end if;
  end;
  insert into public.unibix_cbt_round_questions(round_id,position,prompt,options,correct_option)
  select r,i,'Question '||i,array['A','B','C','D'],2 from generate_series(1,15) i;
  update public.unibix_cbt_rounds set state='open' where id=r;
  begin
    update public.unibix_cbt_round_questions set correct_option=3 where round_id=r;
    raise exception 'unexpected open bank write';
  exception when raise_exception then
    if sqlerrm <> 'bank_locked' then raise; end if;
  end;
  started:=public.unibix_cbt_start(r,u);
  a:=(started->>'attemptId')::uuid;
  if jsonb_array_length(started->'questions') <> 15 or (started->'questions'->0) ? 'correct_option'
    or (started->'questions'->0) ? 'correctOption' then raise exception 'unexpected question payload'; end if;
  if (public.unibix_cbt_start(r,u)->>'attemptId')::uuid is distinct from a then
    raise exception 'duplicate attempt';
  end if;
  begin
    perform public.unibix_cbt_submit(r,v,a,'{}');
    raise exception 'unexpected non-owner access';
  exception when raise_exception then
    if sqlerrm <> 'attempt_not_found' then raise; end if;
  end;
  begin
    perform public.unibix_cbt_submit(r,u,a,'{"1":"2"}');
    raise exception 'unexpected invalid answers accepted';
  exception when raise_exception then
    if sqlerrm <> 'invalid_answers' then raise; end if;
  end;
  submitted:=public.unibix_cbt_submit(r,u,a,'{"1":2,"2":3}');
  if submitted ? 'score' or not (submitted ? 'submittedAt') then raise exception 'unexpected receipt'; end if;
  if public.unibix_cbt_submit(r,u,a,'{"1":1}') is distinct from submitted then raise exception 'retry changed receipt'; end if;
  select score into n from public.unibix_cbt_round_attempts where id=a;
  if n is distinct from 1 then raise exception 'wrong final score'; end if;
end;
$$;
reset role;
do $$
begin
  if has_table_privilege('anon','public.unibix_cbt_round_questions','SELECT')
    or has_table_privilege('authenticated','public.unibix_cbt_round_questions','SELECT')
    or has_function_privilege('anon','public.unibix_cbt_start(uuid,uuid)','EXECUTE')
    or has_function_privilege('authenticated','public.unibix_cbt_submit(uuid,uuid,uuid,jsonb)','EXECUTE')
    then raise exception 'unexpected client grants'; end if;
end;
$$;
rollback;
