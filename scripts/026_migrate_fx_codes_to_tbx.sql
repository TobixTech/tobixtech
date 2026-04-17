-- ============================================================
-- Migration 026: Migrate legacy FX- codes to TBX-format codes
-- Tobix Tech / FUOYE Student Hub
--
-- Rationale: older agreement codes followed the "FX-XXXX" format.
-- The system has since standardised on 6-char uppercase alphanumeric
-- codes (e.g. TBX4K9) with optional "-N" slot suffixes for share
-- bookings. This migration rewrites every FX-prefixed code to a new
-- random 6-char code, preserves the original in `legacy_code`, and
-- cascades the rename to related tables so nothing breaks.
--
-- Safe to run multiple times. Idempotent for rows that have already
-- been migrated (legacy_code IS NOT NULL).
-- ============================================================

-- 1. Add legacy_code columns for audit trail
ALTER TABLE public.agreement_codes
  ADD COLUMN IF NOT EXISTS legacy_code TEXT;

ALTER TABLE public.booking_groups
  ADD COLUMN IF NOT EXISTS legacy_code TEXT;

CREATE INDEX IF NOT EXISTS idx_agreement_codes_legacy
  ON public.agreement_codes(legacy_code)
  WHERE legacy_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_booking_groups_legacy
  ON public.booking_groups(legacy_code)
  WHERE legacy_code IS NOT NULL;

-- 2. Helper: generate a unique 6-char code using safe alphabet
CREATE OR REPLACE FUNCTION public.generate_tbx_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  alphabet TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- no confusables
  new_code TEXT;
  attempts INT := 0;
BEGIN
  LOOP
    new_code := '';
    FOR i IN 1..6 LOOP
      new_code := new_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    END LOOP;

    -- Must not collide with any existing group or agreement code
    PERFORM 1 FROM public.booking_groups WHERE group_code = new_code;
    IF NOT FOUND THEN
      PERFORM 1 FROM public.agreement_codes WHERE code = new_code OR code LIKE new_code || '-%';
      IF NOT FOUND THEN
        RETURN new_code;
      END IF;
    END IF;

    attempts := attempts + 1;
    IF attempts > 200 THEN
      RAISE EXCEPTION 'Could not generate unique TBX code after 200 attempts';
    END IF;
  END LOOP;
END;
$$;

-- 3. Migrate booking_groups first so FK relationships stay consistent
DO $$
DECLARE
  bg RECORD;
  new_group_code TEXT;
BEGIN
  FOR bg IN
    SELECT id, group_code
    FROM public.booking_groups
    WHERE group_code LIKE 'FX-%'
      AND legacy_code IS NULL -- only untreated rows
  LOOP
    new_group_code := public.generate_tbx_code();

    UPDATE public.booking_groups
    SET legacy_code = bg.group_code,
        group_code  = new_group_code,
        updated_at  = NOW()
    WHERE id = bg.id;

    -- Cascade: rename every agreement_code that belongs to this group.
    -- Solo bookings: code == old group_code  →  new_group_code
    -- Shared bookings: code == old_group_code || '-N'  →  new_group_code || '-N'
    UPDATE public.agreement_codes
    SET legacy_code = code,
        code = CASE
                 WHEN code = bg.group_code THEN new_group_code
                 WHEN code LIKE bg.group_code || '-%'
                   THEN new_group_code || substring(code FROM length(bg.group_code) + 1)
                 ELSE code
               END
    WHERE group_id = bg.id
      AND (code = bg.group_code OR code LIKE bg.group_code || '-%')
      AND legacy_code IS NULL;

    -- Cascade: update chat_histories.agreement_code text references
    UPDATE public.chat_histories
    SET agreement_code = new_group_code,
        updated_at     = NOW()
    WHERE agreement_code = bg.group_code;
  END LOOP;
END $$;

-- 4. Handle orphan agreement_codes that still start with FX- and have
--    no booking_group link (rare — from the earliest test bookings).
DO $$
DECLARE
  ac RECORD;
  new_code TEXT;
BEGIN
  FOR ac IN
    SELECT id, code
    FROM public.agreement_codes
    WHERE code LIKE 'FX-%'
      AND legacy_code IS NULL
  LOOP
    new_code := public.generate_tbx_code();
    UPDATE public.agreement_codes
    SET legacy_code = ac.code,
        code = new_code
    WHERE id = ac.id;

    UPDATE public.chat_histories
    SET agreement_code = new_code,
        updated_at = NOW()
    WHERE agreement_code = ac.code;
  END LOOP;
END $$;

-- 5. Audit: how many rows were migrated
DO $$
DECLARE
  bg_count INT;
  ac_count INT;
BEGIN
  SELECT COUNT(*) INTO bg_count FROM public.booking_groups WHERE legacy_code IS NOT NULL;
  SELECT COUNT(*) INTO ac_count FROM public.agreement_codes WHERE legacy_code IS NOT NULL;
  RAISE NOTICE 'Migration 026 complete: % booking_groups, % agreement_codes migrated from FX- to TBX format.', bg_count, ac_count;
END $$;
