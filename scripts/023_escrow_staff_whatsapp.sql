-- ============================================================
-- Migration 023: Escrow + Staff + WhatsApp Bot Foundation
-- Tobix Tech / FUOYE Student Hub
--
-- Adds the data layer for:
--   (a) Tobix staff who handle post-payment inspections
--   (b) Paystack-backed escrow on each booking slot
--   (c) 72h (configurable) inspection windows
--   (d) WhatsApp message audit log for the landlord bot
--
-- Idempotent: safe to re-run.
-- ============================================================

-- 1. Tobix staff (inspection agents, admins, landlord_agents)
CREATE TABLE IF NOT EXISTS public.staff (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  whatsapp      TEXT NOT NULL,
  email         TEXT,
  role          TEXT NOT NULL DEFAULT 'inspection_agent',
                -- inspection_agent | admin | landlord_agent
  coverage_area TEXT,       -- e.g. "Oye-Ekiti", "Ikole", "All"
  notes         TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE public.staff IS
  'Tobix staff who can be assigned to booking groups for in-person inspections.';

ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_public_read" ON public.staff;
CREATE POLICY "staff_public_read" ON public.staff
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "staff_service_all" ON public.staff;
CREATE POLICY "staff_service_all" ON public.staff
  FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_staff_active ON public.staff(is_active);
CREATE INDEX IF NOT EXISTS idx_staff_role   ON public.staff(role);

-- 2. Booking payments (Paystack escrow records)
CREATE TABLE IF NOT EXISTS public.booking_payments (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_code_id    UUID REFERENCES public.agreement_codes(id) ON DELETE SET NULL,
  group_id             UUID REFERENCES public.booking_groups(id) ON DELETE SET NULL,
  person_code          TEXT NOT NULL,      -- e.g. "TBX4K9-1"
  amount               INTEGER NOT NULL,    -- NGN (not kobo)
  currency             TEXT NOT NULL DEFAULT 'NGN',
  paystack_reference   TEXT UNIQUE,
  paystack_access_code TEXT,
  authorization_url    TEXT,
  channel              TEXT,                -- card | bank_transfer | ussd | etc
  status               TEXT NOT NULL DEFAULT 'pending',
                       -- pending | paid | failed | refunded | released
  payer_email          TEXT,
  payer_name           TEXT,
  payer_whatsapp       TEXT,
  paid_at              TIMESTAMPTZ,
  released_at          TIMESTAMPTZ,
  refunded_at          TIMESTAMPTZ,
  released_by_staff_id UUID REFERENCES public.staff(id),
  refund_reason        TEXT,
  metadata             JSONB DEFAULT '{}'::JSONB,
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  updated_at           TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE public.booking_payments IS
  'Every Paystack charge that flows through Tobix escrow. One row per slot per attempt.';

ALTER TABLE public.booking_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "booking_payments_public_read" ON public.booking_payments;
CREATE POLICY "booking_payments_public_read" ON public.booking_payments
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "booking_payments_service_all" ON public.booking_payments;
CREATE POLICY "booking_payments_service_all" ON public.booking_payments
  FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_booking_payments_group   ON public.booking_payments(group_id);
CREATE INDEX IF NOT EXISTS idx_booking_payments_ac      ON public.booking_payments(agreement_code_id);
CREATE INDEX IF NOT EXISTS idx_booking_payments_code    ON public.booking_payments(person_code);
CREATE INDEX IF NOT EXISTS idx_booking_payments_status  ON public.booking_payments(status);
CREATE INDEX IF NOT EXISTS idx_booking_payments_ref     ON public.booking_payments(paystack_reference);

-- 3. Escrow / inspection fields on booking_groups
ALTER TABLE public.booking_groups
  ADD COLUMN IF NOT EXISTS assigned_staff_id    UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS inspection_status    TEXT DEFAULT 'not_started',
                                                -- not_started | pending | confirmed | rejected | auto_released
  ADD COLUMN IF NOT EXISTS inspection_deadline  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS inspection_hours     INTEGER,  -- per-group override
  ADD COLUMN IF NOT EXISTS funds_released_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_notes          TEXT;

CREATE INDEX IF NOT EXISTS idx_booking_groups_assigned_staff
  ON public.booking_groups(assigned_staff_id);

-- 4. WhatsApp message log (audit trail + dispute evidence + bot context)
CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  direction         TEXT NOT NULL,      -- inbound | outbound
  wa_message_id     TEXT,               -- Meta's message id
  from_number       TEXT,
  to_number         TEXT,
  body              TEXT,
  kind              TEXT DEFAULT 'text',-- text | image | button | interactive | template | payment_link
  related_group_id  UUID REFERENCES public.booking_groups(id) ON DELETE SET NULL,
  related_code      TEXT,
  payload           JSONB DEFAULT '{}'::JSONB,
  error             TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "whatsapp_messages_service_all" ON public.whatsapp_messages;
CREATE POLICY "whatsapp_messages_service_all" ON public.whatsapp_messages
  FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_group  ON public.whatsapp_messages(related_group_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_code   ON public.whatsapp_messages(related_code);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_from   ON public.whatsapp_messages(from_number);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_dir    ON public.whatsapp_messages(direction, created_at DESC);

-- 5. Seed default site settings used by escrow + bot
INSERT INTO public.site_settings (key, value) VALUES
  ('inspection_hours_default', '72'),     -- 72h window by default
  ('inspection_enabled',       'true'),   -- admin can toggle globally
  ('whatsapp_sandbox',         'true'),   -- sandbox until real credentials live
  ('whatsapp_business_number', ''),
  ('escrow_fee_percent',       '5'),
  ('bot_hybrid_ai_enabled',    'true'),   -- AI fallback for non-code messages
  ('bot_welcome_message',
   'Hi! I am the Tobix Landlord bot. Share your accommodation code (e.g. TBX4K9 or TBX4K9-2) and I will help you pay and move in safely.')
ON CONFLICT (key) DO NOTHING;

-- 6. Handy summary view for the admin Escrow tab
DROP VIEW IF EXISTS public.booking_escrow_summary;
CREATE VIEW public.booking_escrow_summary AS
SELECT
  bg.id                                AS group_id,
  bg.group_code,
  bg.accommodation_id,
  bg.accommodation_name,
  bg.total_price,
  bg.max_occupants,
  bg.current_occupants,
  bg.status                            AS group_status,
  bg.inspection_status,
  bg.inspection_deadline,
  bg.inspection_hours,
  bg.funds_released_at,
  bg.assigned_staff_id,
  s.name                               AS assigned_staff_name,
  s.whatsapp                           AS assigned_staff_whatsapp,
  COALESCE(paid.amount_collected, 0)   AS amount_collected,
  COALESCE(paid.paid_count, 0)         AS paid_count,
  COALESCE(released.released_count, 0) AS released_count,
  COALESCE(refunded.refunded_count, 0) AS refunded_count,
  bg.created_at,
  bg.updated_at
FROM public.booking_groups bg
LEFT JOIN public.staff s ON s.id = bg.assigned_staff_id
LEFT JOIN LATERAL (
  SELECT SUM(amount) AS amount_collected, COUNT(*) AS paid_count
  FROM public.booking_payments bp
  WHERE bp.group_id = bg.id AND bp.status IN ('paid', 'released')
) paid ON true
LEFT JOIN LATERAL (
  SELECT COUNT(*) AS released_count
  FROM public.booking_payments bp
  WHERE bp.group_id = bg.id AND bp.status = 'released'
) released ON true
LEFT JOIN LATERAL (
  SELECT COUNT(*) AS refunded_count
  FROM public.booking_payments bp
  WHERE bp.group_id = bg.id AND bp.status = 'refunded'
) refunded ON true;

GRANT SELECT ON public.booking_escrow_summary TO anon, authenticated;

-- 7. Realtime for live admin dashboards
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'booking_payments'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.booking_payments';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'whatsapp_messages'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.whatsapp_messages';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'staff'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.staff';
  END IF;
END $$;

ALTER TABLE public.booking_payments   REPLICA IDENTITY FULL;
ALTER TABLE public.whatsapp_messages  REPLICA IDENTITY FULL;
ALTER TABLE public.staff              REPLICA IDENTITY FULL;
