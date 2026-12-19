alter table public.unibix_cbt_rounds
  add column if not exists draft_revision integer not null default 1 check (draft_revision >= 1);
grant delete on public.unibix_cbt_round_questions to service_role;

create or replace function public.unibix_update_weekly_draft(
  p_round uuid, p_revision integer, p_title text, p_opens timestamptz, p_closes timestamptz,
  p_duration integer, p_questions jsonb
) returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if p_title is null or char_length(btrim(p_title)) not between 3 and 120
     or p_revision is null or p_revision < 1
     or p_opens is null or p_opens <= now() or p_closes is null
     or p_duration is null or p_duration not between 60 and 3600
     or p_closes < p_opens + make_interval(secs=>p_duration)
     or p_questions is null or jsonb_typeof(p_questions) <> 'array'
     or jsonb_array_length(p_questions) not between 15 and 30 then
    return false;
  end if;
  update public.unibix_cbt_rounds
    set title=btrim(p_title), opens_at=p_opens, closes_at=p_closes, duration_seconds=p_duration, draft_revision=p_revision+1
    where id=p_round and state='draft' and draft_revision=p_revision;
  if not found then return false; end if;
  delete from public.unibix_cbt_round_questions where round_id=p_round;
  insert into public.unibix_cbt_round_questions(round_id,position,prompt,options,correct_option)
    select p_round, n, v->>'prompt', array(select jsonb_array_elements_text(v->'options')),
      (v->>'correctOption')::integer from jsonb_array_elements(p_questions) with ordinality as items(v,n);
  return true;
end;
$$;
revoke all on function public.unibix_update_weekly_draft(uuid,integer,text,timestamptz,timestamptz,integer,jsonb) from public,anon,authenticated;
grant execute on function public.unibix_update_weekly_draft(uuid,integer,text,timestamptz,timestamptz,integer,jsonb) to service_role;
