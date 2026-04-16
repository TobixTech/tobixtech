-- 018: Roommate match consent system
-- Adds consent tracking to roommate_seekers and a notifications log table

-- 1. Add consent timestamps to roommate_seekers (columns may already exist as booleans — alter to track timestamps)
ALTER TABLE roommate_seekers
  ADD COLUMN IF NOT EXISTS user_consent TEXT DEFAULT 'pending',   -- 'pending' | 'agreed' | 'disagreed'
  ADD COLUMN IF NOT EXISTS partner_consent TEXT DEFAULT 'pending', -- 'pending' | 'agreed' | 'disagreed'
  ADD COLUMN IF NOT EXISTS consent_notified_at TIMESTAMPTZ,       -- when the match notification was injected into chat
  ADD COLUMN IF NOT EXISTS match_proposed_by TEXT;                -- 'system' | 'ai'

-- 2. Create roommate_match_notifications table — tracks every notification injected into a chat
CREATE TABLE IF NOT EXISTS roommate_match_notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seeker_id       UUID NOT NULL REFERENCES roommate_seekers(id) ON DELETE CASCADE,
  partner_id      UUID NOT NULL REFERENCES roommate_seekers(id) ON DELETE CASCADE,
  session_id      TEXT NOT NULL,
  accommodation_id UUID NOT NULL,
  notification_type TEXT NOT NULL DEFAULT 'match_found', -- 'match_found' | 'partner_agreed' | 'both_agreed' | 'split'
  injected_at     TIMESTAMPTZ DEFAULT now(),
  seen_at         TIMESTAMPTZ
);

-- 3. Open RLS for the notifications table (same pattern as roommate_seekers)
ALTER TABLE roommate_match_notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS roommate_match_notifications_open ON roommate_match_notifications;
CREATE POLICY roommate_match_notifications_open ON roommate_match_notifications
  FOR ALL USING (true) WITH CHECK (true);
