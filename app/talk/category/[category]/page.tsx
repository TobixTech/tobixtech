import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { MessageCircle, Heart, Eye, ArrowRight, ChevronLeft, Sparkles, Pin } from "lucide-react"
import { BreadcrumbLd, FaqLd } from "@/components/seo/json-ld"
import Script from "next/script"

const BASE_URL = "https://tobixfuoye.com.ng"

// =====================================================================
// Per-category landing pages — one URL per major topic so each becomes
// its own SEO surface for high-volume queries:
//
//   /talk/category/admission     → "FUOYE admission Q&A 2026"
//   /talk/category/accommodation → "FUOYE hostel + accommodation Q&A"
//   /talk/category/jamb          → "JAMB FUOYE Q&A"
//   /talk/category/career        → "FUOYE career advice"
//   /talk/category/campus        → "FUOYE campus life Q&A"
//   /talk/category/general       → catch-all
//
// Each page renders an FAQPage schema built from the actual posts in
// that category, so Google can serve rich-result snippets directly.
// =====================================================================

type CategoryKey = "admission" | "accommodation" | "jamb" | "career" | "campus" | "general"

const CATEGORY_META: Record<
  CategoryKey,
  {
    label: string
    title: string
    description: string
    color: string
    bg: string
    border: string
    glow: string
    keywords: string[]
  }
> = {
  admission: {
    label: "Admission",
    title: "FUOYE Admission Q&A — Cut-off Marks, Post-UTME, Course Choice",
    description:
      "Everything you need to know about FUOYE admission for 2026/2027. Real questions answered by Tobix and current FUOYE students — cut-off marks per department, post-UTME tips, course-change advice, and more.",
    color: "text-sky-400",
    bg: "bg-sky-400/10",
    border: "border-sky-400/20",
    glow: "bg-sky-500/5",
    keywords: [
      "FUOYE admission 2026",
      "FUOYE cut off mark",
      "FUOYE post UTME",
      "FUOYE course change",
      "Federal University Oye-Ekiti admission",
    ],
  },
  accommodation: {
    label: "Accommodation",
    title: "FUOYE Accommodation Q&A — Hostels, Prices, Roommates",
    description:
      "Find verified FUOYE accommodation answers — Mask Villa prices, cheap self-contains in Ilemoba, behind-Engineering hostels, roommate matching, and which areas to avoid. Verified by Tobix.",
    color: "text-cyan-400",
    bg: "bg-cyan-400/10",
    border: "border-cyan-400/20",
    glow: "bg-cyan-500/5",
    keywords: [
      "FUOYE accommodation",
      "FUOYE hostel prices",
      "Mask Villa FUOYE",
      "Oye-Ekiti hostel",
      "cheap FUOYE accommodation",
    ],
  },
  jamb: {
    label: "JAMB",
    title: "JAMB 2026 Q&A for FUOYE Students — Registration, Score Tips",
    description:
      "Step-by-step JAMB 2026 help for students aiming at FUOYE. Score advice, registration walkthroughs, profile-creation tips, and how to pick FUOYE as first choice without messing up.",
    color: "text-teal-400",
    bg: "bg-teal-400/10",
    border: "border-teal-400/20",
    glow: "bg-teal-500/5",
    keywords: [
      "JAMB 2026",
      "JAMB FUOYE first choice",
      "JAMB profile",
      "JAMB registration walkthrough",
      "JAMB score advice",
    ],
  },
  career: {
    label: "Career",
    title: "FUOYE Career Q&A — Internships, Tech Jobs, Skill Up",
    description:
      "Career guidance for FUOYE students from a current Software Engineering student running Tobix Technology. Internships, freelancing, NYSC tips, and how to pick the right tech path while still in school.",
    color: "text-amber-400",
    bg: "bg-amber-400/10",
    border: "border-amber-400/20",
    glow: "bg-amber-500/5",
    keywords: [
      "FUOYE career advice",
      "FUOYE internship",
      "FUOYE software engineering jobs",
      "FUOYE NYSC",
      "FUOYE freelance",
    ],
  },
  campus: {
    label: "Campus Life",
    title: "FUOYE Campus Life Q&A — Lectures, Clubs, Survival Tips",
    description:
      "Real talk about FUOYE campus life — class culture, clubs and societies, food spots, transport, exam pressure, and survival tips from students already living it.",
    color: "text-green-400",
    bg: "bg-green-400/10",
    border: "border-green-400/20",
    glow: "bg-green-500/5",
    keywords: [
      "FUOYE campus life",
      "FUOYE clubs",
      "FUOYE class culture",
      "FUOYE food",
      "FUOYE transport",
    ],
  },
  general: {
    label: "General",
    title: "FUOYE Student Q&A — General Discussions",
    description:
      "Anything else FUOYE-related — fees, scholarships, IT processes, school portal, payment issues, ID cards, and more.",
    color: "text-slate-300",
    bg: "bg-slate-500/10",
    border: "border-slate-500/20",
    glow: "bg-slate-500/5",
    keywords: ["FUOYE general", "FUOYE fees", "FUOYE portal", "FUOYE student help"],
  },
}

const VALID = Object.keys(CATEGORY_META) as CategoryKey[]

interface PageProps {
  params: Promise<{ category: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params
  const meta = CATEGORY_META[category as CategoryKey]
  if (!meta) return { title: "Talk to Tobix" }

  return {
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    alternates: { canonical: `${BASE_URL}/talk/category/${category}` },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: `${BASE_URL}/talk/category/${category}`,
      type: "website",
    },
    robots: { index: true, follow: true },
  }
}

// Force fully dynamic rendering — same reason as /talk and
// /talk/[slug]. The cookie-based supabase client makes ISR impossible
// here, and trying to mix the two was 500'ing every category page.
export const dynamic = "force-dynamic"

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return "just now"
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" })
}

export default async function TalkCategoryPage({ params }: PageProps) {
  const { category } = await params
  if (!VALID.includes(category as CategoryKey)) notFound()
  const meta = CATEGORY_META[category as CategoryKey]

  const supabase = await createClient()
  const { data: posts } = await supabase
    .from("talk_posts")
    .select(
      "id, slug, title, body, tags, is_pinned, views, comment_count, like_count, created_at",
    )
    .eq("is_published", true)
    .eq("category", category)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(60)

  const list = posts ?? []

  // Build FAQPage schema from the posts in this category — every
  // category becomes its own indexable Q&A hub.
  const faqItems = list.slice(0, 12).map((p) => ({
    question: p.title,
    answer: (p.body ?? "").slice(0, 320).replace(/\n+/g, " "),
  }))

  return (
    <>
      <BreadcrumbLd
        items={[
          { name: "Home", url: BASE_URL },
          { name: "Talk to Tobix", url: `${BASE_URL}/talk` },
          { name: meta.label, url: `${BASE_URL}/talk/category/${category}` },
        ]}
      />
      <FaqLd id={`schema-talk-${category}-faq`} items={faqItems} />
      <Script
        id={`schema-talk-${category}-list`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: meta.title,
            url: `${BASE_URL}/talk/category/${category}`,
            numberOfItems: list.length,
            itemListElement: list.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${BASE_URL}/talk/${p.slug}`,
              name: p.title,
            })),
          }),
        }}
      />

      <div className="min-h-screen bg-[#080d17] text-white pt-20">
        {/* ── Hero ── */}
        <section className="relative px-4 md:px-12 lg:px-24 py-12 md:py-16 overflow-hidden border-b border-white/5">
          <div
            className={`absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] ${meta.glow} rounded-full blur-[120px] pointer-events-none`}
          />
          <div className="max-w-5xl mx-auto relative">
            <Link
              href="/talk"
              className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-cyan-400 transition-colors mb-6"
            >
              <ChevronLeft className="h-3 w-3" />
              All discussions
            </Link>

            <div className="flex items-center gap-3 mb-5">
              <div className={`h-px w-10 ${meta.bg}`} />
              <span
                className={`${meta.color} text-xs font-semibold tracking-widest uppercase`}
              >
                {meta.label} · FUOYE Q&amp;A
              </span>
            </div>

            <h1 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight text-pretty mb-5">
              {meta.title}
            </h1>
            <p className="text-gray-400 text-sm md:text-base leading-relaxed max-w-2xl">
              {meta.description}
            </p>

            {/* Category navigator */}
            <div className="flex flex-wrap gap-2 mt-6">
              {VALID.map((c) => {
                const m = CATEGORY_META[c]
                const active = c === category
                return (
                  <Link
                    key={c}
                    href={`/talk/category/${c}`}
                    className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${
                      active
                        ? `${m.bg} ${m.color} ${m.border}`
                        : "bg-white/3 text-gray-400 border-white/10 hover:border-white/20"
                    }`}
                  >
                    {m.label}
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── Posts ── */}
        <section className="px-4 md:px-12 lg:px-24 py-10 md:py-14">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base md:text-lg font-bold flex items-center gap-2">
                <Sparkles className={`h-4 w-4 ${meta.color}`} />
                {list.length} {list.length === 1 ? "discussion" : "discussions"}
              </h2>
              <Link
                href="/talk"
                className="text-cyan-400 text-xs font-medium hover:text-cyan-300 flex items-center gap-1"
              >
                Browse all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {list.length === 0 ? (
              <div className="bg-[#0f1929] border border-white/8 rounded-2xl p-12 text-center">
                <p className="text-gray-400 text-sm">
                  No discussions in this category yet. Check the{" "}
                  <Link href="/talk" className="text-cyan-400 hover:underline">
                    main board
                  </Link>{" "}
                  for the latest threads.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {list.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/talk/${p.slug}`}
                      className="group block bg-[#0f1929] hover:bg-[#121e30] border border-white/8 hover:border-cyan-400/30 rounded-2xl p-5 md:p-6 transition-all"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex-1 min-w-0 space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            {p.is_pinned && (
                              <span className="inline-flex items-center gap-1 text-amber-400 bg-amber-400/10 border border-amber-400/20 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                                <Pin className="h-2.5 w-2.5" /> Pinned
                              </span>
                            )}
                            <span className="text-gray-600 text-xs">
                              {timeAgo(p.created_at)}
                            </span>
                          </div>

                          <h3 className="text-white text-base md:text-lg font-bold leading-snug group-hover:text-cyan-400 transition-colors text-pretty">
                            {p.title}
                          </h3>

                          <p className="text-gray-400 text-sm leading-relaxed line-clamp-2">
                            {p.body}
                          </p>

                          {p.tags?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {p.tags.slice(0, 4).map((t: string) => (
                                <span
                                  key={t}
                                  className="text-[10px] text-gray-500 bg-white/3 border border-white/5 px-2 py-0.5 rounded-full"
                                >
                                  #{t}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center gap-5 pt-1 text-xs text-gray-500">
                            <span className="flex items-center gap-1.5">
                              <MessageCircle className="h-3.5 w-3.5" />
                              {p.comment_count}{" "}
                              {p.comment_count === 1 ? "reply" : "replies"}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Heart className="h-3.5 w-3.5" />
                              {p.like_count}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Eye className="h-3.5 w-3.5" />
                              {p.views}
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-gray-600 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all shrink-0 mt-2" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </>
  )
}
