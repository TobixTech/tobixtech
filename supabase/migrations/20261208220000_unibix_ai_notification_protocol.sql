begin;
-- A capability contains no chat, account bearer, or long-lived refresh token.
create table public.unibix_ai_notification_caps(
 device_id uuid primary key references public.unibix_fcm_devices(id) on delete cascade,
 session_id uuid references auth.sessions(id) on delete set null,
 scope_tag text check (scope_tag = 'public' or scope_tag ~ '^pilot:[a-f0-9-]{36}$'),
 secret_hash bytea check (octet_length(secret_hash)=32),
 expires_at timestamptz,
 revision integer not null check(revision>0),
 quick boolean not null default false
);
alter table public.unibix_ai_notification_caps enable row level security;
revoke all on public.unibix_ai_notification_caps from public, anon, authenticated, service_role;
alter table public.unibix_ai_reply_jobs add column notification_cap_revision integer,add column quick_child uuid,
 add column quick_child_message text check (char_length(quick_child_message)<=900),
 add column quick_question text check (char_length(quick_question)<=900),add column quick_context_revision integer;

create function public.unibix_ai_notification_provision(p_owner uuid,p_installation text,p_session uuid,p_revision integer,p_hash text,p_quick boolean,p_tag text)
returns uuid language plpgsql security definer set search_path='' as $$
declare device uuid; result uuid;
begin
 select id into device from public.unibix_fcm_devices where owner_uid=p_owner and installation=p_installation for update;
 if not found then return null; end if;
 if p_hash is not null and ((p_tag is distinct from 'public' and p_tag is distinct from ('pilot:'||p_owner::text))
  or p_hash !~ '^[a-f0-9]{64}$' or not exists(
  select 1 from auth.sessions s where s.id=p_session and s.user_id=p_owner and (s.not_after is null or s.not_after>clock_timestamp())
 )) then return null; end if;
 insert into public.unibix_ai_notification_caps as c(device_id,session_id,scope_tag,secret_hash,expires_at,revision,quick)
 values(device,case when p_hash is not null then p_session end,
   case when p_hash is not null then p_tag end,decode(p_hash,'hex'),case when p_hash is not null then clock_timestamp()+interval '4 hours' end,p_revision,p_hash is not null and p_quick)
 on conflict(device_id) do update set session_id=excluded.session_id,scope_tag=excluded.scope_tag,secret_hash=excluded.secret_hash,
   expires_at=excluded.expires_at,revision=excluded.revision,quick=excluded.quick
 where c.revision<excluded.revision
 returning device_id into result;
 return result;
end;
$$;
revoke all on function public.unibix_ai_notification_provision(uuid,text,uuid,integer,text,boolean,text) from public, anon, authenticated, service_role;
grant execute on function public.unibix_ai_notification_provision(uuid,text,uuid,integer,text,boolean,text) to service_role;

-- Keep the old atomic pop and all of its ownership/background checks.
create function public.unibix_ai_notification_claim(p_scope uuid,p_v2_scope uuid,p_tag text)
returns table(request_id uuid,fcm_token text,preview boolean)
language plpgsql security definer set search_path='' as $$
declare target record; cap_revision integer;
begin
 select t.request_id,t.fcm_token into target from public.unibix_ai_reply_claim_push(p_scope) t;
 if not found then return; end if;
 select c.revision into cap_revision
 from public.unibix_fcm_devices d join public.unibix_ai_notification_caps c on c.device_id=d.id
 join auth.sessions s on s.id=c.session_id and s.user_id=d.owner_uid
 where d.fcm_token=target.fcm_token and (p_v2_scope is null or d.owner_uid=p_v2_scope)
    and c.scope_tag=p_tag and (p_tag='public' or p_tag='pilot:'||d.owner_uid::text) and c.secret_hash is not null and c.expires_at>clock_timestamp()
    and (s.not_after is null or s.not_after>clock_timestamp());
 if found then
  update public.unibix_ai_reply_jobs j set notification_cap_revision=cap_revision
  where j.request_id=target.request_id and j.device_id=(select d.id from public.unibix_fcm_devices d where d.fcm_token=target.fcm_token);
 end if;
 return query select target.request_id::uuid,target.fcm_token::text,cap_revision is not null;
end;
$$;
revoke all on function public.unibix_ai_notification_claim(uuid,uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.unibix_ai_notification_claim(uuid,uuid,text) to service_role;

-- Private authority helper. Auth session reassignment/deletion, device unlink and cap revocation fail closed.
create function public.unibix_ai_notification_authority(p_device uuid,p_installation text,p_hash text,p_scope uuid,p_quick boolean,p_tag text)
returns table(owner_uid uuid,revision integer)
language sql security definer set search_path='' as $$
 select d.owner_uid,c.revision from public.unibix_ai_notification_caps c
 join public.unibix_fcm_devices d on d.id=c.device_id
 join auth.sessions s on s.id=c.session_id and s.user_id=d.owner_uid
 join auth.users u on u.id=d.owner_uid
 where c.device_id=p_device and d.installation=p_installation and (p_scope is null or d.owner_uid=p_scope)
  and c.scope_tag=p_tag and (p_tag='public' or p_tag='pilot:'||d.owner_uid::text)
  and p_hash ~ '^[a-f0-9]{64}$' and c.secret_hash=decode(p_hash,'hex') and c.expires_at>clock_timestamp()
  and (not p_quick or c.quick) and (s.not_after is null or s.not_after>clock_timestamp())
  and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
  and (u.banned_until is null or u.banned_until<=clock_timestamp())
  and (select count(*) from public.user_profiles p where p.email=lower(u.email))=1
  and exists(select 1 from public.user_profiles p where p.auth_user_id=u.id and p.email=lower(u.email))
 for share of c,s,d;
$$;
revoke all on function public.unibix_ai_notification_authority(uuid,text,text,uuid,boolean,text) from public, anon, authenticated, service_role;


-- Preserve just the last student turn, and only when a live quick-reply opt-in exists.
create function public.unibix_ai_notification_finish(p_uid uuid,p_installation text,p_request uuid,p_lease uuid,p_answer text,p_quick_ready boolean,p_tag text)
returns boolean language plpgsql security definer set search_path='' as $$
declare question text; cap_version integer; completed boolean;
begin
 if p_quick_ready and p_answer is not null then
  select j.messages->-1->>'content',c.revision into question,cap_version
  from public.unibix_ai_reply_jobs j
  join public.unibix_ai_notification_caps c on c.device_id=j.device_id
  join auth.sessions s on s.id=c.session_id and s.user_id=j.owner_uid
  where j.owner_uid=p_uid and j.installation=p_installation and j.request_id=p_request and j.lease=p_lease
   and j.state='pending' and not j.foreground and j.revision>0
   and c.scope_tag=p_tag and (p_tag='public' or p_tag='pilot:'||j.owner_uid::text)
   and c.quick and c.secret_hash is not null and c.expires_at>clock_timestamp()
   and (s.not_after is null or s.not_after>clock_timestamp())
  for share of c,s;
 end if;
 completed:=public.unibix_ai_reply_finish(p_uid,p_installation,p_request,p_lease,p_answer);
 if completed and p_quick_ready and p_answer is not null and question is not null then
  update public.unibix_ai_reply_jobs set quick_question=question,quick_context_revision=cap_version
  where owner_uid=p_uid and installation=p_installation and request_id=p_request and not acknowledged and not foreground;
 end if;
 return completed;
end;
$$;
revoke all on function public.unibix_ai_notification_finish(uuid,text,uuid,uuid,text,boolean,text) from public, anon, authenticated, service_role;
grant execute on function public.unibix_ai_notification_finish(uuid,text,uuid,uuid,text,boolean,text) to service_role;

create function public.unibix_ai_notification_scrub_job()
returns trigger language plpgsql set search_path='' as $$
begin
 if new.acknowledged or new.state<>'ready' then new.quick_child_message:=null; end if;
 if new.acknowledged or new.state<>'ready' or new.foreground then
  new.quick_question:=null; new.quick_context_revision:=null;
 end if;
 return new;
end;
$$;
revoke all on function public.unibix_ai_notification_scrub_job() from public, anon, authenticated, service_role;
create trigger unibix_ai_notification_scrub_job before update on public.unibix_ai_reply_jobs
 for each row execute function public.unibix_ai_notification_scrub_job();

create function public.unibix_ai_notification_scrub_device()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.revision<>old.revision or new.session_id is distinct from old.session_id then
  update public.unibix_ai_reply_jobs set quick_question=null,quick_context_revision=null
  where device_id=new.device_id and quick_question is not null;
 end if;
 return new;
end;
$$;
revoke all on function public.unibix_ai_notification_scrub_device() from public, anon, authenticated, service_role;
create trigger unibix_ai_notification_scrub_device after update on public.unibix_ai_notification_caps
 for each row execute function public.unibix_ai_notification_scrub_device();

create function public.unibix_ai_notification_preview(p_device uuid,p_installation text,p_hash text,p_scope uuid,p_request uuid,p_tag text)
returns table(reply text,can_quick_reply boolean) language sql security definer set search_path='' as $$
 select j.answer,coalesce(j.quick_context_revision=a.revision and j.quick_question is not null,false)
 from public.unibix_ai_notification_authority(p_device,p_installation,p_hash,p_scope,false,p_tag) a
 join public.unibix_ai_reply_jobs j on j.owner_uid=a.owner_uid and j.device_id=p_device and j.installation=p_installation
 where j.request_id=p_request and j.notification_cap_revision=a.revision
  and j.state='ready' and j.push_claimed and not j.acknowledged and j.revision=j.ready_background_revision
  and not j.foreground and j.expires_at>clock_timestamp() and j.ready_at>clock_timestamp()-interval '10 minutes';
$$;
revoke all on function public.unibix_ai_notification_preview(uuid,text,text,uuid,uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.unibix_ai_notification_preview(uuid,text,text,uuid,uuid,text) to service_role;

create function public.unibix_ai_notification_submit(p_device uuid,p_installation text,p_hash text,p_scope uuid,p_parent uuid,p_child uuid,p_message text,p_tag text)
returns text language plpgsql security definer set search_path='' as $$
declare a record; job public.unibix_ai_reply_jobs%rowtype; result text;
begin
 select * into a from public.unibix_ai_notification_authority(p_device,p_installation,p_hash,p_scope,true,p_tag);
 if not found or p_parent=p_child then return 'missing'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('unibix_reply:'||a.owner_uid::text,0));
 select * into job from public.unibix_ai_reply_jobs j where j.owner_uid=a.owner_uid and j.device_id=p_device
   and j.installation=p_installation and j.request_id=p_parent and j.notification_cap_revision=a.revision
   and j.expires_at>clock_timestamp() for update;
 if not found then return 'missing'; end if;
 if job.quick_child is not null then return case when job.quick_child=p_child then 'existing' else 'used' end; end if;
 if job.state<>'ready' or job.acknowledged or job.foreground or not job.push_claimed
   or job.ready_at is null or job.ready_at<=clock_timestamp()-interval '10 minutes'
   or job.revision is distinct from job.ready_background_revision
   or job.quick_context_revision is distinct from a.revision or job.quick_question is null
   or p_message is null or char_length(p_message)>900 or char_length(btrim(p_message))=0 then return 'missing'; end if;
 result:=public.unibix_ai_reply_enqueue(a.owner_uid,p_installation,p_child,jsonb_build_array(
  jsonb_build_object('role','user','content',job.quick_question),
  jsonb_build_object('role','assistant','content',job.answer),
  jsonb_build_object('role','user','content',p_message)
 ));
 if result='existing' then return 'used'; end if;
 if result<>'pending' then return result; end if;
 update public.unibix_ai_reply_jobs set quick_child=p_child,quick_child_message=p_message,foreground=true
 where owner_uid=a.owner_uid and installation=p_installation and request_id=p_parent;
 -- Native submit itself is an explicit action from the background notification.
 update public.unibix_ai_reply_jobs set foreground=false,revision=1
 where owner_uid=a.owner_uid and installation=p_installation and request_id=p_child;
 return 'pending';
end;
$$;
revoke all on function public.unibix_ai_notification_submit(uuid,text,text,uuid,uuid,uuid,text,text) from public, anon, authenticated, service_role;
grant execute on function public.unibix_ai_notification_submit(uuid,text,text,uuid,uuid,uuid,text,text) to service_role;
commit;
