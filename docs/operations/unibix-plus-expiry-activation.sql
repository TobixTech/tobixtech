-- Production-only activation, NOT an auto-applied migration.
-- Deploy both the original expiry migration and the nonce migration first,
-- then the signed-auth Worker. Keep existing job paused until verification.
-- The existing AI scheduler uses Vault name unibix_ai_reply_cron_production_v1
-- paired with the Worker UNIBIX_AI_REPLY_CRON_SECRET; do not rotate or display either.
-- Use a signed, single-purpose nonce. No raw shared key is sent or returned.
-- Verify unauthenticated route => 403. Ensure job is still the expected ID/name.
select jobid,jobname,active,schedule from cron.job where jobname='unibix-plus-checkout-expiry';

-- Only update the existing paused expiry job; never create a duplicate or edit AI jobs:
select cron.alter_job(
  job_id := jobid,
  schedule := '*/15 * * * *',
  active := false,
  command := $job$
with due as materialized (
  select 1 where exists (
    select 1 from public.plus_ledger l where l.kind in ('standard','founding')
      and l.status='pending' and l.paid_at is null and l.transaction_id is null
      and l.created_at<=clock_timestamp()-interval '12 hours'
      and coalesce(l.expiry_next_check_at,l.created_at)<=clock_timestamp()
  )
), proof as materialized (
  select floor(extract(epoch from clock_timestamp()))::bigint::text as stamp,
    gen_random_uuid()::text as nonce,
    trim((select decrypted_secret from vault.decrypted_secrets
          where name='unibix_ai_reply_cron_production_v1' limit 1)) as secret
  from due
)
select net.http_get(
  url := 'https://tobixfuoye.com.ng/api/cron/unibix-plus-expire',
  headers := jsonb_build_object('x-unibix-plus-expiry-run',
    stamp||'.'||nonce||'.'||encode(extensions.hmac(
      'unibix-plus-expiry-v1:GET:/api/cron/unibix-plus-expire:'||stamp||':'||nonce,
      secret,'sha256'),'hex')),
  timeout_milliseconds := 55000
) from proof where secret ~ '^[a-f0-9]{64}$';
  $job$
) from cron.job where jobname='unibix-plus-checkout-expiry' and active=false;

-- Run one bounded initial check after the new Worker is live, only if due.
-- This returns a pg_net request ID, never authorization material:
with due as materialized (
  select 1 where exists (
    select 1 from public.plus_ledger l where l.kind in ('standard','founding')
      and l.status='pending' and l.paid_at is null and l.transaction_id is null
      and l.created_at<=clock_timestamp()-interval '12 hours'
      and coalesce(l.expiry_next_check_at,l.created_at)<=clock_timestamp()
  )
), proof as materialized (
  select floor(extract(epoch from clock_timestamp()))::bigint::text as stamp,
    gen_random_uuid()::text as nonce,
    trim((select decrypted_secret from vault.decrypted_secrets
          where name='unibix_ai_reply_cron_production_v1' limit 1)) as secret
  from due
)
select net.http_get(
  url := 'https://tobixfuoye.com.ng/api/cron/unibix-plus-expire',
  headers := jsonb_build_object('x-unibix-plus-expiry-run',
    stamp||'.'||nonce||'.'||encode(extensions.hmac(
      'unibix-plus-expiry-v1:GET:/api/cron/unibix-plus-expire:'||stamp||':'||nonce,
      secret,'sha256'),'hex')),
  timeout_milliseconds := 55000
) from proof where secret ~ '^[a-f0-9]{64}$';

-- Inspect THAT request's HTTP status and aggregate response, not headers.
-- It must be 200; disabled or provider ambiguity means do not claim cancellation.
-- Then enable ONLY the previously verified existing expiry job:
-- select cron.alter_job(job_id := jobid, active := true)
--   from cron.job where jobname='unibix-plus-checkout-expiry' and active=false;
-- No network requests are made when there are no due aged unpaid checkouts.
-- Monitor aggregate ledger counts and cron status, not payer references.
-- select status,count(*) from public.plus_ledger group by status;
-- Rollback: pause expiry job first, wait for in-flight calls to finish.
-- If rolling back to a pre-expiry Worker, restore only still-unpaid cancelled
-- checkout status to pending, retaining cancelled_at and intact paid records.
-- update public.plus_ledger set status='pending',expiry_lease=null,expiry_next_check_at=null
--   where status='cancelled' and cancelled_at is not null
--     and paid_at is null and transaction_id is null and kind in ('standard','founding');
-- Retain original additive schema and late-settlement RPC compatibility.
