-- ============================================================
-- Migration 005: Fix ads RLS, save agreement codes from chat,
-- and add 7-day TTL index for chat histories
-- ============================================================

-- FIX ADS RLS: Drop the conflicting public read policy and the admin ALL policy,
-- then recreate them properly so authenticated users can SELECT all ads (not just active ones).
DROP POLICY IF EXISTS "ads_public_read" ON public.ads;
DROP POLICY IF EXISTS "ads_admin_all" ON public.ads;

-- Anonymous / public users: only see active ads
CREATE POLICY "ads_public_read" ON public.ads
  FOR SELECT USING (is_active = true AND auth.role() = 'anon');

-- Authenticated users (admin): full access including all SELECT
CREATE POLICY "ads_authenticated_all" ON public.ads
  FOR ALL USING (auth.role() = 'authenticated');

-- FIX agreement_codes: ensure the code column exists with proper fields
-- (table was created in 001, just make sure columns are right)
ALTER TABLE public.agreement_codes
  ADD COLUMN IF NOT EXISTS session_id TEXT;

CREATE INDEX IF NOT EXISTS agreement_codes_session_idx
  ON public.agreement_codes(session_id);

-- Update codes_public_read_own to allow reading by session_id too
DROP POLICY IF EXISTS "codes_public_read_own" ON public.agreement_codes;
CREATE POLICY "codes_public_read_own" ON public.agreement_codes
  FOR SELECT USING (true);

-- Add TTL index to chat_histories for efficient 7-day queries
CREATE INDEX IF NOT EXISTS chat_histories_updated_at_idx
  ON public.chat_histories(updated_at);
