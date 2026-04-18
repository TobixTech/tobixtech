-- 034_expire_stale_session_codes.sql
-- Cleanup: once a session has a newer active unpaid code, all older codes for
-- the SAME session + SAME accommodation should be marked expired so they stop
-- leaking into the "existing code" lookup in /api/accommodation/negotiate.
--
-- Today's root cause: Tobi Boss's session (da2e3620-…) had 5 codes for Mask
-- Villa — 4 stale paid/expired from Apr 14-16, plus today's valid TBX4K9-1
-- shared booking at ₦135,000. The AI's "existing code" lookup ordered ASC and
-- returned MPVBC5 (the oldest), so the LLM never saw TBX4K9-1 in context and
-- generated a brand-new code (QKX3XW) at the wrong total price (₦270,000).
-- This script fixes the data so the DESC query in the new route code is
-- free of historical noise.

-- 1. For every (session_id, accommodation_id) that has >1 agreement_code row,
--    mark everything except the most recent non-expired row as expired.
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY session_id, accommodation_id
      ORDER BY
        CASE WHEN COALESCE(status, 'active') = 'expired' THEN 1 ELSE 0 END,
        CASE WHEN COALESCE(payment_status, 'unpaid') = 'expired' THEN 1 ELSE 0 END,
        created_at DESC
    ) AS rn
  FROM agreement_codes
  WHERE session_id IS NOT NULL
    AND accommodation_id IS NOT NULL
)
UPDATE agreement_codes
SET
  status = 'expired',
  payment_status = CASE
    WHEN payment_status = 'paid' THEN 'paid'  -- preserve truthful payment state
    ELSE 'expired'
  END
WHERE id IN (SELECT id FROM ranked WHERE rn > 1)
  AND COALESCE(status, 'active') <> 'expired';

-- 2. Report the resulting state for Tobi's session so we can verify in logs.
SELECT
  code,
  slot_number,
  share_amount,
  negotiated_price,
  status,
  payment_status,
  created_at
FROM agreement_codes
WHERE session_id = 'da2e3620-4cf2-4ad0-9dd1-0cc1f6807d38'
ORDER BY created_at DESC;
