-- 043 — Switch Tobix WhatsApp Agent Bot to the production number.
--
-- Context: the user has provisioned a real Meta WhatsApp Business number
-- (+2347038352887) in the Meta dashboard and updated
-- WHATSAPP_PHONE_NUMBER_ID in Vercel env to match. The old sandbox number
-- (2348077229855) was only for development and should no longer be surfaced
-- anywhere on the site.
--
-- `tobix_bot_whatsapp` is read by:
--   • app/api/accommodation/negotiate/route.ts  (prompt placeholder)
--   • app/booking/[code]/page.tsx               ("Send code to Tobix WhatsApp Agent Bot" CTA)
-- so this one UPDATE flips every public-facing CTA at once, with no code change.
--
-- Idempotent — safe to re-run.

INSERT INTO site_settings (key, value, updated_at)
VALUES ('tobix_bot_whatsapp', '2347038352887', now())
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value,
      updated_at = now();

-- Sanity check so we can see the new value in the script output pane.
SELECT key, value, updated_at
FROM site_settings
WHERE key = 'tobix_bot_whatsapp';
