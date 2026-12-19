begin;
alter table public.unibix_offline_practice_packs
  drop constraint if exists unibix_offline_practice_packs_question_count_check,
  add constraint unibix_offline_practice_packs_question_count_check check (question_count between 1 and 100);

-- Self-reported study markers only. Never use this table for grades, rewards or ranking.
create table public.study_markers (
  owner uuid not null references auth.users on delete cascade,
  seq bigint generated always as identity,
  day date not null, event text not null check(length(event)<=110),
  primary key(owner,day,event), unique(owner,seq)
);
alter table public.study_markers enable row level security;
revoke all on public.study_markers from public, anon, authenticated;
grant select,insert on public.study_markers to service_role;

create function public.study_sync(p_owner uuid,p_cursor bigint,p_rows jsonb) returns jsonb
language plpgsql security invoker set search_path=public,pg_temp as $$
declare today date:=(now() at time zone 'Africa/Lagos')::date; result jsonb;
begin
  if p_owner is null or p_cursor<0 or jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows)>100 then raise exception 'invalid page'; end if;
  -- Serialise writes per account so an in-flight lower sequence cannot be skipped.
  perform pg_advisory_xact_lock(hashtextextended(p_owner::text,1));
  if exists(select from jsonb_to_recordset(p_rows) x(day date,event text)
    where day is null or day not between today-365 and today or event is null
      or event !~ '^(chapter:[a-zA-Z0-9-]{1,90}:[0-9]{1,2}|offline:[a-z0-9-]{1,80}:[1-9][0-9]{0,6})$') then
    raise exception 'invalid marker';
  end if;
  insert into study_markers(owner,day,event)
   select p_owner,day,event from jsonb_to_recordset(p_rows) x(day date,event text)
   on conflict do nothing;
  if exists(select from study_markers where owner=p_owner and day in
    (select day from jsonb_to_recordset(p_rows) x(day date)) group by day having count(*)>250) then
    raise exception 'daily marker limit';
  end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by seq),'[]') into result
    from (select seq,day,event from study_markers where owner=p_owner and seq>p_cursor order by seq limit 100) x;
  return result;
end $$;
revoke all on function public.study_sync(uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.study_sync(uuid,bigint,jsonb) to service_role;
commit;
