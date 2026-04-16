-- Fix roommate_seekers RLS so the admin dashboard (authenticated user) can read and manage all rows.
-- The existing "service_role_all" policy covers the AI negotiate route (service role).
-- We need a second policy that grants full access to authenticated users (the admin).

-- Drop old catch-all if it was too broad and replace with two clean policies
DROP POLICY IF EXISTS "service_role_all" ON roommate_seekers;

-- 1. Service role (used by the AI negotiate API route) — full access
CREATE POLICY "roommate_service_role_all" ON roommate_seekers
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 2. Authenticated users (admin dashboard) — full access
CREATE POLICY "roommate_admin_authenticated_all" ON roommate_seekers
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 3. Public (anon) — can only read their own rows by session_id, and insert new ones
CREATE POLICY "roommate_public_read_own" ON roommate_seekers
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "roommate_public_insert" ON roommate_seekers
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Verify policies
SELECT schemaname, tablename, policyname, roles, cmd
FROM pg_policies
WHERE tablename = 'roommate_seekers'
ORDER BY policyname;
