-- Migration 006: Add missing columns to agreement_codes for chat-based saving
ALTER TABLE public.agreement_codes
  ADD COLUMN IF NOT EXISTS negotiated_price INTEGER,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';

-- agreed_price already exists but may be NOT NULL — make it nullable so we can
-- use negotiated_price instead (keep backward compat)
ALTER TABLE public.agreement_codes
  ALTER COLUMN agreed_price DROP NOT NULL;

-- Also ensure accommodation_name exists (it does per schema, but just in case)
ALTER TABLE public.agreement_codes
  ADD COLUMN IF NOT EXISTS accommodation_name TEXT;

-- Make accommodation_id nullable so session-only codes can be saved even if FK lookup fails
ALTER TABLE public.agreement_codes
  ALTER COLUMN accommodation_id DROP NOT NULL;
