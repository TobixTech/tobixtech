-- Draft only. Requires 300_unibix_public_push.sql. No backfill, scheduler, or sends.
begin;

create table public.unibix_cbt_push_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('set','post','result')),
  source_id uuid not null,
  owner_uid uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  cursor_device uuid,
  expanded boolean not null default false,
  unique(kind,source_id),
  check ((kind='result') = (owner_uid is not null))
);
create table public.unibix_cbt_push_deliveries (
  event_id uuid not null references public.unibix_cbt_push_events(id) on delete cascade,
  device_id uuid not null,
  owner_uid uuid not null references auth.users(id) on delete cascade,
  status text not null default 'queued' check (status in ('queued','sending','accepted','unregistered','not_sent','unknown','skipped')),
  claim_id uuid,
  claimed_at timestamptz,
  primary key(event_id,device_id)
);
create index unibix_cbt_push_expand on public.unibix_cbt_push_events (created_at,id) where not expanded;
create index unibix_cbt_push_get on public.unibix_cbt_push_deliveries(status,event_id,device_id);
create index unibix_cbt_push_target_owner on public.unibix_cbt_push_deliveries(owner_uid);
alter table public.unibix_cbt_push_events enable row level security;
alter table public.unibix_cbt_push_deliveries enable row level security;
revoke all on public.unibix_cbt_push_events,public.unibix_cbt_push_deliveries from public,anon,authenticated;
grant select,insert,update,delete on public.unibix_cbt_push_events,public.unibix_cbt_push_deliveries to service_role;

create function public.unibix_cbt_is_post(p_category text,p_tags text[])
returns boolean language sql immutable security invoker set search_path=''
as $$
  select coalesce(lower(btrim(p_category)) in ('cbt','exam-practice'),false)
    or exists(select 1 from unnest(p_tags) as t(tag) where lower(btrim(t.tag))='cbt');
$$;

create function public.unibix_cbt_capture()
returns trigger language plpgsql security invoker set search_path=''
as $$
declare u uuid; k text;
begin
  -- Site moderation/release and official scoring write through trusted service/admin roles.
  -- Direct student/authenticated mutations never generate sends.
  if current_user not in ('postgres','service_role') then return new; end if;
  if tg_table_name='practice_exams' then
    if not coalesce(new.published,false) or coalesce(new.is_frozen,true)
      or new.school is distinct from 'Federal University Oye-Ekiti (FUOYE)' then return new; end if;
    if tg_op='UPDATE' then
      if coalesce(old.published,false) then return new; end if;
    end if;
    k:='set';
  elsif tg_table_name='talk_posts' then
    if not coalesce(new.is_published,false) or not public.unibix_cbt_is_post(new.category,new.tags) then return new; end if;
    if tg_op='UPDATE' then
      if coalesce(old.is_published,false) and public.unibix_cbt_is_post(old.category,old.tags) then return new; end if;
    end if;
    k:='post';
  elsif tg_table_name='exam_attempts' then
    if new.status is null or new.status not in ('submitted','failed') or new.submitted_at is null then return new; end if;
    if tg_op='UPDATE' then
      if old.submitted_at is not null and old.status in ('submitted','failed') then return new; end if;
    end if;
    -- Canonical web/mobile attempts own a user_profile; user_id can be null.
    select p.auth_user_id into u from public.user_profiles p
      join public.practice_exams x on x.id=new.exam_id
      where p.id=new.profile_id and p.auth_user_id is not null
      and x.school='Federal University Oye-Ekiti (FUOYE)';
    if u is null or (new.user_id is not null and new.user_id<>u) then return new; end if;
    k:='result';
  else return new;
  end if;
  insert into public.unibix_cbt_push_events(kind,source_id,owner_uid)
    values(k,new.id,u) on conflict(kind,source_id) do nothing;
  return new;
end
$$;

create trigger unibix_cbt_set_publish after insert or update of published on public.practice_exams
  for each row execute function public.unibix_cbt_capture();
create trigger unibix_cbt_post_publish after insert or update of is_published,category,tags on public.talk_posts
  for each row execute function public.unibix_cbt_capture();
create trigger unibix_cbt_result_submit after insert or update of status,submitted_at on public.exam_attempts
  for each row execute function public.unibix_cbt_capture();

create function public.unibix_cbt_source_is_current(p_kind text,p_source uuid,p_owner uuid)
returns boolean language sql stable security invoker set search_path=''
as $$
  select case p_kind
    when 'set' then exists(
      select 1 from public.practice_exams x where x.id=p_source and x.published and not x.is_frozen
      and x.school='Federal University Oye-Ekiti (FUOYE)'
      and exists(select 1 from public.practice_questions q where q.exam_id=x.id))
    when 'post' then exists(
      select 1 from public.talk_posts p where p.id=p_source and p.is_published and public.unibix_cbt_is_post(p.category,p.tags))
    when 'result' then exists(
      select 1 from public.exam_attempts a
      join public.user_profiles p on p.id=a.profile_id
      join public.practice_exams x on x.id=a.exam_id
      where a.id=p_source and a.status in ('submitted','failed') and a.submitted_at is not null
      and p.auth_user_id=p_owner
      and (a.user_id is null or a.user_id=p_owner)
      and x.school='Federal University Oye-Ekiti (FUOYE)')
    else false end;
$$;

create function public.unibix_cbt_push_claim(p_limit integer)
returns table(event_id uuid,device_id uuid,claim_id uuid)
language plpgsql security invoker set search_path=''
as $$
declare e public.unibix_cbt_push_events%rowtype; boundary uuid; n integer;
begin
  if p_limit is null or p_limit not between 1 and 12 then return; end if;
  -- An interrupted claim could already have reached FCM. Never automatically send it twice.
  update public.unibix_cbt_push_deliveries d set status='unknown'
    where d.status='sending' and d.claimed_at<now()-interval '2 minutes';
  update public.unibix_cbt_push_deliveries d set status='skipped'
    from public.unibix_cbt_push_events e0 where e0.id=d.event_id and d.status='queued'
    and e0.created_at<now()-interval '1 day';
  for e in
    select * from public.unibix_cbt_push_events x
    where not x.expanded and x.created_at>=now()-interval '1 day'
    order by (x.kind='result') desc,x.created_at,x.id limit 3 for update skip locked
  loop
    if not public.unibix_cbt_source_is_current(e.kind,e.source_id,e.owner_uid) then
      update public.unibix_cbt_push_events set expanded=true where id=e.id;
      continue;
    end if;
    with audience as materialized (
      select d.id,d.owner_uid from public.unibix_fcm_devices d
      where d.updated_at>now()-interval '30 days'
      and (e.cursor_device is null or d.id>e.cursor_device)
      and (e.owner_uid is null or d.owner_uid=e.owner_uid)
      order by d.id limit 250
    ), inserted as (
      insert into public.unibix_cbt_push_deliveries(event_id,device_id,owner_uid)
        select e.id,a.id,a.owner_uid from audience a on conflict on constraint unibix_cbt_push_deliveries_pkey do nothing
        returning unibix_cbt_push_deliveries.device_id
    )
    select (array_agg(a.id order by a.id desc))[1],count(*) into boundary,n from audience a;
    update public.unibix_cbt_push_events set cursor_device=boundary,expanded=(n<250) where id=e.id;
  end loop;
  return query with candidates as (
    select d.event_id,d.device_id from public.unibix_cbt_push_deliveries d
    join public.unibix_cbt_push_events e1 on e1.id=d.event_id
    where d.status='queued' and e1.created_at>=now()-interval '1 day'
    order by (e1.kind='result') desc,e1.created_at,d.event_id,d.device_id
    limit p_limit for update of d skip locked
  )
  update public.unibix_cbt_push_deliveries d
    set status='sending',claimed_at=now(),claim_id=gen_random_uuid() from candidates c
    where d.event_id=c.event_id and d.device_id=c.device_id
    returning d.event_id,d.device_id,d.claim_id;
end
$$;

-- Active installations come only from the already email-verified mobile registration route.
-- Recheck the source and opt-in/current owner immediately before contacting FCM.
create function public.unibix_cbt_push_target(p_event uuid,p_device uuid,p_claim uuid)
returns table(token text,kind text) language sql stable security invoker set search_path=''
as $$
  select t.fcm_token,e.kind from public.unibix_cbt_push_deliveries d
  join public.unibix_cbt_push_events e on e.id=d.event_id
  join public.unibix_fcm_devices t on t.id=d.device_id and t.owner_uid=d.owner_uid
  where d.event_id=p_event and d.device_id=p_device and d.claim_id=p_claim and d.status='sending'
  and d.claimed_at>=now()-interval '2 minutes'
  and t.updated_at>now()-interval '30 days'
  and e.created_at>=now()-interval '1 day'
  and (e.owner_uid is null or e.owner_uid=t.owner_uid)
  and public.unibix_cbt_source_is_current(e.kind,e.source_id,e.owner_uid)
$$;

create function public.unibix_cbt_push_finish(p_event uuid,p_device uuid,p_claim uuid,p_status text,p_token text)
returns boolean language plpgsql security invoker set search_path=''
as $$
declare u uuid;
begin
  if p_status is null or p_status not in ('accepted','unregistered','not_sent','unknown','skipped') then return false; end if;
  update public.unibix_cbt_push_deliveries d set status=p_status
    where d.event_id=p_event and d.device_id=p_device and d.claim_id=p_claim and d.status='sending'
    returning d.owner_uid into u;
  if not found then return false; end if;
  if p_status='unregistered' and p_token is not null then
    delete from public.unibix_fcm_devices where id=p_device and owner_uid=u and fcm_token=p_token;
  end if;
  return true;
end
$$;

revoke all on function public.unibix_cbt_capture(),public.unibix_cbt_is_post(text,text[]),public.unibix_cbt_source_is_current(text,uuid,uuid),public.unibix_cbt_push_claim(integer),public.unibix_cbt_push_target(uuid,uuid,uuid),public.unibix_cbt_push_finish(uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.unibix_cbt_capture(),public.unibix_cbt_is_post(text,text[]),public.unibix_cbt_source_is_current(text,uuid,uuid),public.unibix_cbt_push_claim(integer),public.unibix_cbt_push_target(uuid,uuid,uuid),public.unibix_cbt_push_finish(uuid,uuid,uuid,text,text) to service_role;
commit;
