-- OPTIONAL production activation, NOT an auto-applied migration.
-- Apply 20261222132930_plus_checkout_expiry.sql and deploy the verified server
-- BEFORE enabling this schedule. The older Worker cannot verify cancelled rows.
-- Existing Vault name tobix_cron_secret must match the Worker CRON_SECRET.
-- Probe the deployed route without auth: it must return 403. With existing
-- authenticated scheduler, confirm a 200 response and private/no-store.
-- No request is sent when the indexed queue has no due aged unpaid checkouts.
-- Transport/processing/partial-payment uncertainties remain pending for review.
select cron.schedule(
  'unibix-plus-checkout-expiry',
  '*/15 * * * *',
  $job$
  select net.http_get(
    url := 'https://tobixfuoye.com.ng/api/cron/unibix-plus-expire',
    headers := jsonb_build_object('Authorization','Bearer ' ||
      (select decrypted_secret from vault.decrypted_secrets where name='tobix_cron_secret' limit 1)),
    timeout_milliseconds := 55000
  ) where exists (
    select 1 from public.plus_ledger l where l.kind in ('standard','founding')
      and l.status='pending' and l.paid_at is null and l.transaction_id is null
      and l.created_at<=clock_timestamp()-interval '12 hours'
      and coalesce(l.expiry_next_check_at,l.created_at)<=clock_timestamp()
  );
  $job$
);

-- Monitor counts without reading payer/payment references:
-- select status,count(*) from public.plus_ledger group by status;
-- select jobname,active,schedule from cron.job where jobname='unibix-plus-checkout-expiry';
-- Rollback: UNSCHEDULE first. Leave the additive schema and late-settlement RPC intact.
-- If a Worker rollback to a pre-expiry build is essential, UNSCHEDULE, wait
-- for in-flight expiry calls to finish, and restore ONLY still-unpaid expired
-- checkout status to pending before rollback, while retaining cancelled_at.
-- This makes late callbacks compatible with the old Worker and never changes paid rows.
-- select cron.unschedule('unibix-plus-checkout-expiry');
-- update public.plus_ledger set status='pending',expiry_lease=null,expiry_next_check_at=null
--   where status='cancelled' and cancelled_at is not null
--     and paid_at is null and transaction_id is null and kind in ('standard','founding');
-- Then roll back Worker. Never drop late-settlement compatibility or ledger history.

-- One bounded initial check after deployment (only if due, does not print authorization):
-- select net.http_get(
--   url := 'https://tobixfuoye.com.ng/api/cron/unibix-plus-expire',
--   headers := jsonb_build_object('Authorization','Bearer ' ||
--     (select decrypted_secret from vault.decrypted_secrets where name='tobix_cron_secret' limit 1)),
--   timeout_milliseconds := 55000
-- ) where exists (
--   select 1 from public.plus_ledger l where l.kind in ('standard','founding')
--     and l.status='pending' and l.paid_at is null and l.transaction_id is null
--     and l.created_at<=clock_timestamp()-interval '12 hours'
--     and coalesce(l.expiry_next_check_at,l.created_at)<=clock_timestamp()
-- );
