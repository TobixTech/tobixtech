-- Migration: Admin Security Codes
-- Adds access code gate and settings PIN for admin security

-- Add admin security codes to site_settings
-- admin_access_code: Required to even see the login page
-- admin_settings_pin: Required to change sensitive admin settings

INSERT INTO site_settings (key, value) VALUES 
  ('admin_access_code', ''),
  ('admin_settings_pin', '')
ON CONFLICT (key) DO NOTHING;

-- Create a table to track failed access attempts (rate limiting)
CREATE TABLE IF NOT EXISTS admin_access_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text NOT NULL,
  attempt_type text NOT NULL, -- 'access_code' or 'settings_pin'
  success boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Index for quick lookups by IP and time
CREATE INDEX IF NOT EXISTS idx_admin_access_attempts_ip_time 
  ON admin_access_attempts(ip_address, created_at DESC);

-- Auto-cleanup old attempts (keep 24 hours)
CREATE OR REPLACE FUNCTION cleanup_old_access_attempts()
RETURNS void AS $$
BEGIN
  DELETE FROM admin_access_attempts WHERE created_at < now() - interval '24 hours';
END;
$$ LANGUAGE plpgsql;

-- RLS for admin_access_attempts - service role only
ALTER TABLE admin_access_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY admin_access_attempts_service ON admin_access_attempts
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);
