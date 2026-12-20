import { readLaunchState } from "@/lib/unibix/launch-controls"
import Link from "next/link"
import type { Metadata } from "next"
import { Fragment } from "react"
import { createClient } from "@/lib/supabase/server"
import { Heart, Eye, Pin, ArrowRight, Flame } from "lucide-react"
import { FaqLd, BreadcrumbLd } from "@/components/seo/json-ld"
import Script from "next/script"
import { TalkNotificationsBell } from "@/components/talk/notifications-bell"
import { FeedComments } from "@/components/talk/feed-comments"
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
  const features = await readLaunchState().catch(() => null)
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
          }).replace(/</g, "\\u003c"),
        }}
      />

      <div className="min-h-screen bg-[#080d17] text-white">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-8 sm:pt-12">
          <section aria-labelledby="talk-heading" className="border-y border-cyan-300/25 py-5 sm:py-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">FUOYE campus bulletin</p>
                <h1 id="talk-heading" className="text-4xl font-bold leading-none tracking-tight sm:text-6xl">Talk to Tobix</h1>
              </div>
              <TalkNotificationsBell />
            </div>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Real questions and answers about admission, housing and life at FUOYE.
            </p>
          </section>

          <nav aria-label="Discussion topics" className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/10 py-2">
            <Link href="/talk" aria-current="page" className="inline-flex min-h-11 items-center border-b-2 border-cyan-300 text-sm font-semibold text-cyan-200">All topics</Link>
            {features?.anonymousTalk && process.env.UNIBIX_ANONYMOUS_TALK_ENABLED === "1" && <Link href="/talk/anonymous" className="inline-flex min-h-11 items-center text-sm font-medium text-cyan-200">Anonymous Talk</Link>}
            {features?.marketplace && process.env.UNIBIX_MARKETPLACE_ENABLED === "1" && <Link href="/marketplace" className="inline-flex min-h-11 items-center text-sm font-medium text-cyan-200">Buy/Sell</Link>}
            {Object.entries(CATEGORY_META).map(([key, meta]) => (
              <Link key={key} href={`/talk/category/${key}`} className="inline-flex min-h-11 items-center text-sm font-medium text-slate-300 hover:text-cyan-200">
                {meta.label}
              </Link>
            ))}
          </nav>

          <section aria-labelledby="talk-discussions" className="mt-5 grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_14rem] md:gap-10">
            <aside className="rounded-xl border border-cyan-300/25 bg-cyan-300/5 p-4 md:col-start-2 md:row-start-1" aria-label="Find answers">
              <h2 className="font-semibold text-slate-100">Looking for an answer?</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">Open a discussion and tap replies to ask a follow-up.</p>
              <div className="mt-2 flex flex-wrap gap-x-4 md:flex-col">
                <Link href="/talk/community-questions" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-cyan-200 hover:underline">Community questions <ArrowRight aria-hidden="true" className="size-3" /></Link>
                <Link href="/faq" className="inline-flex min-h-11 items-center text-sm font-semibold text-cyan-200 hover:underline">Quick FAQ</Link>
              </div>
            </aside>
            <div className="min-w-0 md:col-start-1 md:row-start-1">
              <div className="mb-1 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <h2 id="talk-discussions" className="text-lg font-bold">Discussions</h2>
                <span className="text-xs text-slate-400">{list.length} {list.length === 1 ? "thread" : "threads"}</span>
              </div>

            {list.length === 0 ? (
              <div className="bg-[#0f1929] border border-white/8 rounded-2xl p-12 text-center">
                <p className="text-gray-400 text-sm">
                  No posts yet. Tobix will publish the first thread soon.
                </p>
              </div>
            ) : (
              <ul>
                {list.map((p, index) => {
                  const meta = CATEGORY_META[p.category] ?? CATEGORY_META.general
                  return (
                    <Fragment key={p.id}>
                    <li className="border-b border-white/10 py-3 sm:py-4">
                      <Link
                        href={`/talk/${p.slug}`}
                        data-ad-trigger={index % 3 === 2 ? "true" : undefined}
                        className="group block rounded-md px-2 py-2 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:px-3"
                      >
                        <div className="flex items-start gap-4">
                          <div className="flex-1 min-w-0 space-y-2">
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
                              <span className="text-slate-400 text-xs">{timeAgo(p.created_at)}</span>
                            </div>

                            <h3 className="break-words text-white text-lg sm:text-xl font-bold leading-snug group-hover:text-cyan-400 transition-colors text-pretty">
                              {p.title}
                            </h3>

                            <p className="line-clamp-2 break-words text-sm leading-relaxed text-slate-300">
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

                          </div>
                          <ArrowRight className="h-4 w-4 text-gray-600 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all shrink-0 mt-2" />
                        </div>
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-3 pl-0 text-xs text-slate-400 sm:pl-1">
                        <FeedComments slug={p.slug} postId={p.id} count={p.comment_count ?? 0} likes={p.like_count ?? 0} title={p.title} />
                        <span className="inline-flex items-center gap-1.5" aria-label={`${p.like_count ?? 0} likes`}><Heart aria-hidden="true" className="size-4" /> {p.like_count ?? 0}</span>
                        <span className="inline-flex items-center gap-1.5" aria-label={`${p.views ?? 0} views`}><Eye aria-hidden="true" className="size-4" /> {p.views ?? 0}</span>
                      </div>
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
        </div>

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
