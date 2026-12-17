create or replace function public.cbt_admin_console(op text, payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.academic_course_catalog; lane_name text; pos int; topics jsonb; affected uuid; outdata jsonb;
begin
 if auth.uid() is null or not exists(select 1 from auth.users u where u.id=auth.uid() and u.deleted_at is null and (u.banned_until is null or u.banned_until<now()) and (u.raw_app_meta_data->>'role'='admin' or u.raw_app_meta_data->'is_admin'='true'::jsonb)) then raise insufficient_privilege;end if;
 if op='list' then
  select jsonb_build_object('saved',exists(select 1 from vault.secrets where name='cbt.gemini.v1'),'jobs',coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb)) into outdata from
  (select id,day,lane,slot,code,department,status,chapters,failures,issue from public.cbt_jobs order by day desc,lane,slot limit 120)t;
  return outdata;
 elsif op='save' then
  return jsonb_build_object('ok',public.cbt_save_gemini(payload->>'candidate'));
 elsif op='queue' then
  select * into strict c from public.academic_course_catalog where id=(payload->>'id')::uuid and verification_status='verified';
  lane_name:=payload->>'lane';pos:=(payload->>'slot')::int;topics:=payload->'topics';
  if c.level<>(case when pos<=case lane_name when '0900' then 6 else 30 end then 100 when pos<=case lane_name when '0900' then 9 else 45 end then 200 else c.level end) or c.level>400
   or (pos>case lane_name when '0900' then 9 else 45 end and c.level<300) then raise exception 'level';end if;
  if topics is null then
   if c.source_url is null or c.source_url !~ '^https://' then return jsonb_build_object('ok',false);end if;
 elsif jsonb_array_length(topics) is distinct from 10 or (select count(distinct lower(trim(t->>'name'))) from jsonb_array_elements(topics)t where length(trim(t->>'name')) between 1 and 150 and t->>'url' like 'https://%' and length(t->>'evidence') between 300 and 5000)<>10 then raise exception 'topics';end if;
  insert into public.cbt_jobs(day,lane,slot,course,scope,code,department,brief,issue)
  values((payload->>'day')::date,lane_name,pos,c.id,lower(trim(concat_ws('|',c.course_code,c.course_title,c.level,c.semester))),c.course_code,c.department,case when topics is null then jsonb_build_object('source_url',c.source_url,'title',c.course_title,'level',c.level,'semester',c.semester) else jsonb_build_object('topics',topics) end,
 case when topics is null then 'Awaiting automatic source research' end) on conflict do nothing returning id into affected;
 elsif op in ('pause','retry') then
  update public.cbt_jobs set status=case op when 'pause' then 'paused' else 'queued' end,lease=null,failures=0,due=now()
  where id=(payload->>'id')::uuid and ((op='pause' and status in ('queued','working')) or (op='retry' and status in ('paused','blocked'))) returning id into affected;
 end if;
 return jsonb_build_object('ok',affected is not null);
end $$;
revoke all on function public.cbt_admin_console(text,jsonb) from public,anon;
grant execute on function public.cbt_admin_console(text,jsonb) to authenticated;
