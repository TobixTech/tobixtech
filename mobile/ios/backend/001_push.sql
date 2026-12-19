begin;

create table public.mobile_push_installs (
  id bigint generated always as identity primary key,
  installation_key text not null unique check (installation_key ~ '^[a-f0-9]{64}$'),
  expo_token text unique check (expo_token ~ '^(ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]{8,200}\]$'),
  updated_at timestamptz not null default now(),
  revoked_at timestamptz,
  bucket_at timestamptz not null default now(),
  hits smallint not null default 1
);
create table public.mobile_push_announcements (
  id uuid primary key default gen_random_uuid(),
  actor uuid not null,
  title text not null check (char_length(title) between 1 and 70),
  body text not null check (char_length(body) between 1 and 180),
  route text not null check (route in ('home','guide','cbt','settings')),
  audience_count integer not null check (audience_count >= 0),
  created_at timestamptz not null default now(),
  launched_at timestamptz
);
create table public.mobile_push_deliveries (
  announcement_id uuid not null references public.mobile_push_announcements,
  install_id bigint not null references public.mobile_push_installs,
  queued_at timestamptz not null default now(),
  state text not null default 'queued' check (state in ('queued','processing','accepted','invalid','rejected','unknown')),
  provider_ticket text,
  primary key (announcement_id, install_id)
);

alter table public.mobile_push_installs enable row level security;
alter table public.mobile_push_announcements enable row level security;
alter table public.mobile_push_deliveries enable row level security;
revoke all on public.mobile_push_installs, public.mobile_push_announcements, public.mobile_push_deliveries from public, anon, authenticated;
grant select, insert, update, delete on public.mobile_push_installs, public.mobile_push_announcements, public.mobile_push_deliveries to service_role;
grant usage, select on sequence public.mobile_push_installs_id_seq to service_role;

-- Only call after proof verification. Duplicate tokens do not reveal existing installs.
create function public.mobile_push_register(p_key text,p_token text) returns text
language plpgsql set search_path = '' as $$
declare install_id bigint;
begin
  insert into public.mobile_push_installs (installation_key)
  values (p_key)
  on conflict (installation_key) do update set
    hits = case when mobile_push_installs.bucket_at < now()-interval '15 minutes' then 1 else mobile_push_installs.hits+1 end,
    bucket_at = case when mobile_push_installs.bucket_at < now()-interval '15 minutes' then now() else mobile_push_installs.bucket_at end
  where mobile_push_installs.hits < 12 or mobile_push_installs.bucket_at < now()-interval '15 minutes'
  returning id into install_id;
  if install_id is null then return 'limited'; end if;
  update public.mobile_push_installs set expo_token=p_token, updated_at=now(), revoked_at=null where id=install_id;
  return 'ok';
exception when unique_violation then return 'unavailable';
end
$$;

create function public.mobile_push_preview(p_actor uuid,p_title text,p_body text,p_route text) returns jsonb
language plpgsql set search_path = '' as $$
declare n integer; preview_id uuid;
begin
  select count(*) into n from public.mobile_push_installs
    where expo_token is not null and revoked_at is null and updated_at > now()-interval '30 days';
  insert into public.mobile_push_announcements(actor,title,body,route,audience_count)
    values (p_actor,p_title,p_body,p_route,n) returning id into preview_id;
  return jsonb_build_object('id',preview_id,'eligibleCount',n);
end
$$;

create function public.mobile_push_launch(p_actor uuid,p_id uuid,p_count integer) returns jsonb
language plpgsql set search_path = '' as $$
declare a public.mobile_push_announcements%rowtype; n integer;
begin
  select * into a from public.mobile_push_announcements where id=p_id and actor=p_actor for update;
  if not found then return jsonb_build_object('status','missing'); end if;
  if a.launched_at is not null then return jsonb_build_object('status','queued','count',a.audience_count); end if;
  if a.created_at < now()-interval '10 minutes' or p_count <= 0 or a.audience_count is distinct from p_count then
    return jsonb_build_object('status','expired');
  end if;
  insert into public.mobile_push_deliveries (announcement_id, install_id)
    select p_id,id from public.mobile_push_installs
      where expo_token is not null and revoked_at is null and updated_at > now()-interval '30 days';
  get diagnostics n = row_count;
  if n <> p_count then
    delete from public.mobile_push_deliveries where announcement_id=p_id;
    return jsonb_build_object('status','changed');
  end if;
  update public.mobile_push_announcements set launched_at=now() where id=p_id;
  return jsonb_build_object('status','queued','count',n);
end
$$;

revoke all on function public.mobile_push_register(text,text), public.mobile_push_preview(uuid,text,text,text), public.mobile_push_launch(uuid,uuid,integer) from public, anon, authenticated;
grant execute on function public.mobile_push_register(text,text), public.mobile_push_preview(uuid,text,text,text), public.mobile_push_launch(uuid,uuid,integer) to service_role;

commit;
