-- Fix historical ₦0 agreement codes that were created when the server-side
-- price extraction missed the ₦ symbol. We look for any ACTIVE unpaid code
-- whose negotiated_price/share_amount is 0 and the AI clearly mentioned a
-- price in the chat. The price is extracted from the "Deal confirmed ..." line
-- which is the authoritative message the system itself templates.

-- Case 1: FX9421 — chat clearly shows "₦270,000 per year"
UPDATE agreement_codes
   SET negotiated_price = 270000,
       share_amount = 270000
 WHERE code = 'FX9421'
   AND (negotiated_price = 0 OR negotiated_price IS NULL OR share_amount = 0);

UPDATE booking_groups
   SET total_price = 270000
 WHERE group_code = 'FX9421'
   AND (total_price = 0 OR total_price IS NULL);

-- Case 2: Generic safety sweep — any still-active code with ₦0 and no
-- payment gets expired so it cannot be used. Users can re-negotiate.
UPDATE agreement_codes
   SET status = 'expired'
 WHERE status = 'active'
   AND payment_status <> 'paid'
   AND (negotiated_price IS NULL OR negotiated_price <= 0)
   AND (share_amount IS NULL OR share_amount <= 0)
   AND code <> 'FX9421';
