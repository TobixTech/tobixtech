-- Supabase Cron deployment runbook.
-- NOT an auto-applied migration. Do not run until the security-email-v2
-- application is deployed to production and the shared secret is stored in Vault.
-- No plaintext secret belongs in GitHub or SQL migration history.
--
-- In Supabase Dashboard > Integrations > Vault:
--   Create a secret named tobix_cron_secret.
--   Value must exactly match the CRON_SECRET on Vercel Production.
--
-- The existing roommate automatch job remains unchanged.
-- pg_cron triggers our deployed Next.js handlers; Vercel does not schedule them.
-- The CRON_SECRET header is required by each handler.
--
-- Run only AFTER confirming https://tobixfuoye.com.ng/api/cron/notification-dispatch
-- returns 403 to an unauthenticated request.
--
-- Dispatch 5 queued notifications every 5 minutes.
select cron.schedule(
  'tobix-notification-dispatch',
  '*/5 * * * *',
  $job$
  select net.http_get(
    url := 'https://tobixfuoye.com.ng/api/cron/notification-dispatch',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' ||
        (select decrypted_secret from vault.decrypted_secrets
         where name = 'tobix_cron_secret' limit 1)
    ),
    timeout_milliseconds := 20000
  );
  $job$
);

-- Queue optional CBT revision reminders at 06:00 UTC (07:00 WAT).
select cron.schedule(
  'tobix-cbt-revision-reminders',
  '0 6 * * *',
  $job$
  select net.http_get(
    url := 'https://tobixfuoye.com.ng/api/cron/cbt-revision-reminders',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' ||
        (select decrypted_secret from vault.decrypted_secrets
         where name = 'tobix_cron_secret' limit 1)
    ),
    timeout_milliseconds := 20000
  );
  $job$
);

-- Inspect jobs without printing authorization headers or stored commands:
-- select jobname,active,schedule from cron.job order by jobname;
-- select jobid,status,start_time,end_time from cron.job_run_details order by start_time desc limit 15;
--
-- Roll back ONLY these two new jobs; keep roommate automatch:
-- select cron.unschedule('tobix-notification-dispatch');
-- select cron.unschedule('tobix-cbt-revision-reminders');
