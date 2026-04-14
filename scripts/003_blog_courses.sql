-- Blog posts table
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  excerpt TEXT,
  content TEXT NOT NULL,
  cover_image_url TEXT,
  tags TEXT[] DEFAULT '{}',
  published BOOLEAN DEFAULT false,
  views INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read published posts" ON public.blog_posts FOR SELECT USING (published = true);
CREATE POLICY "Admin full access blog" ON public.blog_posts USING (auth.role() = 'authenticated');

-- Courses table
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  price INTEGER DEFAULT 0,
  duration TEXT,
  level TEXT DEFAULT 'Beginner',
  category TEXT,
  cover_image_url TEXT,
  whatsapp_link TEXT,
  is_published BOOLEAN DEFAULT false,
  is_featured BOOLEAN DEFAULT false,
  modules JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read published courses" ON public.courses FOR SELECT USING (is_published = true);
CREATE POLICY "Admin full access courses" ON public.courses USING (auth.role() = 'authenticated');

-- Seed sample blog posts
INSERT INTO public.blog_posts (title, slug, excerpt, content, tags, published) VALUES
(
  'How I Built a Full-Stack App as a FUOYE Student',
  'how-i-built-fullstack-app-fuoye',
  'A behind-the-scenes look at how Ikeh Dominion, a Software Engineering student at FUOYE, built TobixTech platform while studying.',
  'Full article content here...',
  ARRAY['fuoye', 'web development', 'student life', 'nextjs'],
  true
),
(
  'Finding Affordable Accommodation Near FUOYE: A Student Guide',
  'finding-affordable-accommodation-fuoye',
  'Everything you need to know about finding rooms near Federal University Oye-Ekiti — prices, locations, tips from a current student.',
  'Full article content here...',
  ARRAY['fuoye', 'accommodation', 'student life', 'oye-ekiti'],
  true
),
(
  'JAMB 2025: How to Score 300+ and Get into FUOYE',
  'jamb-2025-score-300-fuoye',
  'Practical tips from a FUOYE student on how to prepare for JAMB and secure admission into Federal University Oye-Ekiti.',
  'Full article content here...',
  ARRAY['jamb', 'admission', 'fuoye', 'study tips'],
  true
)
ON CONFLICT (slug) DO NOTHING;

-- Seed sample courses
INSERT INTO public.courses (title, slug, description, price, duration, level, category, is_published, is_featured) VALUES
(
  'Complete Web Development Bootcamp',
  'web-development-bootcamp',
  'Learn HTML, CSS, JavaScript, React and Next.js from scratch. Build real projects and get job-ready.',
  15000,
  '8 weeks',
  'Beginner',
  'Web Development',
  true,
  true
),
(
  'Meta/Facebook Ads Mastery',
  'meta-facebook-ads-mastery',
  'Run profitable Facebook and Instagram ad campaigns. Learn targeting, creatives, and optimization.',
  12000,
  '4 weeks',
  'Beginner',
  'Digital Marketing',
  true,
  true
),
(
  'React & Next.js Advanced Course',
  'react-nextjs-advanced',
  'Deep dive into React 19, Next.js App Router, Server Components, and full-stack patterns.',
  20000,
  '6 weeks',
  'Intermediate',
  'Web Development',
  true,
  false
)
ON CONFLICT (slug) DO NOTHING;
