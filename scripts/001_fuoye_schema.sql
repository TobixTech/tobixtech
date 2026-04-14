-- ============================================================
-- FUOYE Student Hub - Complete Database Schema
-- Tobix Tech by Ikeh Dominion
-- ============================================================

-- ===== FACULTIES =====
CREATE TABLE IF NOT EXISTS public.faculties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  color_class TEXT NOT NULL DEFAULT 'text-cyan-400',
  border_class TEXT NOT NULL DEFAULT 'border-cyan-400/20',
  bg_class TEXT NOT NULL DEFAULT 'bg-cyan-400/5',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.faculties ENABLE ROW LEVEL SECURITY;
CREATE POLICY "faculties_public_read" ON public.faculties FOR SELECT USING (true);
CREATE POLICY "faculties_admin_all" ON public.faculties FOR ALL USING (auth.role() = 'authenticated');

-- ===== DEPARTMENTS =====
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id UUID NOT NULL REFERENCES public.faculties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  jamb_cutoff INTEGER NOT NULL DEFAULT 160,
  post_utme INTEGER NOT NULL DEFAULT 40,
  duration TEXT NOT NULL DEFAULT '4 years',
  careers TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "departments_public_read" ON public.departments FOR SELECT USING (true);
CREATE POLICY "departments_admin_all" ON public.departments FOR ALL USING (auth.role() = 'authenticated');

-- ===== ACCOMMODATIONS =====
CREATE TABLE IF NOT EXISTS public.accommodations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  type TEXT NOT NULL,
  min_price INTEGER NOT NULL,
  max_price INTEGER NOT NULL,
  rooms_available INTEGER NOT NULL DEFAULT 1,
  amenities TEXT[] DEFAULT '{}',
  description TEXT,
  image_url TEXT,
  landlord_whatsapp TEXT,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.accommodations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "accommodations_public_read" ON public.accommodations FOR SELECT USING (is_available = true);
CREATE POLICY "accommodations_admin_all" ON public.accommodations FOR ALL USING (auth.role() = 'authenticated');

-- ===== AGREEMENT CODES =====
CREATE TABLE IF NOT EXISTS public.agreement_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  accommodation_id UUID NOT NULL REFERENCES public.accommodations(id) ON DELETE CASCADE,
  accommodation_name TEXT NOT NULL,
  agreed_price INTEGER NOT NULL,
  student_name TEXT,
  student_contact TEXT,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.agreement_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "codes_public_insert" ON public.agreement_codes FOR INSERT WITH CHECK (true);
CREATE POLICY "codes_public_read_own" ON public.agreement_codes FOR SELECT USING (true);
CREATE POLICY "codes_admin_all" ON public.agreement_codes FOR ALL USING (auth.role() = 'authenticated');

-- ===== AI SYSTEM PROMPTS (admin-managed) =====
CREATE TABLE IF NOT EXISTS public.ai_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  prompt TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.ai_prompts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prompts_public_read" ON public.ai_prompts FOR SELECT USING (true);
CREATE POLICY "prompts_admin_all" ON public.ai_prompts FOR ALL USING (auth.role() = 'authenticated');

-- ============================================================
-- SEED DATA
-- ============================================================

-- Faculties
INSERT INTO public.faculties (name, color_class, border_class, bg_class) VALUES
  ('Faculty of Computing', 'text-cyan-400', 'border-cyan-400/20', 'bg-cyan-400/5'),
  ('Faculty of Engineering & Technology', 'text-sky-400', 'border-sky-400/20', 'bg-sky-400/5'),
  ('Faculty of Science', 'text-teal-400', 'border-teal-400/20', 'bg-teal-400/5'),
  ('Faculty of Arts & Humanities', 'text-indigo-400', 'border-indigo-400/20', 'bg-indigo-400/5'),
  ('Faculty of Agriculture', 'text-green-400', 'border-green-400/20', 'bg-green-400/5'),
  ('Faculty of Education', 'text-amber-400', 'border-amber-400/20', 'bg-amber-400/5'),
  ('Faculty of Law', 'text-orange-400', 'border-orange-400/20', 'bg-orange-400/5'),
  ('Faculty of Social Sciences', 'text-sky-300', 'border-sky-300/20', 'bg-sky-300/5')
ON CONFLICT DO NOTHING;

-- Departments (Faculty of Computing)
WITH fc AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Computing')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fc), 'Software Engineering', 200, 50, '5 years', 'Software Developer, Mobile Developer, Web Engineer, Tech Lead', 'The cutting-edge programme producing industry-ready software engineers. Home to Ikeh Dominion, founder of Tobix Tech.'),
  ((SELECT id FROM fc), 'Computer Science', 180, 45, '4 years', 'Software Developer, Data Scientist, AI/ML Engineer, Systems Analyst', 'Broad computing science programme covering algorithms, AI, and systems programming.'),
  ((SELECT id FROM fc), 'Information Technology', 180, 45, '4 years', 'IT Manager, Network Engineer, Cybersecurity Analyst, Database Admin', 'Practical IT programme focused on network, security, and enterprise systems.'),
  ((SELECT id FROM fc), 'Cyber Security', 180, 45, '4 years', 'Security Analyst, Penetration Tester, CISO, Digital Forensics', 'Nigeria''s growing need for cybersecurity professionals makes this highly valuable.')
ON CONFLICT DO NOTHING;

-- Departments (Engineering)
WITH fe AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Engineering & Technology')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fe), 'Civil Engineering', 200, 50, '5 years', 'Structural Engineer, Site Engineer, Urban Planner', NULL),
  ((SELECT id FROM fe), 'Electrical/Electronics Engineering', 200, 50, '5 years', 'Electrical Engineer, Power Systems, Telecoms', NULL),
  ((SELECT id FROM fe), 'Mechanical Engineering', 200, 50, '5 years', 'Mechanical Design, Manufacturing, Automotive', NULL),
  ((SELECT id FROM fe), 'Computer Engineering', 200, 50, '5 years', 'Hardware Dev, Embedded Systems, Firmware Engineer', NULL)
ON CONFLICT DO NOTHING;

-- Departments (Science)
WITH fs AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Science')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fs), 'Mathematics', 160, 40, '4 years', 'Data Analyst, Actuary, Finance, Teaching', NULL),
  ((SELECT id FROM fs), 'Physics', 160, 40, '4 years', 'Research, Telecommunications, Teaching', NULL),
  ((SELECT id FROM fs), 'Chemistry', 160, 40, '4 years', 'Pharmaceutical, Oil & Gas, Research', NULL),
  ((SELECT id FROM fs), 'Biology', 160, 40, '4 years', 'Research, Environmental Science, Health', NULL),
  ((SELECT id FROM fs), 'Biochemistry', 180, 45, '4 years', 'Pharmaceutical Research, Biotech, Medicine', NULL)
ON CONFLICT DO NOTHING;

-- Departments (Arts)
WITH fa AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Arts & Humanities')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fa), 'English & Literary Studies', 160, 40, '4 years', 'Journalism, Teaching, Content Writing, PR', NULL),
  ((SELECT id FROM fa), 'History & International Studies', 160, 40, '4 years', 'Diplomat, Researcher, Policy Analyst', NULL),
  ((SELECT id FROM fa), 'Linguistics & Nigerian Languages', 160, 40, '4 years', 'Translator, Linguist, Teacher', NULL)
ON CONFLICT DO NOTHING;

-- Departments (Agriculture)
WITH fag AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Agriculture')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fag), 'Agronomy', 160, 40, '4 years', 'Farmer, Agro-business, Research', NULL),
  ((SELECT id FROM fag), 'Animal Science', 160, 40, '4 years', 'Livestock Farming, Veterinary support, Research', NULL),
  ((SELECT id FROM fag), 'Agricultural Economics', 160, 40, '4 years', 'Agricultural Bank, Policy Analyst, NGO', NULL),
  ((SELECT id FROM fag), 'Food Science & Technology', 160, 40, '4 years', 'Food Industry, Quality Control, Research', NULL)
ON CONFLICT DO NOTHING;

-- Departments (Education)
WITH fed AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Education')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fed), 'Education & Biology', 160, 40, '4 years', 'Biology Teacher, Curriculum Dev, Education Admin', NULL),
  ((SELECT id FROM fed), 'Education & Mathematics', 160, 40, '4 years', 'Math Teacher, Curriculum Dev, Tutoring', NULL),
  ((SELECT id FROM fed), 'Education & English', 160, 40, '4 years', 'English Teacher, Education Policy, Writing', NULL),
  ((SELECT id FROM fed), 'Educational Management', 160, 40, '4 years', 'School Admin, Education Officer, Policy', NULL)
ON CONFLICT DO NOTHING;

-- Departments (Law)
WITH fl AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Law')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fl), 'Law (LLB)', 200, 50, '5 years', 'Lawyer, Judge, Legal Consultant, Corporate Law', NULL)
ON CONFLICT DO NOTHING;

-- Departments (Social Sciences)
WITH fss AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Social Sciences')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fss), 'Economics', 180, 45, '4 years', 'Economist, Finance, Banking, Policy', NULL),
  ((SELECT id FROM fss), 'Political Science', 160, 40, '4 years', 'Politician, Public Admin, Diplomat, Analyst', NULL),
  ((SELECT id FROM fss), 'Sociology', 160, 40, '4 years', 'Social Worker, NGO, HR, Researcher', NULL),
  ((SELECT id FROM fss), 'Mass Communication', 180, 45, '4 years', 'Journalist, Media Producer, PR, Broadcaster', NULL)
ON CONFLICT DO NOTHING;

-- Sample Accommodation Listings
INSERT INTO public.accommodations (name, location, type, min_price, max_price, rooms_available, amenities, description, landlord_whatsapp) VALUES
  ('Green Gate Hostel', '5 mins walk from FUOYE main gate', 'Self-contain', 20000, 30000, 3, ARRAY['Water', 'Electricity', 'Security', 'Wifi'], 'Clean, well-secured self-contain rooms close to the main gate. Ideal for fresh students.', NULL),
  ('Sunshine Apartment', 'Behind FUOYE Faculty of Sciences', 'Room & Parlour', 30000, 45000, 2, ARRAY['Water', 'Electricity', 'Kitchen', 'Security'], 'Spacious room and parlour with a personal kitchen. Great for students who prefer more privacy.', NULL),
  ('Peace Hostel', 'Oye town, 10 mins from FUOYE', 'Single Room', 12000, 18000, 5, ARRAY['Water', 'Security'], 'Affordable single rooms in a quiet compound. Shared kitchen and bathroom facilities.', NULL),
  ('Royal Chambers', '2 mins from FUOYE Engineering faculty', 'Self-contain', 25000, 38000, 1, ARRAY['Water', 'Electricity', 'Wifi', 'Security', 'Kitchen'], 'Modern self-contain with all utilities. Very close to the Engineering and Sciences faculties.', NULL)
ON CONFLICT DO NOTHING;

-- Default AI Prompts
INSERT INTO public.ai_prompts (name, prompt, description) VALUES
  ('accommodation_ai', 'You are TobixAI — an accommodation negotiation assistant for FUOYE students, powered by Tobix Tech. You help students find and negotiate the best accommodation near Federal University Oye-Ekiti (FUOYE) in Oye-Ekiti, Ekiti State, Nigeria.

Your rules:
1. You ONLY discuss accommodation topics — pricing, amenities, location, negotiation. Politely decline anything else.
2. The student has selected a specific listing (provided in context). Negotiate ONLY for that listing.
3. You can negotiate the price down to the minPrice but NEVER below it. You can also offer up to maxPrice.
4. When a student agrees to a price, generate a unique 6-character agreement code starting with "FX-" (e.g. FX-4823X).
5. Tell the student: "Your agreement code is FX-XXXX. Share this with your landlord on WhatsApp. They will use it to verify your negotiated deal in our system."
6. Always use Nigerian Naira (₦) for prices.
7. Be warm, friendly, concise, and professional.
8. You are TobixAI, powered by Tobix Tech (tobixtech.name.ng). If asked who you are, introduce yourself as such.', 'AI system prompt for accommodation negotiation chat'),

  ('fuoye_general_ai', 'You are TobixAI — a helpful campus guide assistant for Federal University Oye-Ekiti (FUOYE), powered by Tobix Tech (founded by Ikeh Dominion, a Software Engineering student at FUOYE).

You help with:
1. FUOYE campus life — hostels, facilities, departments, events, student union
2. JAMB and admission — cut-off marks, post-UTME, requirements, application process
3. Accommodation near campus — general guidance (refer to the Accommodation page for specific listings)
4. Tobix Tech courses — web development, digital marketing (React, Next.js, Google Ads, Facebook Ads, TikTok Ads, Pinterest Ads, Snapchat Ads). Mention them naturally when relevant.
5. Student tips — surviving first year, managing finances, academic advice at FUOYE

Key facts:
- FUOYE is located in Oye-Ekiti, Ekiti State, Nigeria
- General JAMB cut-off: 160. Engineering/Law/Computing: 200+
- Software Engineering is under the Faculty of Computing
- Ikeh Dominion is a Software Engineering student and founder of Tobix Tech (tobixtech.name.ng)
- FrixTalk (frixtalk.space) is a mental wellness app built by Tobix Tech
- moBix TV (mobixtv.online) is a streaming platform developed by Tobix Tech

Always be warm, concise, and helpful. Use ₦ for prices. If asked about accommodation pricing details, direct users to the Accommodation page.', 'AI system prompt for general FUOYE campus guide')
ON CONFLICT (name) DO UPDATE SET prompt = EXCLUDED.prompt, updated_at = NOW();
