-- Draft only. Requires a protected worker and explicit feature configuration.
begin;
create table public.unibix_ai_reply_jobs (
  owner_uid uuid not null references auth.users(id) on delete cascade,
  installation text not null check (installation ~ '^[a-f0-9]{16}$'),
  request_id uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  state text not null default 'pending' check (state in ('pending','ready','failed')),
  messages jsonb,
  answer text check (char_length(answer) <= 3000),
  foreground boolean not null default true,
  revision integer not null default 0 check (revision >= 0),
  acknowledged boolean not null default false,
  attempts integer not null default 0,
  lease uuid,
  available_at timestamptz not null default now(),
  push_claimed boolean not null default false,
  primary key(owner_uid, installation, request_id),
  check (messages is null or (jsonb_typeof(messages) = 'array' and octet_length(messages::text) <= 33000)),
  check ((state = 'pending') = (messages is not null)),
  check ((state = 'ready') = (answer is not null))
);
alter table public.unibix_ai_reply_jobs enable row level security;
revoke all on public.unibix_ai_reply_jobs from public, anon, authenticated;
grant select,insert,update,delete on public.unibix_ai_reply_jobs to service_role;
create index unibix_ai_reply_pending on public.unibix_ai_reply_jobs(available_at) where state='pending';
create index unibix_ai_reply_expiry on public.unibix_ai_reply_jobs(expires_at);

create function public.unibix_ai_reply_enqueue(p_uid uuid,p_installation text,p_request uuid,p_messages jsonb)
returns text language plpgsql set search_path = '' as $$
declare existing text;
begin
  -- Serialize enqueue only per verified account, not past generation or network calls.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('unibix_reply:'||p_uid::text, 0));
  if not exists (select 1 from public.unibix_fcm_devices d where d.owner_uid=p_uid and d.installation=p_installation) then
    return 'not_registered';
  end if;
  select state into existing from public.unibix_ai_reply_jobs
   where owner_uid=p_uid and installation=p_installation and request_id=p_request;
  if found then return 'existing'; end if;
  if (select count(*) from public.unibix_ai_reply_jobs where owner_uid=p_uid and state='pending' and expires_at > now()) >= 3 then return 'limited'; end if;
  if not coalesce(public.unibix_ai_take(p_uid),false) then return 'limited'; end if;
  insert into public.unibix_ai_reply_jobs(owner_uid,installation,request_id,messages)
    values(p_uid,p_installation,p_request,p_messages);
  return 'pending';
end;
$$;
revoke all on function public.unibix_ai_reply_enqueue(uuid,text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.unibix_ai_reply_enqueue(uuid,text,uuid,jsonb) to service_role;

create function public.unibix_ai_reply_claim()
returns setof public.unibix_ai_reply_jobs language sql set search_path = '' as $$
  update public.unibix_ai_reply_jobs as j set attempts=j.attempts+1,lease=gen_random_uuid(),available_at=now()+interval '90 seconds'
  from (select owner_uid,installation,request_id from public.unibix_ai_reply_jobs
    where state='pending' and attempts<3 and expires_at>now() and available_at<=now()
    order by available_at limit 1 for update skip locked) as c
  where (j.owner_uid,j.installation,j.request_id)=(c.owner_uid,c.installation,c.request_id)
  returning j.*;
$$;
revoke all on function public.unibix_ai_reply_claim() from public, anon, authenticated;
grant execute on function public.unibix_ai_reply_claim() to service_role;

create function public.unibix_ai_reply_cleanup()
returns void language sql set search_path = '' as $$
  delete from public.unibix_ai_reply_jobs where expires_at <= now();
  update public.unibix_ai_reply_jobs set state='failed',messages=null,lease=null
    where state='pending' and attempts>=3 and available_at<=now();
$$;
revoke all on function public.unibix_ai_reply_cleanup() from public, anon, authenticated;
grant execute on function public.unibix_ai_reply_cleanup() to service_role;
commit;
