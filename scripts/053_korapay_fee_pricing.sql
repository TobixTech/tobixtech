-- Korapay fee configuration and immutable booking pricing snapshots
ALTER TABLE public.accommodations
  ADD COLUMN IF NOT EXISTS lister_commission_amount integer;

ALTER TABLE public.booking_payments
  ADD COLUMN IF NOT EXISTS provider text DEFAULT 'paystack',
  ADD COLUMN IF NOT EXISTS rent_amount integer,
  ADD COLUMN IF NOT EXISTS vat_amount integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS platform_fee integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS processing_fee integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lister_commission integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lister_payout integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS pricing_snapshot jsonb;

CREATE TABLE IF NOT EXISTS public.payment_fee_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform_fee_amount integer NOT NULL CHECK (platform_fee_amount >= 0),
  vat_rate_basis_points integer NOT NULL DEFAULT 0 CHECK (vat_rate_basis_points >= 0 AND vat_rate_basis_points <= 10000),
  processing_fee_amount integer NOT NULL DEFAULT 0 CHECK (processing_fee_amount >= 0),
  currency text NOT NULL DEFAULT 'NGN',
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text
);

CREATE UNIQUE INDEX IF NOT EXISTS payment_fee_settings_active_idx
  ON public.payment_fee_settings (is_active) WHERE is_active = true;

ALTER TABLE public.payment_fee_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS payment_fee_settings_service_all ON public.payment_fee_settings;
CREATE POLICY payment_fee_settings_service_all ON public.payment_fee_settings FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  event_id text NOT NULL,
  reference text,
  payload jsonb NOT NULL,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(provider, event_id)
);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS payment_webhook_events_service_all ON public.payment_webhook_events;
CREATE POLICY payment_webhook_events_service_all ON public.payment_webhook_events FOR ALL USING (true) WITH CHECK (true);

INSERT INTO public.payment_fee_settings (platform_fee_amount, vat_rate_basis_points, processing_fee_amount, currency, is_active)
SELECT 0, 0, 0, 'NGN', true
WHERE NOT EXISTS (SELECT 1 FROM public.payment_fee_settings WHERE is_active = true);

NOTIFY pgrst, 'reload schema';
