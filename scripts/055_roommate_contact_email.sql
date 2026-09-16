ALTER TABLE roommate_seekers ADD COLUMN IF NOT EXISTS email text;
CREATE INDEX IF NOT EXISTS idx_roommate_seekers_email ON roommate_seekers(email);
