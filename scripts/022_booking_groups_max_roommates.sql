-- ============================================================
-- Migration 022: Booking Groups + Max Roommates + Per-person Codes
-- Tobix Tech / FUOYE Student Hub
--
-- Goal: every confirmed accommodation deal becomes a "booking group"
-- of 1 to 4 occupants. Each occupant gets a unique person-level code
-- (e.g. TBX4K9-1, TBX4K9-2). Solo bookings keep the legacy 6-char code
-- for backward compatibility.
-- ============================================================

-- 1. Allow admins to set how many roommates an apartment can take (1..4)
ALTER TABLE public.accommodations
  ADD COLUMN IF NOT EXISTS max_roommates INTEGER NOT NULL DEFAULT 1
  CHECK (max_roommates BETWEEN 1 AND 4);

COMMENT ON COLUMN public.accommodations.max_roommates IS
  'Max number of students that can share this listing (1=solo, up to 4).';

-- 2. Booking groups — the unit a WhatsApp landlord bot will manage
CREATE TABLE IF NOT EXISTS public.booking_groups (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_code         TEXT NOT NULL UNIQUE,        -- e.g. "TBX4K9" (6 chars, no suffix)
  accommodation_id   UUID REFERENCES public.accommodations(id) ON DELETE SET NULL,
  accommodation_name TEXT,
  total_price        INTEGER NOT NULL,            -- negotiated total per year
  max_occupants      INTEGER NOT NULL DEFAULT 1
                     CHECK (max_occupants BETWEEN 1 AND 4),
  current_occupants  INTEGER NOT NULL DEFAULT 1,
  status             TEXT NOT NULL DEFAULT 'forming',
                     -- forming | complete | paid | cancelled | expired
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW(),
  expires_at         TIMESTAMPTZ DEFAULT NOW() + INTERVAL '14 days'
);

ALTER TABLE public.booking_groups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "booking_groups_public_read" ON public.booking_groups;
CREATE POLICY "booking_groups_public_read" ON public.booking_groups
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "booking_groups_service_all" ON public.booking_groups;
CREATE POLICY "booking_groups_service_all" ON public.booking_groups
  FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_booking_groups_code
  ON public.booking_groups(group_code);
CREATE INDEX IF NOT EXISTS idx_booking_groups_accommodation
  ON public.booking_groups(accommodation_id);
CREATE INDEX IF NOT EXISTS idx_booking_groups_status
  ON public.booking_groups(status);

-- 3. Each agreement_code now belongs to a booking_group as one slot
ALTER TABLE public.agreement_codes
  ADD COLUMN IF NOT EXISTS group_id       UUID REFERENCES public.booking_groups(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS slot_number    INTEGER DEFAULT 1 CHECK (slot_number BETWEEN 1 AND 4),
  ADD COLUMN IF NOT EXISTS share_amount   INTEGER,
  ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'unpaid',
                                          -- unpaid | paid | refunded
  ADD COLUMN IF NOT EXISTS paid_at        TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS occupant_name  TEXT,
  ADD COLUMN IF NOT EXISTS occupant_whatsapp TEXT;

CREATE INDEX IF NOT EXISTS idx_agreement_codes_group
  ON public.agreement_codes(group_id);

-- A group can have at most one code per slot number
DROP INDEX IF EXISTS uniq_agreement_codes_group_slot;
CREATE UNIQUE INDEX uniq_agreement_codes_group_slot
  ON public.agreement_codes(group_id, slot_number)
  WHERE group_id IS NOT NULL;

-- 4. Roommate seekers can be linked to a booking_group once matched
ALTER TABLE public.roommate_seekers
  ADD COLUMN IF NOT EXISTS group_id    UUID REFERENCES public.booking_groups(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS slot_number INTEGER CHECK (slot_number BETWEEN 1 AND 4);

CREATE INDEX IF NOT EXISTS idx_roommate_seekers_group
  ON public.roommate_seekers(group_id);

-- 5. Convenient summary view (used by admin UI + booking status page)
DROP VIEW IF EXISTS public.booking_group_summary;
CREATE VIEW public.booking_group_summary AS
SELECT
  bg.id,
  bg.group_code,
  bg.accommodation_id,
  bg.accommodation_name,
  bg.total_price,
  bg.max_occupants,
  bg.current_occupants,
  bg.status,
  bg.created_at,
  bg.updated_at,
  bg.expires_at,
  COALESCE(
    (SELECT COUNT(*) FROM public.agreement_codes ac
      WHERE ac.group_id = bg.id AND ac.payment_status = 'paid'), 0
  ) AS paid_count,
  COALESCE(
    (SELECT COUNT(*) FROM public.agreement_codes ac
      WHERE ac.group_id = bg.id), 0
  ) AS total_codes,
  COALESCE(
    (SELECT SUM(ac.share_amount) FROM public.agreement_codes ac
      WHERE ac.group_id = bg.id AND ac.payment_status = 'paid'), 0
  ) AS amount_collected
FROM public.booking_groups bg;

GRANT SELECT ON public.booking_group_summary TO anon, authenticated;

-- 6. Backfill: every existing agreement_code becomes a solo group of 1
DO $$
DECLARE
  ac_row RECORD;
  new_group_id UUID;
BEGIN
  FOR ac_row IN
    SELECT * FROM public.agreement_codes WHERE group_id IS NULL
  LOOP
    INSERT INTO public.booking_groups (
      group_code, accommodation_id, accommodation_name,
      total_price, max_occupants, current_occupants, status
    ) VALUES (
      ac_row.code,
      ac_row.accommodation_id,
      COALESCE(ac_row.accommodation_name, 'Unknown'),
      COALESCE(ac_row.negotiated_price, ac_row.agreed_price, 0),
      1,
      1,
      CASE WHEN ac_row.status = 'used' THEN 'paid' ELSE 'complete' END
    )
    ON CONFLICT (group_code) DO NOTHING
    RETURNING id INTO new_group_id;

    -- If the insert was skipped due to conflict, fetch the existing one
    IF new_group_id IS NULL THEN
      SELECT id INTO new_group_id
      FROM public.booking_groups
      WHERE group_code = ac_row.code
      LIMIT 1;
    END IF;

    UPDATE public.agreement_codes
    SET group_id = new_group_id,
        slot_number = COALESCE(slot_number, 1),
        share_amount = COALESCE(
          share_amount,
          ac_row.negotiated_price,
          ac_row.agreed_price,
          0
        ),
        payment_status = COALESCE(
          payment_status,
          CASE WHEN ac_row.status = 'used' THEN 'paid' ELSE 'unpaid' END
        ),
        occupant_name = COALESCE(occupant_name, ac_row.verified_by_name)
    WHERE id = ac_row.id;
  END LOOP;
END $$;

-- 7. Realtime for live booking status pages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'booking_groups'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.booking_groups';
  END IF;

  -- agreement_codes may already be in the publication; guard the same way
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'agreement_codes'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.agreement_codes';
  END IF;
END $$;

ALTER TABLE public.booking_groups   REPLICA IDENTITY FULL;
ALTER TABLE public.agreement_codes  REPLICA IDENTITY FULL;
