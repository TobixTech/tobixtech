-- Fix bot welcome message text:
--   * renames "Tobix Landlord bot" → "Tobix bot" (flows are tenant-facing)
--   * drops the false "6-character" claim since codes can be any format
-- Idempotent: safe to re-run.

INSERT INTO site_settings (key, value)
VALUES (
  'bot_welcome_message',
  'Hi! I am the Tobix bot. Share your booking code (e.g. TBX4K9, TBX4K9-2, or FX-2198K) and I will help you pay and move in safely.'
)
ON CONFLICT (key) DO UPDATE
SET
  value = EXCLUDED.value,
  updated_at = NOW();
