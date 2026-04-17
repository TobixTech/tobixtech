-- =============================================================================
-- SUPABASE PG_CRON: roommate auto-match every 3 hours
-- =============================================================================
-- Schedules a background job that fires an HTTPS POST to
--   https://tobixtech.name.ng/api/cron/roommate-automatch
-- every 3 hours. The endpoint itself is idempotent and safe to call anytime
-- (it only flags genuinely compatible seekers as matched). No Vercel cron
-- quota is consumed — this runs entirely inside Supabase / Postgres.
--
-- This script is idempotent:
--   - Running it twice will NOT double-schedule.
--   - Old jobs with the same name are removed before re-scheduling.
--
-- Security note:
--   If you later set a CRON_SECRET env var in Vercel, come back and edit
--   the `headers` JSON below to include
--     "Authorization": "Bearer <your secret>"
--   Until then the endpoint is open, which is acceptable because the job
--   only creates roommate matches and cannot delete data.
-- =============================================================================

-- 1) Enable required extensions (no-op if already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- 2) Remove any previous schedule with the same name so we can re-run safely
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'tobix-roommate-automatch') THEN
    PERFORM cron.unschedule('tobix-roommate-automatch');
  END IF;
END$$;

-- 3) Schedule the job — every 3 hours, on the hour (00:00, 03:00, 06:00 ... 21:00 UTC)
SELECT cron.schedule(
  'tobix-roommate-automatch',
  '0 */3 * * *',
  $CRON$
    SELECT net.http_post(
      url := 'https://tobixtech.name.ng/api/cron/roommate-automatch',
      headers := '{"Content-Type": "application/json"}'::jsonb,
      body := '{"source": "supabase_pg_cron"}'::jsonb,
      timeout_milliseconds := 30000
    );
  $CRON$
);

-- 4) Verify: show the scheduled job so you can see it in the SQL output
SELECT jobid, jobname, schedule, active
FROM cron.job
WHERE jobname = 'tobix-roommate-automatch';
