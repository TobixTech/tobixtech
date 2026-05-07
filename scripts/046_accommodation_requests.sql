-- =====================================================================
-- accommodation_requests
--
-- Public demand-signal table. Students who couldn't find a fitting
-- listing on /accommodation submit what they need, and admin sees the
-- aggregated demand from /admin → "Requests" tab so they know which
-- hostels to onboard next.
--
-- Also doubles as an opt-in roommate-finder feeder: if
-- `open_to_roommates = true`, admin can pair students with overlapping
-- budget/area preferences manually.
-- =====================================================================

CREATE TABLE IF NOT EXISTS accommodation_requests (
  id                  uuid          PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Identity (required)
  full_name           text          NOT NULL,
  whatsapp            text          NOT NULL,

  -- Budget (NGN, per year)
  budget_min          integer       NOT NULL CHECK (budget_min >= 0),
  budget_max          integer       NOT NULL CHECK (budget_max >= budget_min),

  -- Preferences
  room_type           text          NOT NULL,         -- 'self_con' | 'single' | 'shared' | 'en_suite' | 'flat' | 'any'
  area                text          NOT NULL,         -- e.g. 'Oye campus gate', 'Iworoko', 'Ikole', 'Anywhere'
  occupants_pref      smallint      NOT NULL CHECK (occupants_pref BETWEEN 1 AND 4),
                                                      -- 1 = alone, 2 = +1 roommate, 3 = +2, 4 = +3
  gender_pref         text          DEFAULT 'no_preference',
                                                      -- 'male' | 'female' | 'mixed' | 'no_preference'
  move_in_window      text          DEFAULT 'flexible',
                                                      -- 'this_month' | 'next_month' | 'next_semester' | 'flexible'
  open_to_roommates   boolean       NOT NULL DEFAULT false,

  -- Must-haves (free-form labels: 'water', 'power', 'security', 'parking', 'wifi', 'kitchen', etc.)
  must_haves          text[]        NOT NULL DEFAULT '{}',

  -- Free-text dealbreakers / extras
  notes               text          DEFAULT '',

  -- Admin workflow
  status              text          NOT NULL DEFAULT 'open'
                                    CHECK (status IN ('open','contacted','fulfilled','closed')),
  admin_notes         text          DEFAULT '',

  -- Audit
  created_at          timestamptz   NOT NULL DEFAULT now(),
  updated_at          timestamptz   NOT NULL DEFAULT now()
);

-- Useful indexes for the admin dashboard filters
CREATE INDEX IF NOT EXISTS accommodation_requests_status_idx
  ON accommodation_requests (status);
CREATE INDEX IF NOT EXISTS accommodation_requests_created_idx
  ON accommodation_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS accommodation_requests_area_idx
  ON accommodation_requests (area);
CREATE INDEX IF NOT EXISTS accommodation_requests_open_to_roommates_idx
  ON accommodation_requests (open_to_roommates) WHERE open_to_roommates = true;

-- updated_at trigger
CREATE OR REPLACE FUNCTION accommodation_requests_touch_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS accommodation_requests_touch ON accommodation_requests;
CREATE TRIGGER accommodation_requests_touch
  BEFORE UPDATE ON accommodation_requests
  FOR EACH ROW EXECUTE FUNCTION accommodation_requests_touch_updated_at();

-- ────────────────────────────────────────────────────────────────────
-- RLS: anonymous users can INSERT only. Reads/updates are admin-only
-- (service role bypasses RLS, so the admin dashboard reads via the
-- /api/accommodation/request/admin route which uses createServiceClient).
-- ────────────────────────────────────────────────────────────────────
ALTER TABLE accommodation_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accommodation_requests_anon_insert ON accommodation_requests;
CREATE POLICY accommodation_requests_anon_insert
  ON accommodation_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- (No SELECT/UPDATE policy for anon — only the service role can read.)
