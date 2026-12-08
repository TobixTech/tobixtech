-- Guarded push RPCs for a host cutover. Existing callers and queue rows are unchanged.
begin;
create or replace function public.unibix_cbt_push_claim_since(p_limit integer,p_not_before timestamptz)
returns table(event_id uuid,device_id uuid,claim_id uuid)
language plpgsql security invoker set search_path=''
as $$
declare e public.unibix_cbt_push_events%rowtype; boundary uuid; n integer; first_set timestamptz; last_set timestamptz; leader uuid;
begin
  if p_not_before is null or p_limit is null or p_limit not between 1 and 12 then return; end if;
  -- Group once transactionally; delivery locking and RPC ownership remain intact.
  if not pg_try_advisory_xact_lock(846205221207::bigint) then return; end if;
  select min(x.created_at) into first_set from public.unibix_cbt_push_events x
    where x.kind='set' and not x.expanded and x.batch_leader is null
    and x.created_at>=greatest(p_not_before,now()-interval '1 day');
  if first_set is not null then
    select max(x.created_at) into last_set from public.unibix_cbt_push_events x
      where x.kind='set' and not x.expanded and x.batch_leader is null
      and x.created_at>=first_set and x.created_at<first_set+interval '10 minutes';
    if last_set<=now()-interval '2 minutes' or first_set<=now()-interval '10 minutes' then
      select x.id into leader from public.unibix_cbt_push_events x
        where x.kind='set' and not x.expanded and x.batch_leader is null
        and x.created_at>=first_set and x.created_at<first_set+interval '10 minutes'
        and public.unibix_cbt_source_is_current(x.kind,x.source_id,x.owner_uid)
        order by x.created_at,x.id limit 1;
      update public.unibix_cbt_push_events x
        set batch_leader=leader,expanded=x.id is distinct from leader
        where x.kind='set' and not x.expanded and x.batch_leader is null
        and x.created_at>=first_set and x.created_at<first_set+interval '10 minutes';
    end if;
  end if;
  -- An interrupted claim could already have reached FCM. Never automatically send it twice.
  update public.unibix_cbt_push_deliveries d set status='unknown'
    where d.status='sending' and d.claimed_at<now()-interval '2 minutes';
  update public.unibix_cbt_push_deliveries d set status='skipped'
    from public.unibix_cbt_push_events e0 where e0.id=d.event_id and d.status='queued'
    and e0.created_at<now()-interval '1 day';
  for e in
    select * from public.unibix_cbt_push_events x
    where not x.expanded and x.created_at>=greatest(p_not_before,now()-interval '1 day')
    and (x.kind<>'set' or x.batch_leader=x.id)
    order by (x.kind='result') desc,x.created_at,x.id limit 3 for update skip locked
  loop
    if not ((e.kind <> 'set' or e.batch_leader is null) and public.unibix_cbt_source_is_current(e.kind,e.source_id,e.owner_uid)
      or (e.kind='set' and e.batch_leader=e.id and exists(
        select 1 from public.unibix_cbt_push_events member where member.batch_leader=e.id
        and public.unibix_cbt_source_is_current(member.kind,member.source_id,member.owner_uid)))) then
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
    where d.status='queued' and e1.created_at>=greatest(p_not_before,now()-interval '1 day')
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
create or replace function public.unibix_cbt_push_target_since(p_event uuid,p_device uuid,p_claim uuid,p_not_before timestamptz)
returns table(token text,kind text) language sql stable security invoker set search_path=''
as $$
  select t.fcm_token,e.kind from public.unibix_cbt_push_deliveries d
  join public.unibix_cbt_push_events e on e.id=d.event_id
  join public.unibix_fcm_devices t on t.id=d.device_id and t.owner_uid=d.owner_uid
  where d.event_id=p_event and d.device_id=p_device and d.claim_id=p_claim and d.status='sending'
  and d.claimed_at>=now()-interval '2 minutes'
  and t.updated_at>now()-interval '30 days'
  and p_not_before is not null and e.created_at>=greatest(p_not_before,now()-interval '1 day')
  and (e.owner_uid is null or e.owner_uid=t.owner_uid)
  and ((e.kind <> 'set' or e.batch_leader is null) and public.unibix_cbt_source_is_current(e.kind,e.source_id,e.owner_uid)
      or (e.kind='set' and e.batch_leader=e.id and exists(
        select 1 from public.unibix_cbt_push_events member where member.batch_leader=e.id
        and public.unibix_cbt_source_is_current(member.kind,member.source_id,member.owner_uid))))
$$;


create or replace function public.unibix_ai_reply_claim_push_since(p_owner uuid,p_not_before timestamptz)
returns table(request_id uuid,fcm_token text) language sql security definer set search_path='' as $$
 update public.unibix_ai_reply_jobs j set push_claimed=true
 from (
  select x.owner_uid,x.installation,x.request_id,d.fcm_token
  from public.unibix_ai_reply_jobs x
  join public.unibix_fcm_devices d on d.id=x.device_id and d.owner_uid=x.owner_uid and d.installation=x.installation
  join auth.users u on u.id=x.owner_uid
  where (p_owner is null or x.owner_uid=p_owner) and x.state='ready' and not x.foreground and not x.acknowledged and not x.push_claimed
    and p_not_before is not null and x.created_at>=p_not_before
    and x.revision=x.ready_background_revision and x.expires_at>clock_timestamp()
    and x.ready_at>clock_timestamp()-interval '2 minutes'
    and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
    and (u.banned_until is null or u.banned_until<=clock_timestamp())
    and (select count(*) from public.user_profiles p where p.email=lower(u.email))=1
    and exists(select 1 from public.user_profiles p where p.auth_user_id=u.id and p.email=lower(u.email))
  order by x.ready_at limit 1 for update of x,d skip locked
 ) c
 where (j.owner_uid,j.installation,j.request_id)=(c.owner_uid,c.installation,c.request_id)
 returning j.request_id,c.fcm_token;
$$;
revoke all on function public.unibix_cbt_push_claim_since(integer,timestamptz),public.unibix_cbt_push_target_since(uuid,uuid,uuid,timestamptz),public.unibix_ai_reply_claim_push_since(uuid,timestamptz) from public,anon,authenticated,service_role;
grant execute on function public.unibix_cbt_push_claim_since(integer,timestamptz),public.unibix_cbt_push_target_since(uuid,uuid,uuid,timestamptz),public.unibix_ai_reply_claim_push_since(uuid,timestamptz) to service_role;
commit;
