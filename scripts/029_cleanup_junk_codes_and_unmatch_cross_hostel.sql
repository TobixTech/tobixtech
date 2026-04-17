-- =====================================================================
-- Script 029: Clean up junk agreement codes, void zero-price ones,
-- and unmatch any roommate seekers who were admin-matched across
-- different accommodations.
--
-- What it does:
--   1. Adds unmatch_reason / unmatched_at columns to roommate_seekers
--      so admins can record why a pair was broken up.
--   2. Voids any agreement_codes with share_amount = 0 that are not
--      already paid (marks them expired so the bot stops offering
--      broken payment links for them).
--   3. Deletes the literal "with" junk code that an earlier version
--      of the AI saved because the parser grabbed the word "with"
--      out of a sentence.
--   4. Garbage-collects any booking_groups that no longer have any
--      agreement_codes pointing at them.
--   5. Finds every admin_matched pair where the two seekers are at
--      DIFFERENT accommodations (physically impossible to share a
--      room) and unmatches them, recording a clear reason and
--      injecting a friendly explanation message into each user's
--      AI chat history.
--
-- Idempotent: safe to run multiple times.
-- =====================================================================

-- 1. Tracking columns
ALTER TABLE roommate_seekers
  ADD COLUMN IF NOT EXISTS unmatch_reason  TEXT,
  ADD COLUMN IF NOT EXISTS unmatched_at    TIMESTAMPTZ;

-- 2. Void zero-price unpaid codes (agreement_codes has no updated_at column)
UPDATE agreement_codes
SET payment_status = 'expired',
    status = 'expired'
WHERE share_amount = 0
  AND COALESCE(payment_status, 'unpaid') NOT IN ('paid', 'expired')
  AND code <> 'with'; -- don't touch the junk row, we delete it below

-- 3. Delete the "with" junk row
DELETE FROM agreement_codes WHERE code = 'with';

-- 4. GC orphaned booking_groups
DELETE FROM booking_groups bg
WHERE NOT EXISTS (
  SELECT 1 FROM agreement_codes ac WHERE ac.group_id = bg.id
);

-- 5. Cross-hostel unmatch + chat notification
DO $$
DECLARE
  r RECORD;
  cross_reason TEXT := 'Admin unmatched: you and the previous suggested roommate were registered for different apartments, which means you cannot physically share the same room. We have placed you back in the roommate finder. If a compatible student joins your apartment, we will reach out again.';
  partner_name TEXT;
  msg_text TEXT;
  notif JSONB;
BEGIN
  FOR r IN
    SELECT a.id  AS a_id,
           a.full_name AS a_name,
           a.session_id AS a_session,
           a.accommodation_id AS a_accom,
           a.accommodation_name AS a_accom_name,
           b.id  AS b_id,
           b.full_name AS b_name,
           b.session_id AS b_session,
           b.accommodation_id AS b_accom,
           b.accommodation_name AS b_accom_name
      FROM roommate_seekers a
      JOIN roommate_seekers b
        ON b.id = a.matched_with
       AND b.matched_with = a.id
     WHERE a.status = 'matched'
       AND a.admin_matched = true
       AND a.accommodation_id IS DISTINCT FROM b.accommodation_id
       AND a.id < b.id -- handle each pair once
  LOOP
    -- Reset both sides
    UPDATE roommate_seekers
       SET status = 'seeking',
           matched_with = NULL,
           admin_matched = false,
           user_consent = NULL,
           partner_consent = NULL,
           match_confirmed_by_user = false,
           match_confirmed_by_partner = false,
           match_proposed_by = NULL,
           consent_notified_at = NULL,
           unmatch_reason = cross_reason,
           unmatched_at = now(),
           updated_at = now()
     WHERE id IN (r.a_id, r.b_id);

    -- Inject a plain-text assistant message into seeker A's chat for their accommodation
    partner_name := COALESCE(r.b_name, 'your previous suggested roommate');
    msg_text := format(
      'Hi %s! %s We originally matched you with %s, but they are registered for %s, not %s.',
      split_part(r.a_name, ' ', 1),
      cross_reason,
      partner_name,
      COALESCE(r.b_accom_name, 'a different apartment'),
      COALESCE(r.a_accom_name, 'your apartment')
    );
    notif := jsonb_build_array(jsonb_build_object(
      'role', 'assistant',
      'id', gen_random_uuid()::text,
      'parts', jsonb_build_array(jsonb_build_object(
        'type', 'text',
        'text', msg_text
      ))
    ));
    UPDATE chat_histories
       SET messages = COALESCE(messages, '[]'::jsonb) || notif,
           updated_at = now()
     WHERE session_id = r.a_session
       AND accommodation_id = r.a_accom;

    -- Inject into seeker B's chat for their accommodation
    partner_name := COALESCE(r.a_name, 'your previous suggested roommate');
    msg_text := format(
      'Hi %s! %s We originally matched you with %s, but they are registered for %s, not %s.',
      split_part(r.b_name, ' ', 1),
      cross_reason,
      partner_name,
      COALESCE(r.a_accom_name, 'a different apartment'),
      COALESCE(r.b_accom_name, 'your apartment')
    );
    notif := jsonb_build_array(jsonb_build_object(
      'role', 'assistant',
      'id', gen_random_uuid()::text,
      'parts', jsonb_build_array(jsonb_build_object(
        'type', 'text',
        'text', msg_text
      ))
    ));
    UPDATE chat_histories
       SET messages = COALESCE(messages, '[]'::jsonb) || notif,
           updated_at = now()
     WHERE session_id = r.b_session
       AND accommodation_id = r.b_accom;
  END LOOP;
END $$;
