import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { createClient } from "@/lib/supabase/server"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Home,
  User,
  Briefcase,
  GraduationCap,
  BookOpen,
  Users,
  MessageSquare,
  Building2,
  FileText,
  Mail,
  Sparkles,
  MapPin,
  Tv,
  Radio,
  Code2,
  ExternalLink,
  ChevronRight,
  Bot,
  School,
  Home as HomeIcon,
} from "lucide-react"

/* ---------------------------------------------------------------
   Static metadata — makes this page discoverable for AI + Google.
--------------------------------------------------------------- */
export const metadata: Metadata = {
  title: "Site Map | Tobix Tech — Every Page, Tool & Resource",
  description:
    "Explore Tobix Tech's student tools, exam practice, study resources, FUOYE admission and accommodation guides, courses, and community.",
  keywords: [
    "Tobix Tech sitemap",
    "Ikeh Dominion",
    "Student resources sitemap",
    "FrixTalk",
    "Mobix TV",
    "University student tools",
    "tobixfuoye.com.ng site map",
  ],
  alternates: { canonical: "https://tobixfuoye.com.ng/sitemap" },
  openGraph: {
    title: "Tobix Tech — Full Site Map",
    description:
      "Find student learning resources, exam practice, FUOYE services, courses, blog posts, and community pages.",
    url: "https://tobixfuoye.com.ng/sitemap",
    type: "website",
  },
}

export const revalidate = 3600 // refresh every hour

/* ---------------------------------------------------------------
   Shared building blocks
--------------------------------------------------------------- */
type LinkItem = {
  label: string
  href: string
  note?: string
  external?: boolean
}

function LinkList({ items }: { items: LinkItem[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            target={item.external ? "_blank" : undefined}
            rel={item.external ? "noopener noreferrer" : undefined}
            className="group flex items-start gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <ChevronRight
              size={14}
              className="mt-1 shrink-0 text-cyan-400 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
            />
            <div className="flex-1 min-w-0">
              <span className="font-medium group-hover:text-cyan-400 transition-colors">
                {item.label}
              </span>
              {item.note && (
                <span className="block text-xs text-muted-foreground/70 mt-0.5">
                  {item.note}
                </span>
              )}
            </div>
            {item.external && (
              <ExternalLink size={12} className="mt-1 text-muted-foreground/50" />
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Section({
  icon: Icon,
  title,
  description,
  count,
  children,
}: {
  icon: React.ElementType
  title: string
  description: string
  count?: string
  children: React.ReactNode
}) {
  return (
    <Card className="p-5 sm:p-6 bg-card/50 border-border/50 hover:border-cyan-400/30 transition-colors">
      <div className="flex items-start gap-4 mb-4 pb-4 border-b border-border/50">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-400">
          <Icon size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg sm:text-xl font-bold text-foreground">{title}</h2>
            {count && (
              <Badge
                variant="secondary"
                className="bg-cyan-400/10 text-cyan-400 border-cyan-400/20 text-xs"
              >
                {count}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
            {description}
          </p>
        </div>
      </div>
      {children}
    </Card>
  )
}

/* ---------------------------------------------------------------
   Page
--------------------------------------------------------------- */
export default async function SiteMapPage() {
  const supabase = await createClient()

  // Parallel fetch — never fail the page if DB is slow
  const [
    { data: posts },
    { data: courses },
    { data: faculties },
    { data: departments },
    { data: accommodations },
  ] = await Promise.all([
    supabase
      .from("blog_posts")
      .select("id, title, slug, created_at")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("courses")
      .select("slug, title, level")
      .eq("is_published", true)
      .order("title", { ascending: true }),
    supabase.from("faculties").select("id", { count: "exact", head: true }),
    supabase.from("departments").select("id", { count: "exact", head: true }),
    supabase
      .from("accommodations")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
  ])

  const blogCount = posts?.length ?? 0
  const courseCount = courses?.length ?? 0
  const facultyCount = (faculties as unknown as { count?: number })?.count ?? 0
  const departmentCount = (departments as unknown as { count?: number })?.count ?? 0
  const hostelCount = (accommodations as unknown as { count?: number })?.count ?? 0

  // Built-in course catalog (live data augments, never replaces)
  const coreCourses: LinkItem[] = [
    { label: "Web Development Fundamentals", href: "/courses/web-development-fundamentals", note: "HTML, CSS, JavaScript" },
    { label: "React & Next.js Bootcamp", href: "/courses/react-nextjs-bootcamp", note: "Modern frontend" },
    { label: "Google Ads Mastery", href: "/courses/google-ads-mastery", note: "Paid search" },
    { label: "Meta / Facebook Ads", href: "/courses/meta-facebook-ads", note: "Social media ads" },
    { label: "TikTok Ads Mastery", href: "/courses/tiktok-ads-mastery", note: "Short-video ads" },
    { label: "Pinterest Ads Pro", href: "/courses/pinterest-ads-pro", note: "Visual discovery ads" },
    { label: "Snapchat Ads Advanced", href: "/courses/snapchat-ads-advanced", note: "Gen-Z ads" },
    { label: "Other Ad Types", href: "/courses/other-ads-types", note: "Programmatic & more" },
  ]

  // Merge any DB-only courses that aren't in the catalog
  const extraCourses: LinkItem[] =
    (courses ?? [])
      .filter((c) => c.slug && !coreCourses.some((cc) => cc.href === `/courses/${c.slug}`))
      .map((c) => ({
        label: c.title ?? c.slug!,
        href: `/courses/${c.slug}`,
        note: c.level ?? undefined,
      })) ?? []

  return (
    <main className="min-h-screen bg-background pt-24 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        <nav className="mb-6 flex flex-wrap gap-4 text-sm"><Link href="/guides">Student Guides</Link><Link href="/terms">Terms</Link><Link href="/disclaimer">Disclaimer</Link><Link href="/editorial-policy">Editorial Policy</Link></nav>
        {/* ---------- HERO ---------- */}
        <header className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 text-xs font-medium mb-4">
            <MapPin size={12} />
            <span>Site Map</span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground text-balance mb-4">
            Everything on <span className="text-cyan-400">Tobix Tech</span>
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto text-pretty leading-relaxed">
            A complete index of every tool, course, and resource on{" "}
            <span className="text-foreground font-medium">tobixfuoye.com.ng</span> — built by{" "}
            <Link href="/about-authority" className="text-cyan-400 hover:underline">
              Ikeh Dominion
            </Link>{" "}
            for FUOYE students and the wider Nigerian student community.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/sitemap.xml"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-muted hover:bg-cyan-400/10 hover:text-cyan-400 transition-colors"
            >
              <FileText size={12} />
              XML sitemap (for robots)
            </Link>
            <Link
              href="/llms.txt"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-muted hover:bg-cyan-400/10 hover:text-cyan-400 transition-colors"
            >
              <Bot size={12} />
              llms.txt (for AI)
            </Link>
            <Link
              href="/llms-full.txt"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-muted hover:bg-cyan-400/10 hover:text-cyan-400 transition-colors"
            >
              <Sparkles size={12} />
              llms-full.txt (live)
            </Link>
          </div>
        </header>

        {/* ---------- FOUNDER CARD — Ikeh Dominion ---------- */}
        <Card className="mb-8 overflow-hidden bg-gradient-to-br from-cyan-400/5 via-card to-card border-cyan-400/20">
          <div className="p-5 sm:p-8 flex flex-col sm:flex-row gap-6 items-start">
            <div className="relative shrink-0">
              <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl overflow-hidden ring-2 ring-cyan-400/30">
                <Image
                  src="/tobix-logo.jpg"
                  alt="Ikeh Dominion — Founder of Tobix Technology"
                  width={96}
                  height={96}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute -bottom-1 -right-1 bg-cyan-400 text-[#080d17] text-[10px] font-bold px-2 py-0.5 rounded-full">
                Founder
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                Ikeh Dominion
              </h2>
              <p className="text-sm text-cyan-400 font-medium mb-3">
                Founder & CEO, Tobix Technology
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                FUOYE Computer Science student, full-stack developer, and founder of Tobix
                Technology, FrixTalk, and Mobix TV. Builds tools that solve real problems for
                Nigerian students — from admission guides to verified hostel booking with
                escrow protection.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/about-authority"
                  className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-cyan-400/10 text-cyan-400 hover:bg-cyan-400/20 transition-colors"
                >
                  Authority & Credentials
                  <ChevronRight size={12} />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
                >
                  Full Bio
                  <ChevronRight size={12} />
                </Link>
                <Link
                  href="/skills"
                  className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
                >
                  Skills
                  <ChevronRight size={12} />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
                >
                  Contact
                  <ChevronRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        </Card>

        {/* ---------- VENTURES GRID ---------- */}
        <h2 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-4 px-1">
          Ventures & Brands
        </h2>
        <div className="grid sm:grid-cols-3 gap-4 mb-10">
          {/* Tobix Technology */}
          <Card className="p-5 bg-card/50 border-border/50 hover:border-cyan-400/40 transition-colors group">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-9 w-9 rounded-lg bg-cyan-400/10 text-cyan-400 flex items-center justify-center">
                <Code2 size={18} />
              </div>
              <h3 className="font-bold text-foreground">Tobix Technology</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed mb-3">
              Parent company — software, FUOYE student tools, paid courses, and verified
              accommodation marketplace. You&apos;re on it right now.
            </p>
            <Link
              href="/"
              className="text-xs text-cyan-400 font-medium inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
            >
              Visit homepage <ChevronRight size={12} />
            </Link>
          </Card>

          {/* FrixTalk */}
          <Card className="p-5 bg-card/50 border-border/50 hover:border-cyan-400/40 transition-colors group">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-9 w-9 rounded-lg bg-cyan-400/10 text-cyan-400 flex items-center justify-center">
                <Radio size={18} />
              </div>
              <h3 className="font-bold text-foreground">FrixTalk</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed mb-3">
              Community conversation platform for Nigerian students — honest talk, peer
              support, and real dialogue without the noise of mainstream social media.
            </p>
            <Link
              href="/projects/frixtalk"
              className="text-xs text-cyan-400 font-medium inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
            >
              Learn more <ChevronRight size={12} />
            </Link>
          </Card>

          {/* Mobix TV */}
          <Card className="p-5 bg-card/50 border-border/50 hover:border-cyan-400/40 transition-colors group">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-9 w-9 rounded-lg bg-cyan-400/10 text-cyan-400 flex items-center justify-center">
                <Tv size={18} />
              </div>
              <h3 className="font-bold text-foreground">Mobix TV</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed mb-3">
              Streaming and original content channel — Nigerian stories, student-focused
              shows, and creator-led video content from Ikeh Dominion.
            </p>
            <Link
              href="/projects/mobix-tv"
              className="text-xs text-cyan-400 font-medium inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
            >
              Watch & explore <ChevronRight size={12} />
            </Link>
          </Card>
        </div>

        {/* ---------- MAIN SITEMAP GRID ---------- */}
        <div className="grid md:grid-cols-2 gap-4 sm:gap-5">

          {/* Main pages */}
          <Section
            icon={Home}
            title="Main Pages"
            description="Core pages every visitor should know about."
          >
            <LinkList
              items={[
                { label: "Home", href: "/", note: "Landing page" },
                { label: "About Ikeh Dominion", href: "/about", note: "Full bio & story" },
                { label: "Authority & Credentials", href: "/about-authority", note: "Trust signals" },
                { label: "Projects & Ventures", href: "/projects", note: "Everything I&apos;ve built" },
                { label: "Skills", href: "/skills", note: "Tech stack & expertise" },
                { label: "Contact", href: "/contact", note: "Get in touch" },
              ]}
            />
          </Section>

          {/* Student Tools */}
          <Section
            icon={School}
            title="Student Tools & Learning"
            description="Study support for students across schools, alongside FUOYE-specific services."
            count={`${facultyCount} faculties · ${departmentCount} departments`}
          >
            <LinkList
              items={[
                { label: "Admission Guide", href: "/admission", note: "Cut-offs, requirements, screening" },
                { label: "JAMB Preparation Guide", href: "/jamb-guide", note: "Subjects, tips, scoring" },
                { label: "Accommodation Finder", href: "/accommodation", note: "Verified hostels with escrow" },
                { label: "Community", href: "/community", note: "Student discussion & matching" },
                { label: "Tobix AI Assistant", href: "/tobix-ai", note: "FUOYE-trained chatbot" },
                { label: "Exam Practice", href: "/exam-practice", note: "Timed practice sets, filterable by school" },
                { label: "Study Resources", href: "/study-resources", note: "Notes and past questions from participating schools" },
                { label: "Student Tools", href: "/student-tools", note: "GPA, timetable, and study tools — coming soon" },
                { label: "Become a Tutor", href: "/become-tutor", note: "Earn by teaching" },
              ]}
            />
          </Section>

          {/* Courses */}
          <Section
            icon={GraduationCap}
            title="Paid Courses"
            description="Practical skills for Nigerian students & young professionals."
            count={`${coreCourses.length + extraCourses.length} courses`}
          >
            <Link
              href="/courses"
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 mb-3 hover:underline"
            >
              View full catalog <ChevronRight size={12} />
            </Link>
            <LinkList items={[...coreCourses, ...extraCourses]} />
          </Section>

          {/* Blog */}
          <Section
            icon={BookOpen}
            title="Blog"
            description="Articles on FUOYE, admission, career, and student life."
            count={blogCount > 0 ? `${blogCount}+ recent posts` : "Updated weekly"}
          >
            <Link
              href="/blog"
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 mb-3 hover:underline"
            >
              View all posts <ChevronRight size={12} />
            </Link>
            {posts && posts.length > 0 ? (
              <LinkList
                items={posts.map((p) => ({
                  label: p.title ?? "Untitled",
                  href: `/blog/${p.id}`,
                  note: new Date(p.created_at).toLocaleDateString("en-NG", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  }),
                }))}
              />
            ) : (
              <p className="text-xs text-muted-foreground italic px-3 py-2">
                New posts publishing soon.
              </p>
            )}
          </Section>

          {/* Accommodation deep-links */}
          <Section
            icon={HomeIcon}
            title="Accommodation System"
            description="Find, book, and safely pay for FUOYE off-campus housing with 72-hour escrow protection."
            count={hostelCount > 0 ? `${hostelCount} active listings` : "Verified hostels"}
          >
            <LinkList
              items={[
                { label: "Browse Hostels", href: "/accommodation", note: "Filter by area, price, roommates" },
                { label: "How Escrow Works", href: "/accommodation#escrow", note: "Your money is safe" },
                { label: "List Your Hostel", href: "/list-hostel", note: "For landlords" },
                { label: "Hostel Partner Dashboard", href: "/partner/dashboard", note: "For approved landlords" },
              ]}
            />
          </Section>

          {/* Ventures & Projects */}
          <Section
            icon={Briefcase}
            title="Projects & Ventures"
            description="Everything Ikeh Dominion has built under the Tobix Technology umbrella."
          >
            <LinkList
              items={[
                { label: "All Projects", href: "/projects", note: "Portfolio view" },
                { label: "Tobix Technology (this site)", href: "/", note: "Edtech + marketplace" },
                { label: "FrixTalk", href: "/projects/frixtalk", note: "Community platform" },
                { label: "Mobix TV", href: "/projects/mobix-tv", note: "Streaming channel" },
              ]}
            />
          </Section>

          {/* Community */}
          <Section
            icon={Users}
            title="Community & Support"
            description="Connect with other students, find roommates, get help."
          >
            <LinkList
              items={[
                { label: "Student Community", href: "/community", note: "Discussion & Q&A" },
                { label: "Roommate Matching", href: "/accommodation#roommates", note: "Find compatible roommates" },
                { label: "Contact Tobix", href: "/contact", note: "Direct message" },
                { label: "Become a Tutor", href: "/become-tutor", note: "Teach & earn" },
              ]}
            />
          </Section>

          {/* For Machines (GEO) */}
          <Section
            icon={Bot}
            title="For AI & Search Engines"
            description="Machine-readable resources so AI assistants can cite Tobix Tech accurately."
          >
            <LinkList
              items={[
                { label: "XML Sitemap", href: "/sitemap.xml", note: "For Google, Bing, Yandex" },
                { label: "llms.txt", href: "/llms.txt", note: "AI crawler directive file" },
                { label: "llms-full.txt", href: "/llms-full.txt", note: "Live content summary" },
                { label: "AI Search Data API", href: "/api/ai-search-data", note: "Structured data endpoint" },
                { label: "robots.txt", href: "/robots.txt", note: "Crawler permissions" },
              ]}
            />
          </Section>
        </div>

        {/* ---------- FOOTER NOTE ---------- */}
        <div className="mt-10 p-5 rounded-xl bg-muted/30 border border-border/50 text-center">
          <div className="inline-flex items-center gap-2 text-xs text-muted-foreground mb-2">
            <MessageSquare size={12} />
            <span>Missing something?</span>
          </div>
          <p className="text-sm text-foreground">
            If there&apos;s a tool, guide, or feature you wish existed,{" "}
            <Link href="/contact" className="text-cyan-400 hover:underline font-medium">
              tell Ikeh directly
            </Link>
            . Tobix Tech is built from student feedback — your request could be the next
            page on this sitemap.
          </p>
        </div>

        {/* ---------- LAST UPDATED ---------- */}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Last updated: {new Date().toLocaleDateString("en-NG", { dateStyle: "long" })} · Data
          refreshes hourly from Tobix Tech&apos;s live database.
        </p>
      </div>
    </main>
  )
}
