-- Add the plan meter to queued replies without changing the direct AI or payment paths.
-- Apply before the matching Worker code. Additive columns preserve old clients.
begin;
alter table public.unibix_ai_reply_jobs
  add column meter_ticket uuid,
  add column failure_reason text check (failure_reason in ('credits','budget','unavailable'));

-- Idempotent enqueue: duplicates remain readable even after credits reach zero.
-- This is only an early check. The actual entitlement/budget reservation is atomic at claim time.
create function public.unibix_ai_reply_metered_enqueue(p_uid uuid,p_installation text,p_request uuid,p_messages jsonb)
returns text language plpgsql set search_path='' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('unibix_reply:'||p_uid::text,0));
  if not exists(select 1 from public.unibix_fcm_devices where owner_uid=p_uid and installation=p_installation) then return 'not_registered'; end if;
  if exists(select 1 from public.unibix_ai_reply_jobs where owner_uid=p_uid and installation=p_installation and request_id=p_request) then return 'existing'; end if;
  if (public.plus_access(p_uid)->>'ai')::int<=0 then return 'credits'; end if;
  return public.unibix_ai_reply_enqueue(p_uid,p_installation,p_request,p_messages);
end;
$$;

-- The server lease is the meter ticket (never a client-provided request ID).
-- A stale worker cannot reserve or generate again; a new lease refunds a prior
-- abandoned pending credit while retaining its conservative budget reservation.
create function public.unibix_ai_reply_reserve(p_uid uuid,p_installation text,p_request uuid,p_lease uuid,p_model text,p_max numeric)
returns text language plpgsql set search_path='' as $$
declare prior uuid; result text;
begin
  select meter_ticket into prior from public.unibix_ai_reply_jobs
  where owner_uid=p_uid and installation=p_installation and request_id=p_request and lease=p_lease
    and state='pending' and not acknowledged and expires_at>clock_timestamp() and available_at>clock_timestamp()
  for update;
  if not found then return 'stale'; end if;
  if prior=p_lease then return 'duplicate'; end if;
  -- Match plus_reserve's lock ordering before touching shared usage.
  perform pg_catalog.pg_advisory_xact_lock(413327,10);
  if prior is not null then
    update public.plus_usage set state='failed'
      where ticket=prior::text and subject=p_uid::text and kind='ai' and state='pending';
    update public.unibix_ai_reply_jobs set meter_ticket=null
      where owner_uid=p_uid and installation=p_installation and request_id=p_request and lease=p_lease;
  end if;
  result:=public.plus_reserve(p_uid::text,p_lease,p_model,p_max);
  if result='reserved' then
    update public.unibix_ai_reply_jobs set meter_ticket=p_lease
      where owner_uid=p_uid and installation=p_installation and request_id=p_request and lease=p_lease;
  end if;
  return result;
end;
$$;

-- Usage and delivery commit together. Missing/stale/cancelled leases cannot
-- publish answers or turn a charge into a completed credit. A provider failure
-- excludes the credit from the daily allowance; its reserved USD is conservatively
-- retained because the provider may have billed an interrupted request.
create function public.unibix_ai_reply_metered_finish(
  p_uid uuid,p_installation text,p_request uuid,p_lease uuid,p_answer text,
  p_failure text,p_retry boolean,p_input_tokens int,p_output_tokens int,p_cost numeric
) returns boolean language plpgsql set search_path='' as $$
declare job public.unibix_ai_reply_jobs; terminal boolean;
begin
  select * into job from public.unibix_ai_reply_jobs
    where owner_uid=p_uid and installation=p_installation and request_id=p_request for update;
  if not found or job.lease is distinct from p_lease or job.state<>'pending'
      or job.acknowledged or job.expires_at<=clock_timestamp()
      or job.available_at<=clock_timestamp() then
    update public.plus_usage set state='failed'
      where ticket=p_lease::text and subject=p_uid::text and kind='ai' and state='pending';
    return false;
  end if;
  if p_answer is not null then
    if job.meter_ticket is distinct from p_lease then return false; end if;
    update public.plus_usage set state='done',
      input_tokens=coalesce(p_input_tokens,input_tokens),output_tokens=coalesce(p_output_tokens,output_tokens),
      cost_usd=coalesce(p_cost,cost_usd)
      where ticket=p_lease::text and subject=p_uid::text and kind='ai' and state='pending'
        and (p_input_tokens is null or p_input_tokens>=0) and (p_output_tokens is null or p_output_tokens>=0)
        and (p_cost is null or p_cost>=0);
    if not found then return false; end if;
    -- Existing finish checks ownership, acknowledged state, and readiness transition.
    if not public.unibix_ai_reply_finish(p_uid,p_installation,p_request,p_lease,p_answer)
       then raise exception 'reply finish lost lease'; end if;
    update public.unibix_ai_reply_jobs set meter_ticket=null,failure_reason=null
      where owner_uid=p_uid and installation=p_installation and request_id=p_request;
    return true;
  end if;
  update public.plus_usage set state='failed'
    where (ticket=p_lease::text or ticket=job.meter_ticket::text) and subject=p_uid::text and kind='ai' and state='pending';
  terminal:=not coalesce(p_retry,false) or job.attempts>=3;
  update public.unibix_ai_reply_jobs set meter_ticket=null,lease=null,
    state=case when terminal then 'failed' else 'pending' end,
    messages=case when terminal then null else messages end,
    failure_reason=case when terminal then case when p_failure in ('credits','budget') then p_failure else 'unavailable' end else null end
    where owner_uid=p_uid and installation=p_installation and request_id=p_request and lease=p_lease;
  return found;
end;
$$;

-- Cancellation immediately releases an uncompleted metered reservation, but
-- never refunds a reply already completed and billed as done.
create function public.unibix_ai_reply_metered_ack(p_uid uuid,p_installation text,p_request uuid)
returns boolean language plpgsql set search_path='' as $$
declare prior uuid;
begin
  select meter_ticket into prior from public.unibix_ai_reply_jobs
    where owner_uid=p_uid and installation=p_installation and request_id=p_request and expires_at>clock_timestamp() for update;
  if not found then return false; end if;
  if prior is not null then
    update public.plus_usage set state='failed'
      where ticket=prior::text and subject=p_uid::text and kind='ai' and state='pending';
  end if;
  update public.unibix_ai_reply_jobs set acknowledged=true,foreground=true,state='failed',
    messages=null,answer=null,lease=null,meter_ticket=null
    where owner_uid=p_uid and installation=p_installation and request_id=p_request;
  return found;
end;
$$;

-- Clear metered usage for abandoned jobs before the existing expiry cleanup.
-- No secrets, extension install, or scheduler changes are made.
create or replace function public.unibix_ai_reply_cleanup()
returns void language plpgsql set search_path='' as $$
declare job public.unibix_ai_reply_jobs;
begin
  for job in select * from public.unibix_ai_reply_jobs
    where expires_at<=now() or (state='pending' and attempts>=3 and available_at<=now())
    for update skip locked
  loop
    if job.meter_ticket is not null then
      update public.plus_usage set state='failed'
      where ticket=job.meter_ticket::text and subject=job.owner_uid::text and kind='ai' and state='pending';
    end if;
    if job.expires_at<=now() then
      delete from public.unibix_ai_reply_jobs where owner_uid=job.owner_uid and installation=job.installation and request_id=job.request_id;
    else
      update public.unibix_ai_reply_jobs set state='failed',messages=null,lease=null,meter_ticket=null,failure_reason='unavailable'
      where owner_uid=job.owner_uid and installation=job.installation and request_id=job.request_id;
    end if;
  end loop;
end;
$$;
revoke all on function public.unibix_ai_reply_metered_enqueue(uuid,text,uuid,jsonb) from public, anon, authenticated;
revoke all on function public.unibix_ai_reply_reserve(uuid,text,uuid,uuid,text,numeric) from public, anon, authenticated;
revoke all on function public.unibix_ai_reply_metered_finish(uuid,text,uuid,uuid,text,text,boolean,int,int,numeric) from public, anon, authenticated;
revoke all on function public.unibix_ai_reply_metered_ack(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.unibix_ai_reply_metered_enqueue(uuid,text,uuid,jsonb) to service_role;
grant execute on function public.unibix_ai_reply_reserve(uuid,text,uuid,uuid,text,numeric) to service_role;
grant execute on function public.unibix_ai_reply_metered_finish(uuid,text,uuid,uuid,text,text,boolean,int,int,numeric) to service_role;
grant execute on function public.unibix_ai_reply_metered_ack(uuid,text,uuid) to service_role;
commit;

