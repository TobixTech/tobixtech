-- Draft only. Requires a protected worker and explicit feature configuration.
begin;
create table public.unibix_ai_reply_jobs (
  owner_uid uuid not null references auth.users(id) on delete cascade,
  installation text not null check (installation ~ '^[a-f0-9]{16}$'),
  request_id uuid not null,
  device_id uuid not null references public.unibix_fcm_devices(id) on delete cascade,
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
declare existing text; bound_device uuid;
begin
  -- Serialize enqueue only per verified account, not past generation or network calls.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('unibix_reply:'||p_uid::text, 0));
  select id into bound_device from public.unibix_fcm_devices d where d.owner_uid=p_uid and d.installation=p_installation;
  if bound_device is null then
    return 'not_registered';
  end if;
  select state into existing from public.unibix_ai_reply_jobs
   where owner_uid=p_uid and installation=p_installation and request_id=p_request;
  if found then return 'existing'; end if;
  if (select count(*) from public.unibix_ai_reply_jobs where owner_uid=p_uid and state='pending' and expires_at > now()) >= 3 then return 'limited'; end if;
  if not coalesce(public.unibix_ai_take(p_uid),false) then return 'limited'; end if;
  insert into public.unibix_ai_reply_jobs(owner_uid,installation,request_id,messages,device_id)
    values(p_uid,p_installation,p_request,p_messages,bound_device);
  return 'pending';
end;
$$;
revoke all on function public.unibix_ai_reply_enqueue(uuid,text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.unibix_ai_reply_enqueue(uuid,text,uuid,jsonb) to service_role;

create function public.unibix_ai_reply_claim(p_owner uuid)
returns setof public.unibix_ai_reply_jobs language sql set search_path = '' as $$
  update public.unibix_ai_reply_jobs as j set attempts=j.attempts+1,lease=gen_random_uuid(),available_at=now()+interval '90 seconds'
  from (select owner_uid,installation,request_id from public.unibix_ai_reply_jobs
    where (p_owner is null or owner_uid=p_owner) and state='pending' and attempts<3 and expires_at>now() and available_at<=now()
    order by available_at limit 1 for update skip locked) as c
  where (j.owner_uid,j.installation,j.request_id)=(c.owner_uid,c.installation,c.request_id)
  returning j.*;
$$;
revoke all on function public.unibix_ai_reply_claim(uuid) from public, anon, authenticated;
grant execute on function public.unibix_ai_reply_claim(uuid) to service_role;

create function public.unibix_ai_reply_cleanup()
returns void language sql set search_path = '' as $$
  delete from public.unibix_ai_reply_jobs where expires_at <= now();
  update public.unibix_ai_reply_jobs set state='failed',messages=null,lease=null
    where state='pending' and attempts>=3 and available_at<=now();
$$;
revoke all on function public.unibix_ai_reply_cleanup() from public, anon, authenticated;
grant execute on function public.unibix_ai_reply_cleanup() to service_role;

-- One-shot dispatch eligibility is recorded atomically with the reply.
alter table public.unibix_ai_reply_jobs
 add column ready_background_revision integer,
 add column ready_at timestamptz;

create function public.unibix_ai_reply_finish(p_uid uuid,p_installation text,p_request uuid,p_lease uuid,p_answer text)
returns boolean language plpgsql set search_path='' as $$
begin
 update public.unibix_ai_reply_jobs
 set state = case when p_answer is null then 'failed' else 'ready' end,
     answer=p_answer, messages=null, lease=null,
     ready_at=case when p_answer is not null then clock_timestamp() end,
     ready_background_revision=case when p_answer is not null and not foreground and revision>0 then revision end
 where owner_uid=p_uid and installation=p_installation and request_id=p_request and lease=p_lease
   and state='pending' and not acknowledged and expires_at>clock_timestamp();
 return found;
end;
$$;
revoke all on function public.unibix_ai_reply_finish(uuid,text,uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.unibix_ai_reply_finish(uuid,text,uuid,uuid,text) to service_role;

-- Call only after FCM authentication, immediately before provider submission.
-- A short window and immutable revision cancel foreground -> background reentry too.
create function public.unibix_ai_reply_claim_push(p_owner uuid)
returns table(request_id uuid,fcm_token text) language sql security definer set search_path='' as $$
 update public.unibix_ai_reply_jobs j set push_claimed=true
 from (
  select x.owner_uid,x.installation,x.request_id,d.fcm_token
  from public.unibix_ai_reply_jobs x
  join public.unibix_fcm_devices d on d.id=x.device_id and d.owner_uid=x.owner_uid and d.installation=x.installation
  join auth.users u on u.id=x.owner_uid
  where (p_owner is null or x.owner_uid=p_owner) and x.state='ready' and not x.foreground and not x.acknowledged and not x.push_claimed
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
revoke all on function public.unibix_ai_reply_claim_push(uuid) from public, anon, authenticated, service_role;
grant execute on function public.unibix_ai_reply_claim_push(uuid) to service_role;

-- Signed pg_cron / pg_net adapter, modeled on scripts/314_unibix_cbt_scheduler.sql.
-- No secret, extension install, registration, or requests occur during this migration.
create table public.unibix_ai_reply_scheduler_runs(nonce uuid primary key,expires_at timestamptz not null,consumed_at timestamptz);
alter table public.unibix_ai_reply_scheduler_runs enable row level security;
revoke all on public.unibix_ai_reply_scheduler_runs from public, anon, authenticated, service_role;
create function public.unibix_ai_reply_scheduler_consume(p_nonce uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 update public.unibix_ai_reply_scheduler_runs set consumed_at=clock_timestamp()
 where nonce=p_nonce and consumed_at is null and expires_at>=clock_timestamp();
 return found;
end;
$$;
revoke all on function public.unibix_ai_reply_scheduler_consume(uuid) from public, anon, authenticated, service_role;
grant execute on function public.unibix_ai_reply_scheduler_consume(uuid) to service_role;

create function public.unibix_ai_reply_scheduler_tick()
returns bigint language plpgsql security invoker set search_path='' as $$
declare
 k text;
 n uuid := gen_random_uuid();
 ts bigint := floor(extract(epoch from clock_timestamp()))::bigint;
 sig text;
begin
 delete from public.unibix_ai_reply_scheduler_runs where expires_at<clock_timestamp()-interval '1 hour';
 if not exists (
   select 1 from public.unibix_ai_reply_jobs where
    (state='pending' and attempts<3 and available_at<=clock_timestamp() and expires_at>clock_timestamp())
     or (state='ready' and ready_at>clock_timestamp()-interval '2 minutes'
       and revision=ready_background_revision and not push_claimed and not acknowledged and not foreground)
 ) then return null; end if;
 select decrypted_secret into strict k from vault.decrypted_secrets where name='unibix_ai_reply_cron_production_v1';
 if k !~ '^[a-f0-9]{64}$' then raise exception 'AI reply scheduler key is not configured'; end if;
 insert into public.unibix_ai_reply_scheduler_runs(nonce,expires_at) values(n,to_timestamp(ts+90));
 sig := encode(extensions.hmac('unibix-ai-reply-v1:'||ts||':'||n,k,'sha256'),'hex');
 return net.http_get(
   url := 'https://tobixfuoye.com.ng/api/internal/unibix-ai-replies',
   headers := jsonb_build_object('X-UniBix-AI-Run',ts||'.'||n||'.'||sig),
   timeout_milliseconds := 55000
 );
end;
$$;
revoke all on function public.unibix_ai_reply_scheduler_tick() from public, anon, authenticated, service_role;

commit;
