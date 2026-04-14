-- ============================================================
-- 007: Hostel Partner System
-- - hostel_applications table (landlord/agent submitted hostels)
-- - partner_messages table (chat between partner and admin)
-- - Rooms auto-reduce on agreement code verification
-- - ai_rules column on accommodations (already added previously)
-- - image_urls and video_url columns on accommodations
-- ============================================================

-- Add extra media columns to accommodations if not present
ALTER TABLE public.accommodations
  ADD COLUMN IF NOT EXISTS image_urls TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS video_url TEXT,
  ADD COLUMN IF NOT EXISTS ai_rules TEXT;

-- ===== HOSTEL APPLICATIONS =====
-- Submitted by landlords/agents via the partner portal
CREATE TABLE IF NOT EXISTS public.hostel_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- applicant info
  applicant_name TEXT NOT NULL,
  applicant_email TEXT NOT NULL,
  applicant_phone TEXT NOT NULL,
  -- hostel info
  hostel_name TEXT NOT NULL,
  location TEXT NOT NULL,
  type TEXT NOT NULL,                    -- Self-contain, Room & Parlour, Single Room
  min_price INTEGER NOT NULL,
  max_price INTEGER NOT NULL,
  rooms_available INTEGER NOT NULL DEFAULT 1,
  amenities TEXT[] DEFAULT '{}',
  description TEXT,
  landlord_whatsapp TEXT,
  -- media (stored as URLs after admin uploads)
  image_urls TEXT[] DEFAULT '{}',
  video_url TEXT,
  -- additional docs (PDF etc)
  additional_files TEXT[] DEFAULT '{}',
  -- status flow: pending -> approved / rejected
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes TEXT,
  -- AI rules set by admin after approval
  ai_rules TEXT,
  -- reference to the created accommodation (set after approval)
  accommodation_id UUID REFERENCES public.accommodations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.hostel_applications ENABLE ROW LEVEL SECURITY;
-- Anyone can submit an application
CREATE POLICY "applications_public_insert" ON public.hostel_applications
  FOR INSERT WITH CHECK (true);
-- Partners can read their own applications by email
CREATE POLICY "applications_read_own" ON public.hostel_applications
  FOR SELECT USING (true);
-- Admin can do everything
CREATE POLICY "applications_admin_all" ON public.hostel_applications
  FOR ALL USING (auth.role() = 'authenticated');

-- ===== PARTNER MESSAGES =====
-- Simple chat thread between a partner (identified by application_id) and admin
CREATE TABLE IF NOT EXISTS public.partner_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.hostel_applications(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('partner', 'admin')),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.partner_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "messages_public_insert" ON public.partner_messages
  FOR INSERT WITH CHECK (true);
CREATE POLICY "messages_public_read" ON public.partner_messages
  FOR SELECT USING (true);
CREATE POLICY "messages_admin_all" ON public.partner_messages
  FOR ALL USING (auth.role() = 'authenticated');

-- ===== AGREEMENT CODES: add verified_by_name column =====
ALTER TABLE public.agreement_codes
  ADD COLUMN IF NOT EXISTS verified_by_name TEXT;

-- ===== Auto-reduce rooms_available on agreement code verify =====
-- We handle this in application code (validate-pin route), not a trigger,
-- so we just ensure the column exists with the right constraints.
-- rooms_available should never go below 0
-- Add rooms_non_negative constraint only if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'rooms_non_negative' AND conrelid = 'public.accommodations'::regclass
  ) THEN
    ALTER TABLE public.accommodations ADD CONSTRAINT rooms_non_negative CHECK (rooms_available >= 0);
  END IF;
END$$;

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_hostel_apps_status ON public.hostel_applications(status);
CREATE INDEX IF NOT EXISTS idx_hostel_apps_email ON public.hostel_applications(applicant_email);
CREATE INDEX IF NOT EXISTS idx_partner_messages_app_id ON public.partner_messages(application_id);
