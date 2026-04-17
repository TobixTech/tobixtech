-- Flip the Tobix WhatsApp bot out of sandbox mode.
--
-- While whatsapp_sandbox = 'true' (the default when the row is missing),
-- lib/whatsapp.ts logs every outbound send to the whatsapp_messages table
-- with kind='sandbox' and returns a fake success — messages never hit
-- Meta's Graph API. Great for dev, but means real landlords on real
-- phones never receive a reply.
--
-- Now that the Meta app is Live, the webhook is verified, and all 4
-- WHATSAPP_* env vars are set in Vercel, we're ready for real traffic.
-- Setting this to 'false' makes sendText / sendPaymentLink actually
-- call graph.facebook.com.
--
-- Safe to re-run — ON CONFLICT upsert.

INSERT INTO site_settings (key, value, updated_at)
VALUES ('whatsapp_sandbox', 'false', NOW())
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value,
      updated_at = NOW();

-- Quick sanity check
SELECT key, value, updated_at
FROM site_settings
WHERE key = 'whatsapp_sandbox';
