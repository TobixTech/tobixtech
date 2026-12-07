-- Requires 300_unibix_public_push.sql. No automatic sends.
begin;
create table if not exists public.unibix_fcm_announcements (
  id uuid primary key default gen_random_uuid(),
  actor uuid not null,
  title text not null check(length(title) between 1 and 120),
  body text not null check(length(body) between 1 and 400),
  route text not null default 'home' check(route in ('home','settings')),
  audience_count integer not null default 0 check(audience_count>=0),
  created_at timestamptz not null default now(),
  queued_at timestamptz
);
create table if not exists public.unibix_fcm_deliveries (
  campaign_id uuid not null references public.unibix_fcm_announcements(id) on delete cascade,
  device_id uuid not null,
  status text not null default 'queued' check(status in ('queued','sending','accepted','unregistered','not_sent','unknown','skipped')),
  claimed_at timestamptz,
  claim_id uuid,
  primary key(campaign_id,device_id)
);
create index if not exists unibix_fcm_dispatch on public.unibix_fcm_deliveries(campaign_id,status,device_id);
alter table public.unibix_fcm_announcements enable row level security;
alter table public.unibix_fcm_deliveries enable row level security;
revoke all on public.unibix_fcm_announcements,public.unibix_fcm_deliveries from public,anon,authenticated;
grant select,insert,update,delete on public.unibix_fcm_announcements,public.unibix_fcm_deliveries to service_role;
create or replace function public.unibix_fcm_preview(p_actor uuid,p_title text,p_body text,p_route text)
returns jsonb language plpgsql security invoker set search_path=''
as $$
declare v_id uuid; v_count integer;
begin
  -- Bound the retained audience snapshots without affecting queued dispatch.
  delete from public.unibix_fcm_announcements where actor=p_actor and queued_at is null and created_at<now()-interval '30 minutes';
  insert into public.unibix_fcm_announcements(actor,title,body,route)
    values(p_actor,p_title,p_body,p_route) returning id into v_id;
  insert into public.unibix_fcm_deliveries(campaign_id,device_id)
    select v_id,id from public.unibix_fcm_devices where updated_at>now()-interval '30 days';
  get diagnostics v_count=row_count;
  update public.unibix_fcm_announcements set audience_count=v_count where id=v_id;
  return jsonb_build_object('id',v_id,'eligibleCount',v_count);
end;
$$;
create or replace function public.unibix_fcm_enqueue(p_actor uuid,p_id uuid,p_expected integer)
returns text language plpgsql security invoker set search_path=''
as $$
declare a public.unibix_fcm_announcements%rowtype;
begin
  select * into a from public.unibix_fcm_announcements where id=p_id and actor=p_actor for update;
  if not found then return 'missing'; end if;
  if a.audience_count<>p_expected then return 'changed'; end if;
  if a.queued_at is not null then return 'queued'; end if;
  if a.created_at<now()-interval '10 minutes' or p_expected<1 then return 'changed'; end if;
  update public.unibix_fcm_announcements set queued_at=now() where id=p_id;
  return 'queued';
end;
$$;
create or replace function public.unibix_fcm_claim(p_actor uuid,p_id uuid,p_limit integer)
returns table(device_id uuid,claim_id uuid,title text,body text,route text)
language plpgsql security invoker set search_path=''
as $$
declare a public.unibix_fcm_announcements%rowtype;
begin
  select * into a from public.unibix_fcm_announcements x where x.id=p_id and x.actor=p_actor and x.queued_at is not null;
  if not found or p_limit is null or p_limit<1 or p_limit>12 then return; end if;
  -- Never double-send failures occurring between provider acceptance and receipt recording.
  update public.unibix_fcm_deliveries d set status='unknown'
    where d.campaign_id=p_id and d.status='sending' and d.claimed_at<now()-interval '2 minutes';
  if a.queued_at<now()-interval '1 day' then
    update public.unibix_fcm_deliveries d set status='skipped' where d.campaign_id=p_id and d.status='queued';
    return;
  end if;
  return query with q as (
    select d.device_id from public.unibix_fcm_deliveries d
    where d.campaign_id=p_id and d.status='queued'
    order by d.device_id limit p_limit for update skip locked
  ), upd as (
    update public.unibix_fcm_deliveries d set status='sending',claimed_at=now(),claim_id=gen_random_uuid()
    from q where d.campaign_id=p_id and d.device_id=q.device_id
    returning d.device_id,d.claim_id
  )
  select upd.device_id,upd.claim_id,a.title,a.body,a.route from upd;
end;
$$;
revoke all on function public.unibix_fcm_preview(uuid,text,text,text), public.unibix_fcm_enqueue(uuid,uuid,integer), public.unibix_fcm_claim(uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.unibix_fcm_preview(uuid,text,text,text), public.unibix_fcm_enqueue(uuid,uuid,integer), public.unibix_fcm_claim(uuid,uuid,integer) to service_role;
commit;
