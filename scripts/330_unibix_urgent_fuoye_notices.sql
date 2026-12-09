-- Run after scripts/300_unibix_public_push.sql. No backfill or trigger sends.
begin;
alter table public.unibix_fcm_devices add column if not exists urgent_fuoye_opted_at timestamptz;
create or replace function public.unibix_fcm_register_notice_scope(p_owner uuid,p_installation text,p_token text,p_fuoye_urgent boolean)
returns text language plpgsql security invoker set search_path='' as $$
declare v_result text;
begin
  v_result := public.unibix_fcm_register(p_owner,p_installation,p_token);
  if v_result='ok' then
    update public.unibix_fcm_devices set urgent_fuoye_opted_at=case when p_fuoye_urgent is true then now() else null end
      where owner_uid=p_owner and installation=p_installation and fcm_token=p_token;
    if not found then return 'conflict'; end if;
  end if;
  return v_result;
end $$;
create table if not exists public.unibix_urgent_fuoye_notices (
  id uuid primary key default gen_random_uuid(),
  actor uuid not null,
  post_id uuid not null,
  source_url text not null check(length(source_url) between 24 and 512),
  category text not null check(category in ('fees_deadline','lecture_venue','exam_timetable','school_deadline')),
  fingerprint text not null check(length(fingerprint)=32),
  title text not null check(length(title) between 1 and 120),
  audience_count integer not null default 0,
  created_at timestamptz not null default now(),
  queued_at timestamptz,
  expires_at timestamptz not null
);
create unique index if not exists unibix_urgent_fuoye_once_post
  on public.unibix_urgent_fuoye_notices(post_id) where queued_at is not null;
create unique index if not exists unibix_urgent_fuoye_once_source
  on public.unibix_urgent_fuoye_notices(source_url) where queued_at is not null;
create table if not exists public.unibix_urgent_fuoye_deliveries (
  notice_id uuid not null references public.unibix_urgent_fuoye_notices(id) on delete cascade,
  device_id uuid not null,
  owner_uid uuid not null,
  status text not null default 'queued' check(status in ('queued','sending','accepted','unregistered','not_sent','unknown','skipped')),
  claimed_at timestamptz, claim_id uuid,
  primary key(notice_id,device_id)
);
create index if not exists unibix_urgent_fuoye_dispatch on public.unibix_urgent_fuoye_deliveries(notice_id,status,device_id);
alter table public.unibix_urgent_fuoye_notices enable row level security;
alter table public.unibix_urgent_fuoye_deliveries enable row level security;
revoke all on public.unibix_urgent_fuoye_notices, public.unibix_urgent_fuoye_deliveries from public,anon,authenticated;
grant select,insert,update,delete on public.unibix_urgent_fuoye_notices, public.unibix_urgent_fuoye_deliveries to service_role;

create or replace function public.unibix_urgent_fuoye_current(p_post uuid,p_fingerprint text)
returns boolean language sql stable security invoker set search_path='' as $$
  select exists(select 1 from public.talk_posts p where p.id=p_post and p.is_published
    and p.category in ('admission','admissions','campus') and p.slug ~ '^[a-z0-9][a-z0-9-]{0,139}$'
    and md5(jsonb_build_array(p.slug,p.title,p.body,p.category)::text)=p_fingerprint)
$$;
create or replace function public.unibix_urgent_fuoye_preview(p_actor uuid,p_post uuid,p_source text,p_category text,p_title text,p_body text,p_slug text,p_post_category text,p_expires timestamptz)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare v_id uuid; v_count integer; v_stamp text;
begin
  v_stamp:=md5(jsonb_build_array(p_slug,p_title,p_body,p_post_category)::text);
  if p_expires is null or p_expires<=now() or p_expires>now()+interval '1 day' or
    not public.unibix_urgent_fuoye_current(p_post,v_stamp) then return jsonb_build_object('code','stale'); end if;
  if exists(select 1 from public.unibix_urgent_fuoye_notices where queued_at is not null and (post_id=p_post or source_url=p_source))
    then return jsonb_build_object('code','duplicate'); end if;
  delete from public.unibix_urgent_fuoye_notices where actor=p_actor and queued_at is null and created_at<now()-interval '30 minutes';
  insert into public.unibix_urgent_fuoye_notices(actor,post_id,source_url,category,fingerprint,title,expires_at)
    values(p_actor,p_post,p_source,p_category,v_stamp,left(btrim(p_title),120),p_expires) returning id into v_id;
  insert into public.unibix_urgent_fuoye_deliveries(notice_id,device_id,owner_uid)
    select v_id,d.id,d.owner_uid from public.unibix_fcm_devices d
    where d.updated_at>now()-interval '30 days' and d.urgent_fuoye_opted_at>now()-interval '30 days';
  get diagnostics v_count=row_count;
  update public.unibix_urgent_fuoye_notices set audience_count=v_count where id=v_id;
  return jsonb_build_object('id',v_id,'eligibleCount',v_count);
end $$;
create or replace function public.unibix_urgent_fuoye_queue(p_actor uuid,p_id uuid,p_expected integer)
returns text language plpgsql security invoker set search_path='' as $$
declare n public.unibix_urgent_fuoye_notices%rowtype;
begin
  select * into n from public.unibix_urgent_fuoye_notices where id=p_id and actor=p_actor for update;
  if not found then return 'missing'; end if;
  if n.audience_count<>p_expected or coalesce(p_expected,0)<1 then return 'stale'; end if;
  if n.queued_at is not null then return 'queued'; end if;
  if n.expires_at<=now() or n.created_at<now()-interval '10 minutes' or
    not public.unibix_urgent_fuoye_current(n.post_id,n.fingerprint) then return 'stale'; end if;
  update public.unibix_urgent_fuoye_notices set queued_at=now() where id=p_id;
  return 'queued';
exception when unique_violation then return 'duplicate';
end $$;
create or replace function public.unibix_urgent_fuoye_claim(p_actor uuid,p_id uuid,p_limit integer)
returns table(device_id uuid,owner_uid uuid,claim_id uuid)
language plpgsql security invoker set search_path='' as $$
declare n public.unibix_urgent_fuoye_notices%rowtype;
begin
  select * into n from public.unibix_urgent_fuoye_notices where id=p_id and actor=p_actor and queued_at is not null;
  if not found or p_limit is null or p_limit not between 1 and 12 then return; end if;
  update public.unibix_urgent_fuoye_deliveries d set status='unknown'
    where d.notice_id=p_id and d.status='sending' and d.claimed_at<now()-interval '2 minutes';
  if n.expires_at<=now() or not public.unibix_urgent_fuoye_current(n.post_id,n.fingerprint) then
    update public.unibix_urgent_fuoye_deliveries d set status='skipped' where d.notice_id=p_id and d.status='queued';
    return;
  end if;
  return query with take as (
    select d.device_id from public.unibix_urgent_fuoye_deliveries d where d.notice_id=p_id and d.status='queued'
    order by d.device_id limit p_limit for update skip locked
  )
  update public.unibix_urgent_fuoye_deliveries d set status='sending',claimed_at=now(),claim_id=gen_random_uuid()
    from take where d.notice_id=p_id and d.device_id=take.device_id returning d.device_id,d.owner_uid,d.claim_id;
end $$;

revoke all on function public.unibix_fcm_register_notice_scope(uuid,text,text,boolean),
 public.unibix_urgent_fuoye_current(uuid,text),public.unibix_urgent_fuoye_preview(uuid,uuid,text,text,text,text,text,text,timestamptz),
 public.unibix_urgent_fuoye_queue(uuid,uuid,integer),public.unibix_urgent_fuoye_claim(uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.unibix_fcm_register_notice_scope(uuid,text,text,boolean),
 public.unibix_urgent_fuoye_current(uuid,text),public.unibix_urgent_fuoye_preview(uuid,uuid,text,text,text,text,text,text,timestamptz),
 public.unibix_urgent_fuoye_queue(uuid,uuid,integer),public.unibix_urgent_fuoye_claim(uuid,uuid,integer) to service_role;
commit;
