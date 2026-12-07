-- Storage for short-lived one-shot requests from the production CBT scheduler.
-- This migration creates no schedule and sends no requests or notifications.
begin;
create table if not exists public.unibix_cbt_scheduler_runs (
 nonce uuid primary key,
 action text not null check (action in ('probe','dispatch')),
 expires_at timestamptz not null,
 consumed_at timestamptz
);
alter table public.unibix_cbt_scheduler_runs enable row level security;
revoke all on table public.unibix_cbt_scheduler_runs from public, anon, authenticated, service_role;
create or replace function public.unibix_cbt_scheduler_consume(p_nonce uuid,p_action text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
begin
 update public.unibix_cbt_scheduler_runs set consumed_at=clock_timestamp()
 where nonce=p_nonce and action=p_action and consumed_at is null and expires_at>=clock_timestamp();
 return found;
end;
$$;
revoke all on function public.unibix_cbt_scheduler_consume(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.unibix_cbt_scheduler_consume(uuid,text) to service_role;
create or replace function public.unibix_cbt_scheduler_tick(p_action text default 'dispatch')
returns bigint language plpgsql security invoker set search_path=pg_catalog as $$
declare
  k text;
  n uuid := gen_random_uuid();
  ts bigint := floor(extract(epoch from clock_timestamp()))::bigint;
  sig text;
begin
  if p_action is null or p_action not in ('probe','dispatch') then raise exception 'Invalid CBT tick'; end if;
  select decrypted_secret into strict k from vault.decrypted_secrets where name='unibix_cbt_cron_production_v1';
  if k !~ '^[a-f0-9]{64}$' then raise exception 'CBT scheduler key is not configured'; end if;
  delete from public.unibix_cbt_scheduler_runs where expires_at < clock_timestamp()-interval '1 hour';
  insert into public.unibix_cbt_scheduler_runs(nonce,action,expires_at) values (n,p_action,to_timestamp(ts+90));
  sig := encode(extensions.hmac('unibix-cbt-v1:'||ts||':'||n||':'||p_action,k,'sha256'),'hex');
  return net.http_get(
    url := 'https://tobixfuoye.com.ng/api/cron/unibix-cbt-push',
    headers := jsonb_build_object('X-UniBix-Cbt-Run',ts||'.'||n||'.'||p_action||'.'||sig),
    timeout_milliseconds := 55000
  );
end;
$$;
revoke all on function public.unibix_cbt_scheduler_tick(text) from public, anon, authenticated, service_role;
commit;
