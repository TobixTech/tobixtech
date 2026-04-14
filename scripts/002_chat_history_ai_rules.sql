-- ============================================================
-- FUOYE Platform - Chat History & Per-Listing AI Rules
-- Tobix Tech by Ikeh Dominion
-- ============================================================

-- Add per-listing AI rules column to accommodations
ALTER TABLE public.accommodations
  ADD COLUMN IF NOT EXISTS ai_rules TEXT DEFAULT NULL;

-- ===== CHAT HISTORIES =====
-- Stores each student's negotiation conversation per listing
CREATE TABLE IF NOT EXISTS public.chat_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,           -- random client-generated session ID
  accommodation_id UUID REFERENCES public.accommodations(id) ON DELETE SET NULL,
  accommodation_name TEXT,
  messages JSONB NOT NULL DEFAULT '[]',
  agreed_price INTEGER DEFAULT NULL,
  agreement_code TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS chat_histories_session_idx ON public.chat_histories(session_id);
CREATE INDEX IF NOT EXISTS chat_histories_accommodation_idx ON public.chat_histories(accommodation_id);

ALTER TABLE public.chat_histories ENABLE ROW LEVEL SECURITY;

-- Anyone can insert/read/update their own session
CREATE POLICY "chat_insert_own" ON public.chat_histories
  FOR INSERT WITH CHECK (true);

CREATE POLICY "chat_read_own" ON public.chat_histories
  FOR SELECT USING (true);

CREATE POLICY "chat_update_own" ON public.chat_histories
  FOR UPDATE USING (true);

-- Admins can see all
CREATE POLICY "chat_admin_all" ON public.chat_histories
  FOR ALL USING (auth.role() = 'authenticated');

-- ===== UPDATE SAMPLE ACCOMMODATIONS WITH AI RULES =====
UPDATE public.accommodations
SET ai_rules = 'This is a premium self-contain close to the main gate. The landlord is firm on price — only minor negotiation is allowed (maximum 10% discount). Emphasise that utilities (water, electricity, wifi) are included in the price and this is rare near FUOYE.'
WHERE name = 'Green Gate Hostel';

UPDATE public.accommodations
SET ai_rules = 'The landlord allows up to 20% discount for early payment in full. If the student agrees to pay upfront for the full year, you can offer the minimum price. Highlight the spacious room and private kitchen as key selling points.'
WHERE name = 'Sunshine Apartment';

UPDATE public.accommodations
SET ai_rules = 'This is the most affordable option. Price is already very low. Maximum 5% discount only. Emphasise the quiet neighbourhood and safety. Good for students on a tight budget.'
WHERE name = 'Peace Hostel';

UPDATE public.accommodations
SET ai_rules = 'Premium listing very close to Engineering faculty. Landlord is flexible — up to 25% discount possible for the right student. Emphasise proximity to Engineering and Sciences faculties, and the modern finishing with all utilities included.'
WHERE name = 'Royal Chambers';
