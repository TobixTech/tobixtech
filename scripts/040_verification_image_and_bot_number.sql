-- 040 — verification-image flow + Tobix Agent Bot number + receipt polish
--
-- Adds the columns we need to:
--   1. let a student attach a verification selfie to the chat when TobixAI asks
--      for their name, and carry that image all the way into the booking-status
--      page so nobody else can hijack their code;
--   2. make the "Tobix WhatsApp Agent Bot" contact number admin-configurable
--      instead of hard-coding it in five places.
-- Idempotent — safe to re-run.

-- 1. agreement_codes gets a verification_image_url column (one image per slot).
--    Populated when the negotiate route creates the code, copied from
--    chat_histories.pending_verification_image_url.
ALTER TABLE agreement_codes
  ADD COLUMN IF NOT EXISTS verification_image_url TEXT;

-- 2. chat_histories carries the pending image BEFORE the code exists. As soon
--    as the student uploads their selfie we stash it here keyed by
--    (session_id, accommodation_id); when the AI finally issues a valid code
--    we copy it over to agreement_codes.verification_image_url and clear it.
ALTER TABLE chat_histories
  ADD COLUMN IF NOT EXISTS pending_verification_image_url TEXT;

-- 3. booking_groups mirrors slot images as a convenience (null until at least
--    one occupant has verified). Booking status page reads from agreement_codes
--    directly, so this column is optional — reserved for future reporting.
ALTER TABLE booking_groups
  ADD COLUMN IF NOT EXISTS primary_verification_image_url TEXT;

-- 4. site_settings key/value table — used by the Tobix WhatsApp bot lib
--    already, we reuse it for the agent bot number. The lib falls back to this
--    key when rendering "message the Tobix Agent Bot" buttons on the booking
--    status page, so a single edit in the admin UI updates every CTA.
CREATE TABLE IF NOT EXISTS site_settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed the default (Ikeh's public Tobix contact line) — only inserts if the
-- admin hasn't already set something. UPSERT on primary key.
INSERT INTO site_settings (key, value)
VALUES ('tobix_bot_whatsapp', '2348077229855')
ON CONFLICT (key) DO NOTHING;
