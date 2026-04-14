-- ============================================================
-- Tobix Tech Platform — Ads, Course Modules & Quizzes
-- Migration: 004
-- ============================================================

-- ===== ADS TABLE =====
CREATE TABLE IF NOT EXISTS public.ads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  cta_text TEXT NOT NULL DEFAULT 'Learn More',
  cta_link TEXT NOT NULL DEFAULT 'https://tobixtech.name.ng/courses',
  image_url TEXT,
  badge_text TEXT,
  variant TEXT NOT NULL DEFAULT 'card' CHECK (variant IN ('card', 'banner', 'floating')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  priority INTEGER NOT NULL DEFAULT 0,
  page_target TEXT DEFAULT 'all',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ads_public_read" ON public.ads FOR SELECT USING (is_active = true);
CREATE POLICY "ads_admin_all" ON public.ads FOR ALL USING (auth.role() = 'authenticated');

-- ===== COURSE MODULES TABLE =====
-- Each row is one module/lesson belonging to a course
CREATE TABLE IF NOT EXISTS public.course_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  content TEXT,
  video_url TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  duration_minutes INTEGER DEFAULT 0,
  is_free_preview BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "modules_public_read" ON public.course_modules FOR SELECT USING (true);
CREATE POLICY "modules_admin_all" ON public.course_modules FOR ALL USING (auth.role() = 'authenticated');

-- ===== QUIZZES TABLE =====
-- Each quiz belongs to a course (can optionally be tied to a module)
CREATE TABLE IF NOT EXISTS public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  module_id UUID REFERENCES public.course_modules(id) ON DELETE SET NULL,
  question TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]',  -- array of {label, value}
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "quizzes_public_read" ON public.quizzes FOR SELECT USING (true);
CREATE POLICY "quizzes_admin_all" ON public.quizzes FOR ALL USING (auth.role() = 'authenticated');

-- ===== ENSURE courses.modules COLUMN EXISTS (for legacy support) =====
-- courses table already has modules JSONB from previous migration
-- We keep it but primarily use course_modules table going forward

-- ===== SEED: Default Ads =====
INSERT INTO public.ads (title, subtitle, cta_text, cta_link, image_url, badge_text, variant, is_active, priority, page_target) VALUES
  (
    'Learn Web Development at Tobix Tech',
    'React, Next.js, and full-stack courses built for Nigerian students. Join 500+ students already learning.',
    'Enroll Now',
    'https://tobixtech.name.ng/courses',
    'https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg',
    'New Course',
    'floating',
    true,
    10,
    'home'
  ),
  (
    'Master Digital Marketing',
    'Google Ads, Facebook Ads, TikTok Ads — practical courses with real results. By Ikeh Dominion.',
    'Start Learning',
    'https://tobixtech.name.ng/courses',
    'https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg',
    'Best Seller',
    'card',
    true,
    9,
    'admission'
  ),
  (
    'FUOYE Students: Build Real Projects',
    'From Software Engineering student to founder — Tobix Tech courses teach you to build real apps.',
    'Explore Courses',
    'https://tobixtech.name.ng/courses',
    'https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg',
    'For FUOYE Students',
    'banner',
    true,
    8,
    'courses'
  )
ON CONFLICT DO NOTHING;

-- ===== SEED: Meta Facebook Ads Mastery modules =====
WITH c AS (SELECT id FROM public.courses WHERE slug = 'meta-facebook-ads' LIMIT 1)
INSERT INTO public.course_modules (course_id, title, description, order_index, duration_minutes, is_free_preview)
SELECT
  (SELECT id FROM c),
  m.title,
  m.description,
  m.order_index,
  m.duration_minutes,
  m.is_free_preview
FROM (VALUES
  ('Introduction to Meta Ads Manager', 'Set up your Business Manager and Ads Manager account from scratch.', 1, 20, true),
  ('Campaign Structure & Objectives', 'Understand campaign, ad set, and ad levels. Choose the right objective.', 2, 25, true),
  ('Audience Targeting Mastery', 'Custom audiences, lookalike audiences, interest-based targeting.', 3, 35, false),
  ('Creative Strategy & Ad Formats', 'Image ads, video ads, carousel, stories — what works and when.', 4, 30, false),
  ('Budget & Bidding Optimization', 'CBO vs ABO, manual bidding, scaling strategies.', 5, 25, false),
  ('Analytics & Reporting', 'Read your metrics, understand ROAS, CPM, CTR and optimize.', 6, 20, false)
) AS m(title, description, order_index, duration_minutes, is_free_preview)
WHERE (SELECT id FROM c) IS NOT NULL
ON CONFLICT DO NOTHING;

-- ===== SEED: Google Ads Mastery modules =====
WITH c AS (SELECT id FROM public.courses WHERE slug = 'google-ads-mastery' LIMIT 1)
INSERT INTO public.course_modules (course_id, title, description, order_index, duration_minutes, is_free_preview)
SELECT
  (SELECT id FROM c),
  m.title,
  m.description,
  m.order_index,
  m.duration_minutes,
  m.is_free_preview
FROM (VALUES
  ('Google Ads Account Setup', 'Create and configure your Google Ads account correctly from day one.', 1, 20, true),
  ('Search Campaign Fundamentals', 'Keywords, match types, ad copy, quality score explained.', 2, 40, true),
  ('Display & YouTube Campaigns', 'Visual advertising across Google''s display network and YouTube.', 3, 35, false),
  ('Shopping Campaigns', 'Set up Google Shopping for e-commerce products.', 4, 30, false),
  ('Advanced Optimization', 'Scripts, smart bidding, audience layering, conversion tracking.', 5, 45, false)
) AS m(title, description, order_index, duration_minutes, is_free_preview)
WHERE (SELECT id FROM c) IS NOT NULL
ON CONFLICT DO NOTHING;

-- ===== SEED: TikTok Ads Mastery modules =====
WITH c AS (SELECT id FROM public.courses WHERE slug = 'tiktok-ads-mastery' LIMIT 1)
INSERT INTO public.course_modules (course_id, title, description, order_index, duration_minutes, is_free_preview)
SELECT
  (SELECT id FROM c),
  m.title,
  m.description,
  m.order_index,
  m.duration_minutes,
  m.is_free_preview
FROM (VALUES
  ('TikTok Ads Manager Setup', 'Create your TikTok for Business account and pixel setup.', 1, 20, true),
  ('Video Content Strategy', 'What makes TikTok ads work — hooks, native feel, sound.', 2, 30, true),
  ('Campaign Types & Objectives', 'Reach, Traffic, Conversions — when to use each.', 3, 25, false),
  ('Audience Targeting on TikTok', 'Interest targeting, custom audiences, lookalikes.', 4, 30, false),
  ('Performance Optimization', 'Reading metrics, scaling winning ads, Creative Center.', 5, 25, false)
) AS m(title, description, order_index, duration_minutes, is_free_preview)
WHERE (SELECT id FROM c) IS NOT NULL
ON CONFLICT DO NOTHING;

-- ===== SEED: React & Next.js Bootcamp modules =====
WITH c AS (SELECT id FROM public.courses WHERE slug = 'react-nextjs-bootcamp' LIMIT 1)
INSERT INTO public.course_modules (course_id, title, description, order_index, duration_minutes, is_free_preview)
SELECT
  (SELECT id FROM c),
  m.title,
  m.description,
  m.order_index,
  m.duration_minutes,
  m.is_free_preview
FROM (VALUES
  ('React Fundamentals', 'JSX, components, props, state with useState hook.', 1, 45, true),
  ('Component Architecture', 'Breaking UIs into reusable components, composition patterns.', 2, 40, true),
  ('State Management & Hooks', 'useEffect, useContext, custom hooks, Zustand basics.', 3, 50, false),
  ('Next.js App Router', 'File-based routing, layouts, server components, client components.', 4, 60, false),
  ('API Integration & Server Actions', 'Fetch data from APIs, build Route Handlers, Server Actions.', 5, 55, false),
  ('Full-Stack Project: Deploy to Vercel', 'Build and deploy a complete full-stack Next.js app.', 6, 70, false)
) AS m(title, description, order_index, duration_minutes, is_free_preview)
WHERE (SELECT id FROM c) IS NOT NULL
ON CONFLICT DO NOTHING;

-- ===== SEED: Web Development Fundamentals modules =====
WITH c AS (SELECT id FROM public.courses WHERE slug = 'web-development-fundamentals' LIMIT 1)
INSERT INTO public.course_modules (course_id, title, description, order_index, duration_minutes, is_free_preview)
SELECT
  (SELECT id FROM c),
  m.title,
  m.description,
  m.order_index,
  m.duration_minutes,
  m.is_free_preview
FROM (VALUES
  ('HTML5 Fundamentals', 'Semantic HTML, forms, tables, media elements.', 1, 30, true),
  ('CSS3 & Responsive Design', 'Flexbox, Grid, media queries, animations.', 2, 40, true),
  ('JavaScript Basics', 'Variables, functions, arrays, objects, ES6+ syntax.', 3, 50, false),
  ('DOM Manipulation', 'Select elements, handle events, modify the DOM dynamically.', 4, 35, false),
  ('Git & Version Control', 'Git commands, GitHub workflow, branching.', 5, 25, false),
  ('Project: Build & Deploy', 'Build a complete responsive site and deploy it live.', 6, 45, false)
) AS m(title, description, order_index, duration_minutes, is_free_preview)
WHERE (SELECT id FROM c) IS NOT NULL
ON CONFLICT DO NOTHING;

-- ===== SEED: Pinterest Ads Pro modules =====
WITH c AS (SELECT id FROM public.courses WHERE slug = 'pinterest-ads-pro' LIMIT 1)
INSERT INTO public.course_modules (course_id, title, description, order_index, duration_minutes, is_free_preview)
SELECT
  (SELECT id FROM c),
  m.title,
  m.description,
  m.order_index,
  m.duration_minutes,
  m.is_free_preview
FROM (VALUES
  ('Pinterest Business Setup', 'Create your business account, verify website, install tag.', 1, 20, true),
  ('Pin Creation & Visual Strategy', 'What pins perform, design tips, video pins.', 2, 25, true),
  ('Campaign Management', 'Awareness, consideration, and conversion campaigns.', 3, 30, false),
  ('Optimization & Analytics', 'Pinterest analytics, A/B testing, scaling.', 4, 25, false)
) AS m(title, description, order_index, duration_minutes, is_free_preview)
WHERE (SELECT id FROM c) IS NOT NULL
ON CONFLICT DO NOTHING;

-- ===== SEED: Snapchat Ads Advanced modules =====
WITH c AS (SELECT id FROM public.courses WHERE slug = 'snapchat-ads-advanced' LIMIT 1)
INSERT INTO public.course_modules (course_id, title, description, order_index, duration_minutes, is_free_preview)
SELECT
  (SELECT id FROM c),
  m.title,
  m.description,
  m.order_index,
  m.duration_minutes,
  m.is_free_preview
FROM (VALUES
  ('Snapchat Ads Manager Setup', 'Account creation, pixel installation, audience tools.', 1, 20, true),
  ('AR Lens & Snap Ads Creation', 'Build Snap Ads, Collection Ads, and AR experiences.', 2, 35, true),
  ('Audience Targeting Strategies', 'Snap Audience Match, lookalikes, geo-targeting.', 3, 30, false),
  ('Campaign Optimization', 'Bidding, budget optimization, measuring ROAS.', 4, 25, false)
) AS m(title, description, order_index, duration_minutes, is_free_preview)
WHERE (SELECT id FROM c) IS NOT NULL
ON CONFLICT DO NOTHING;

-- ===== SEED: Sample Quizzes for Meta Facebook Ads =====
WITH c AS (SELECT id FROM public.courses WHERE slug = 'meta-facebook-ads' LIMIT 1)
INSERT INTO public.quizzes (course_id, question, options, correct_answer, explanation, order_index)
SELECT
  (SELECT id FROM c),
  q.question,
  q.options::jsonb,
  q.correct_answer,
  q.explanation,
  q.order_index
FROM (VALUES
  (
    'What are the three levels of a Meta Ads campaign structure?',
    '[{"label":"Campaign, Ad Set, Ad","value":"a"},{"label":"Account, Campaign, Ad","value":"b"},{"label":"Campaign, Group, Creative","value":"c"},{"label":"Objective, Budget, Creative","value":"d"}]',
    'a',
    'Meta Ads use a 3-level hierarchy: Campaign (objective), Ad Set (audience + budget + placement), and Ad (creative).',
    1
  ),
  (
    'Which campaign objective should you choose to get more people to visit your website?',
    '[{"label":"Brand Awareness","value":"a"},{"label":"Traffic","value":"b"},{"label":"Reach","value":"c"},{"label":"App Installs","value":"d"}]',
    'b',
    'The Traffic objective optimizes delivery to people most likely to click your link and visit your website or landing page.',
    2
  ),
  (
    'What is a Lookalike Audience?',
    '[{"label":"An audience that looks at your ads but doesn''t click","value":"a"},{"label":"A new audience similar to your existing customers","value":"b"},{"label":"People who visited your website in the last 30 days","value":"c"},{"label":"An audience based on age and location only","value":"d"}]',
    'b',
    'A Lookalike Audience finds new people who share characteristics with your source audience (e.g. existing customers or website visitors).',
    3
  )
) AS q(question, options, correct_answer, explanation, order_index)
WHERE (SELECT id FROM c) IS NOT NULL
ON CONFLICT DO NOTHING;

-- ===== SEED: Sample Quizzes for React & Next.js Bootcamp =====
WITH c AS (SELECT id FROM public.courses WHERE slug = 'react-nextjs-bootcamp' LIMIT 1)
INSERT INTO public.quizzes (course_id, question, options, correct_answer, explanation, order_index)
SELECT
  (SELECT id FROM c),
  q.question,
  q.options::jsonb,
  q.correct_answer,
  q.explanation,
  q.order_index
FROM (VALUES
  (
    'What hook do you use to manage local state in a React functional component?',
    '[{"label":"useEffect","value":"a"},{"label":"useRef","value":"b"},{"label":"useState","value":"c"},{"label":"useContext","value":"d"}]',
    'c',
    'useState returns a state variable and a setter function. Calling the setter triggers a re-render with the new value.',
    1
  ),
  (
    'In Next.js App Router, where do you put a layout that wraps the entire app?',
    '[{"label":"app/layout.tsx","value":"a"},{"label":"pages/_app.tsx","value":"b"},{"label":"app/page.tsx","value":"c"},{"label":"components/Layout.tsx","value":"d"}]',
    'a',
    'In the Next.js 13+ App Router, app/layout.tsx is the root layout that wraps every page in the application.',
    2
  ),
  (
    'Which of these is a Server Component in Next.js App Router by default?',
    '[{"label":"Any component with \"use client\" at the top","value":"a"},{"label":"Any component in the app/ directory without \"use client\"","value":"b"},{"label":"Any component that uses useState","value":"c"},{"label":"Any component in the components/ folder","value":"d"}]',
    'b',
    'In Next.js App Router, all components are Server Components by default unless you add "use client" at the top of the file.',
    3
  )
) AS q(question, options, correct_answer, explanation, order_index)
WHERE (SELECT id FROM c) IS NOT NULL
ON CONFLICT DO NOTHING;
