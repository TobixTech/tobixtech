-- ---------------------------------------------------------------------------
-- 042: CLEAN SLATE — wipe all accommodation codes, booking groups, roommate
-- seekers, and chat histories so we can run the new verification/link/
-- Tobix-Agent-Bot flow from scratch.
--
-- This does NOT touch:
--   * accommodations (listings stay)
--   * ai_prompts (we keep the v5 prompt from 041)
--   * site_settings (we keep the tobix_bot_whatsapp value)
--   * ads / hostel partners / tutors
--
-- Order matters: we delete child tables before parent tables so no FK blows up.
-- ---------------------------------------------------------------------------

BEGIN;

-- Roommate-consent audit trail (child of roommate_seekers)
DELETE FROM roommate_match_notifications;

-- Agreement codes (child of booking_groups)
DELETE FROM agreement_codes;

-- Roommate seekers (reference accommodations + sessions)
DELETE FROM roommate_seekers;

-- Booking groups (parent of agreement_codes + roommate_seekers)
DELETE FROM booking_groups;

-- Chat histories — every accommodation chat on the site
DELETE FROM chat_histories;

COMMIT;

-- Sanity counts post-wipe
SELECT 'agreement_codes' AS tbl, count(*) AS n FROM agreement_codes
UNION ALL SELECT 'booking_groups', count(*) FROM booking_groups
UNION ALL SELECT 'roommate_seekers', count(*) FROM roommate_seekers
UNION ALL SELECT 'chat_histories', count(*) FROM chat_histories
UNION ALL SELECT 'roommate_match_notifications', count(*) FROM roommate_match_notifications;
