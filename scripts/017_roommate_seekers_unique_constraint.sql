-- Add the unique constraint required for upsert onConflict to work
-- Without this, upsert({ onConflict: 'session_id,accommodation_id' }) silently inserts nothing

ALTER TABLE roommate_seekers
  ADD CONSTRAINT roommate_seekers_session_accommodation_unique
  UNIQUE (session_id, accommodation_id);
