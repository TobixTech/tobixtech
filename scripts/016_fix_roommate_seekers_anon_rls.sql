-- Fix roommate_seekers so the anon role can INSERT and UPDATE (needed for upsert from negotiate route)
-- and so the admin dashboard (also anon key, PIN-gated at app level) can read all rows.

-- Drop all existing policies and start fresh with clean ones
DROP POLICY IF EXISTS "roommate_service_role_all" ON roommate_seekers;
DROP POLICY IF EXISTS "roommate_admin_authenticated_all" ON roommate_seekers;
DROP POLICY IF EXISTS "roommate_public_read_own" ON roommate_seekers;
DROP POLICY IF EXISTS "roommate_public_insert" ON roommate_seekers;
DROP POLICY IF EXISTS "service_role_all" ON roommate_seekers;

-- Single open policy: all operations allowed for everyone
-- Security is handled at the application level (admin PIN, session_id ownership)
CREATE POLICY "roommate_seekers_open" ON roommate_seekers
  FOR ALL
  USING (true)
  WITH CHECK (true);
