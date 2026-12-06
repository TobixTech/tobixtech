begin;
create table if not exists public.unibix_fcm_devices(
  id uuid primary key default gen_random_uuid(),
  owner_uid uuid not null references auth.users(id) on delete cascade,
  installation text not null check (installation ~ '^[a-f0-9]{16}$'),
  fcm_token text not null unique check (length(fcm_token) between 40 and 512 and fcm_token ~ '^[A-Za-z0-9_:-]+$'),
  updated_at timestamptz not null default now(),
  unique(owner_uid,installation)
);
alter table public.unibix_fcm_devices enable row level security;
revoke all on public.unibix_fcm_devices from public,anon,authenticated;
grant select,insert,update,delete on public.unibix_fcm_devices to service_role;
create index if not exists unibix_fcm_active on public.unibix_fcm_devices(updated_at,id);
create or replace function public.unibix_fcm_register(p_owner uuid,p_installation text,p_token text)
returns text language plpgsql security invoker set search_path=''
as $$
declare existing_at timestamptz; existing_token text;
begin
  if p_owner is null or p_installation is null or p_installation !~ '^[a-f0-9]{16}$'
    or p_token is null or length(p_token) not between 40 and 512 or p_token !~ '^[A-Za-z0-9_:-]+$' then return 'invalid'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_owner::text, 91042));
  select updated_at,fcm_token into existing_at,existing_token from public.unibix_fcm_devices where owner_uid=p_owner and installation=p_installation;
  if existing_at>now()-interval '20 minutes' and existing_token=p_token then return 'ok'; end if;
  if existing_at>now()-interval '10 seconds' and existing_token<>p_token then return 'limited'; end if;
  delete from public.unibix_fcm_devices where owner_uid=p_owner and updated_at<now()-interval '30 days';
  if existing_at is null and (select count(*) from public.unibix_fcm_devices where owner_uid=p_owner)>=8 then return 'limited'; end if;
  insert into public.unibix_fcm_devices(owner_uid,installation,fcm_token) values(p_owner,p_installation,p_token)
   on conflict(owner_uid,installation) do update set fcm_token=excluded.fcm_token,updated_at=now();
  return 'ok';
exception when unique_violation then return 'conflict';
end;
$$;
revoke all on function public.unibix_fcm_register(uuid,text,text) from public,anon,authenticated;
grant execute on function public.unibix_fcm_register(uuid,text,text) to service_role;
commit;
