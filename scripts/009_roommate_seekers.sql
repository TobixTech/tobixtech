-- Roommate Seekers: stores students who want to share accommodation
CREATE TABLE IF NOT EXISTS roommate_seekers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  accommodation_id uuid REFERENCES accommodations(id) ON DELETE CASCADE,
  accommodation_name text,

  -- Profile collected by AI
  full_name text NOT NULL,
  faculty text,
  department text,
  level text,                        -- e.g. "100L", "200L"
  whatsapp text NOT NULL,
  language text,                     -- primary language spoken
  tribe text,                        -- e.g. "Igbo", "Yoruba"
  religion text,
  gender text,
  open_to_other_tribes boolean DEFAULT true,
  open_to_other_religions boolean DEFAULT true,
  open_to_other_genders boolean DEFAULT false,
  sleep_schedule text,               -- "Early bird" | "Night owl" | "Flexible" (optional)
  study_preference text,             -- "Quiet" | "Lively" | "Either" (optional)
  budget_negotiated integer,         -- NGN per year — what they negotiated
  notes text,                        -- anything extra the AI captured

  -- Status
  status text NOT NULL DEFAULT 'seeking',   -- seeking | matched | expired
  matched_with uuid REFERENCES roommate_seekers(id),
  match_confirmed_by_user boolean DEFAULT false,
  match_confirmed_by_partner boolean DEFAULT false,
  admin_matched boolean DEFAULT false,

  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  expires_at timestamptz DEFAULT now() + interval '30 days'
);

-- Allow public inserts (AI writes seekers via the negotiate route using service role)
ALTER TABLE roommate_seekers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_role_all" ON roommate_seekers
  FOR ALL USING (true) WITH CHECK (true);

-- Index for fast lookups by accommodation
CREATE INDEX IF NOT EXISTS idx_roommate_seekers_accommodation ON roommate_seekers(accommodation_id);
CREATE INDEX IF NOT EXISTS idx_roommate_seekers_session ON roommate_seekers(session_id);
CREATE INDEX IF NOT EXISTS idx_roommate_seekers_status ON roommate_seekers(status);
