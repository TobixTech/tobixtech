-- Site-wide settings table
-- Stores key-value pairs for global config like academic year
CREATE TABLE IF NOT EXISTS site_settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed the current academic year
INSERT INTO site_settings (key, value)
VALUES ('academic_year', '2026/2027')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();

-- RLS: only authenticated admins can update; anyone can read
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read site_settings"
  ON site_settings FOR SELECT
  USING (true);

CREATE POLICY "Authenticated update site_settings"
  ON site_settings FOR UPDATE
  USING (auth.role() = 'authenticated');
