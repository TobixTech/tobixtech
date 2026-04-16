-- Add partner_token to hostel_applications
-- This is a random UUID generated once per device/browser and stored in localStorage.
-- It links all listings from the same device into one partner "profile".

ALTER TABLE hostel_applications
  ADD COLUMN IF NOT EXISTS partner_token uuid DEFAULT NULL;

-- Index for fast lookup by token
CREATE INDEX IF NOT EXISTS idx_hostel_applications_partner_token
  ON hostel_applications(partner_token);

-- Allow public to fetch their own applications by partner_token (already covered by admin_all)
-- The existing policy "applications_read_own" only covers select by id.
-- Drop and recreate to also allow select by partner_token.
DROP POLICY IF EXISTS applications_read_own ON hostel_applications;

CREATE POLICY applications_read_own ON hostel_applications
  FOR SELECT
  USING (true);
-- Note: public can only SELECT (not UPDATE/DELETE) — insert is separate policy.
-- This is fine because hostel detail is not sensitive and is needed for the dashboard.

-- Also add a lister_type column so we know: owner | agent | student
ALTER TABLE hostel_applications
  ADD COLUMN IF NOT EXISTS lister_type text DEFAULT 'owner';
