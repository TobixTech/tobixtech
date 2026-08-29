import Link from "next/link"
import type { Metadata } from "next"
import { Fragment } from "react"
import { createClient } from "@/lib/supabase/server"
import { MessageCircle, Heart, Eye, Pin, ArrowRight, Sparkles, Flame } from "lucide-react"
import { FaqLd, BreadcrumbLd } from "@/components/seo/json-ld"
import Script from "next/script"
import { TalkNotificationsBell } from "@/components/talk/notifications-bell"
import IkehAdBanner from "@/components/ikeh-ad-banner"

const BASE_URL = "https://tobixfuoye.com.ng"

// =====================================================================
// SEO — this page is the entry point for thousands of long-tail queries
// like "FUOYE cut off mark for nursing", "cheap accommodation FUOYE",
// "JAMB score for Software Engineering FUOYE". The title + description
// + FAQ schema together make Google treat this page as a Q&A hub.
// =====================================================================
export const metadata: Metadata = {
  title: "Talk to Tobix — FUOYE Q&A: Admission, Accommodation, JAMB Help",
  description:
    "Real answers from a real FUOYE Software Engineering student. Ask Tobix anything about FUOYE cut-off marks, JAMB 2026 admission, post-UTME, accommodation around Oye-Ekiti, and student life — and get verified replies plus advice from other students.",
  keywords: [
    "Talk to Tobix",
    "FUOYE Q&A",
    "FUOYE student forum",
    "FUOYE cut off mark 2026",
    "JAMB 2026 FUOYE",
    "FUOYE accommodation question",
    "ask FUOYE student",
    "FUOYE admission help",
    "Federal University Oye-Ekiti forum",
    "FUOYE post UTME advice",
  ],
  alternates: { canonical: `${BASE_URL}/talk` },
  openGraph: {
    title: "Talk to Tobix — FUOYE Student Q&A Board",
    description:
      "Drop your JAMB score, ask about FUOYE cut-off marks, and get verified accommodation advice from a current FUOYE student.",
    url: `${BASE_URL}/talk`,
    type: "website",
  },
  robots: { index: true, follow: true },
}

// Force fully dynamic rendering. We MUST be dynamic because we read
// auth cookies via createClient() (for the notifications bell + future
// per-user states). Mixing `revalidate` with `cookies()` was crashing
// every Talk page with DYNAMIC_SERVER_USAGE. SSR on every request is
// the right tradeoff for a forum index — newest posts always visible.
export const dynamic = "force-dynamic"

interface TalkPostRow {
  id: string
  slug: string
  title: string
  body: string
  category: string
  tags: string[]
  cover_image_url: string | null
  is_pinned: boolean
  views: number
  comment_count: number
  like_count: number
  created_at: string
  updated_at: string
}

const CATEGORY_META: Record<
  string,
  { label: string; color: string; bg: string; border: string }
> = {
  admission:     { label: "Admission",     color: "text-sky-400",   bg: "bg-sky-400/10",   border: "border-sky-400/20"   },
  accommodation: { label: "Accommodation", color: "text-cyan-400",  bg: "bg-cyan-400/10",  border: "border-cyan-400/20"  },
  jamb:          { label: "JAMB",          color: "text-teal-400",  bg: "bg-teal-400/10",  border: "border-teal-400/20"  },
  career:        { label: "Career",        color: "text-amber-400", bg: "bg-amber-400/10", border: "border-amber-400/20" },
  campus:        { label: "Campus Life",   color: "text-green-400", bg: "bg-green-400/10", border: "border-green-400/20" },
  general:       { label: "General",       color: "text-slate-300", bg: "bg-slate-500/10", border: "border-slate-500/20" },
}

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

export default async function TalkIndexPage() {
  const supabase = await createClient()

  // No artificial limit: the user explicitly asked that the Talk index
  // surface every published post. We still cap at 200 as a hard safety
  // ceiling so a malicious actor flooding posts cannot ever blow the
  // page up — but we are nowhere near that threshold today, so in
  // practice every post renders. Pinned posts float to the top, then
  // newest first.
  const { data: posts } = await supabase
    .from("talk_posts")
    .select(
      "id, slug, title, body, category, tags, cover_image_url, is_pinned, views, comment_count, like_count, created_at, updated_at",
    )
    .eq("is_published", true)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200)

  const list = (posts ?? []) as TalkPostRow[]

  // ── Trending ──
  // Mark the top 3 most-engaged posts from the last 7 days. We score
  // by (comments × 2) + likes — comments cost more so they weigh more.
  // Pinned posts can still trend; they're not artificially boosted.
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
  const cutoff = Date.now() - SEVEN_DAYS_MS
  const trendingScores = new Map<string, number>()
  for (const p of list) {
    const created = new Date(p.created_at).getTime()
    if (Number.isNaN(created) || created < cutoff) continue
    const score = (p.comment_count ?? 0) * 2 + (p.like_count ?? 0)
    if (score >= 2) trendingScores.set(p.id, score)
  }
  const trendingIds = new Set(
    Array.from(trendingScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id]) => id),
  )

  // Build FAQ schema from the actual posts so every question Tobix
  // answers becomes an indexable FAQPage entry. This is the single
  // biggest reason Google starts surfacing the site for student queries.
  const faqItems = list.slice(0, 10).map((p) => ({
    question: p.title,
    answer: p.body.slice(0, 320).replace(/\n+/g, " "),
  }))

  return (
    <>
      <FaqLd id="schema-talk-faq" items={faqItems} />
      <BreadcrumbLd
        items={[
          { name: "Home", url: BASE_URL },
          { name: "Talk to Tobix", url: `${BASE_URL}/talk` },
        ]}
      />

      {/* DiscussionForumPosting list schema — tells Google this is a forum
          and each post is a thread with replies. Eligible for the
          "Discussion forums" rich result that Google introduced in 2024. */}
      <Script
        id="schema-talk-forum"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Talk to Tobix — FUOYE Q&A",
            url: `${BASE_URL}/talk`,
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
        <section className="relative px-4 md:px-12 lg:px-24 py-14 md:py-20 overflow-hidden border-b border-white/5">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="max-w-5xl mx-auto relative">
            <div className="flex items-center gap-3 mb-5">
              <div className="h-px w-10 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">
                FUOYE Q&amp;A · Real student replies
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold leading-tight tracking-tight text-pretty mb-5">
              Talk to{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-sky-400">
                Tobix
              </span>
            </h1>
            <p className="text-gray-400 text-sm md:text-base leading-relaxed max-w-2xl mb-6">
              Ask anything about FUOYE — cut-off marks, JAMB 2026, post-UTME, accommodation
              prices around Oye-Ekiti, courses, hostel life. Tobix (a current FUOYE Software
              Engineering student) answers personally, and other students can chime in too.
            </p>

            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex flex-wrap gap-2">
                {Object.entries(CATEGORY_META).map(([key, meta]) => (
                  <Link
                    key={key}
                    href={`/talk/category/${key}`}
                    className={`${meta.bg} ${meta.color} border ${meta.border} text-xs font-medium px-3 py-1.5 rounded-full hover:brightness-125 transition-all`}
                  >
                    {meta.label}
                  </Link>
                ))}
              </div>
              <TalkNotificationsBell />
            </div>
          </div>
        </section>

        {/* ── Posts list ── */}
        <section className="px-4 md:px-12 lg:px-24 py-10 md:py-14">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                {list.length} {list.length === 1 ? "discussion" : "discussions"}
              </h2>
              <div className="flex items-center gap-4">
                <Link
                  href="/talk/community-questions"
                  className="text-amber-400 text-xs font-medium hover:text-amber-300 flex items-center gap-1"
                >
                  Community Questions <ArrowRight className="h-3 w-3" />
                </Link>
                <Link
                  href="/faq"
                  className="text-cyan-400 text-xs font-medium hover:text-cyan-300 flex items-center gap-1"
                >
                  Quick FAQ <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {list.length === 0 ? (
              <div className="bg-[#0f1929] border border-white/8 rounded-2xl p-12 text-center">
                <p className="text-gray-400 text-sm">
                  No posts yet. Tobix will publish the first thread soon.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {list.map((p, index) => {
                  const meta = CATEGORY_META[p.category] ?? CATEGORY_META.general
                  return (
                    <Fragment key={p.id}>
                    <li>
                      <Link
                        href={`/talk/${p.slug}`}
                        data-ad-trigger={index % 3 === 2 ? "true" : undefined}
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
                              {trendingIds.has(p.id) && (
                                <span className="inline-flex items-center gap-1 text-orange-400 bg-orange-500/10 border border-orange-500/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                                  <Flame className="h-2.5 w-2.5" /> Trending
                                </span>
                              )}
                              <span
                                className={`${meta.bg} ${meta.color} border ${meta.border} text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full`}
                              >
                                {meta.label}
                              </span>
                              <span className="text-gray-600 text-xs">{timeAgo(p.created_at)}</span>
                            </div>

                            <h3 className="text-white text-base md:text-lg font-bold leading-snug group-hover:text-cyan-400 transition-colors text-pretty">
                              {p.title}
                            </h3>

                            <p className="text-gray-400 text-sm leading-relaxed line-clamp-2">
                              {p.body}
                            </p>

                            {p.tags?.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {p.tags.slice(0, 4).map((t) => (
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
                                {p.comment_count} {p.comment_count === 1 ? "reply" : "replies"}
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
                    {(index + 1) % 2 === 0 && (
                      <li><IkehAdBanner variant="short" target="talk" dismissKey={`talk-list-ad-${index}`} /></li>
                    )}
                    </Fragment>
                  )
                })}
              </ul>
            )}
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="px-4 md:px-12 lg:px-24 py-12 border-t border-white/5">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <h3 className="text-xl md:text-2xl font-bold">Need a verified room near FUOYE?</h3>
            <p className="text-gray-400 text-sm">
              Skip the scams. Browse{" "}
              <Link href="/accommodation" className="text-cyan-400 hover:underline">
                AI-verified hostels
              </Link>
              {" "}or check the latest{" "}
              <Link href="/admission" className="text-cyan-400 hover:underline">
                FUOYE cut-off marks
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </>
  )
}
