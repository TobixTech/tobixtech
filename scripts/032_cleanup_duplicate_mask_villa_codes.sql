-- 032_cleanup_duplicate_mask_villa_codes.sql
--
-- The negotiate route briefly allowed two booking_groups to be created for the
-- same (session_id, accommodation_id) when the AI re-issued a second code after
-- the first was still visible in the chat. Tobi Boss (session
-- da2e3620-4cf2-4ad0-9dd1-0cc1f6807d38) ended up with TWO "forming" groups for
-- Mask Villa: F4K239 and TBX4K9. The AI's most recent "Deal confirmed" line was
-- TBX4K9, so we keep TBX4K9 and drop F4K239 + its orphan agreement_code.
--
-- This script is idempotent — it only deletes the stale F4K239 row if it still
-- exists and the corresponding TBX4K9 row also exists (so we never wipe the
-- only remaining booking by accident).

DO $$
DECLARE
  v_keep_group_id uuid;
  v_drop_group_id uuid;
BEGIN
  SELECT id INTO v_keep_group_id FROM booking_groups WHERE group_code = 'TBX4K9' LIMIT 1;
  SELECT id INTO v_drop_group_id FROM booking_groups WHERE group_code = 'F4K239' LIMIT 1;

  IF v_keep_group_id IS NULL THEN
    RAISE NOTICE 'TBX4K9 group not found — aborting cleanup to avoid data loss';
    RETURN;
  END IF;

  IF v_drop_group_id IS NULL THEN
    RAISE NOTICE 'F4K239 already cleaned up — nothing to do';
    RETURN;
  END IF;

  -- If any roommate_seeker row was linked to the stale group, repoint it at the
  -- kept group so we don't leave dangling FKs.
  UPDATE roommate_seekers
     SET group_id = v_keep_group_id
   WHERE group_id = v_drop_group_id;

  -- Delete the duplicate person code first (FK -> booking_groups).
  DELETE FROM agreement_codes
   WHERE group_id = v_drop_group_id
      OR code IN ('F4K239','F4K239-1','F4K239-2');

  -- Finally drop the stale booking group.
  DELETE FROM booking_groups WHERE id = v_drop_group_id;

  RAISE NOTICE 'Cleanup done — kept %, removed %', v_keep_group_id, v_drop_group_id;
END $$;

-- Sanity check: list Mask Villa groups for this session after cleanup.
SELECT bg.group_code, bg.current_occupants, bg.max_occupants, bg.status, bg.total_price,
       ac.code AS person_code, ac.payment_status
FROM booking_groups bg
LEFT JOIN agreement_codes ac ON ac.group_id = bg.id
WHERE bg.accommodation_id = (SELECT id FROM accommodations WHERE name = 'Mask Villa' LIMIT 1)
  AND (ac.session_id = 'da2e3620-4cf2-4ad0-9dd1-0cc1f6807d38' OR ac.session_id IS NULL)
ORDER BY bg.created_at DESC;
