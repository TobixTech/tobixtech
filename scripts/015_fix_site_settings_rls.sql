-- Fix site_settings RLS: allow unauthenticated/anon INSERT so upsert works from server routes
-- Also seed the listings_open default row so it always exists

-- Allow INSERT for authenticated users (needed for upsert to work)
DROP POLICY IF EXISTS "Authenticated insert site_settings" ON site_settings;
CREATE POLICY "Authenticated insert site_settings"
  ON site_settings FOR INSERT
  WITH CHECK (true);

-- Also allow UPDATE without auth restriction (admin PIN is handled at app level, not Supabase auth)
DROP POLICY IF EXISTS "Authenticated update site_settings" ON site_settings;
CREATE POLICY "Anyone update site_settings"
  ON site_settings FOR UPDATE
  USING (true);

-- Seed the listings_open default so the row always exists
INSERT INTO site_settings (key, value)
VALUES ('listings_open', 'true')
ON CONFLICT (key) DO NOTHING;
