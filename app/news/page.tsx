import Link from "next/link"
import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { getAdmissionConfig } from "@/lib/site-config"
import { PostUtmeCountdown } from "@/components/post-utme-countdown"
import { BreadcrumbLd } from "@/components/seo/json-ld"
import { Calendar, ArrowRight, Banknote, GraduationCap, CheckCircle2, ExternalLink, Newspaper } from "lucide-react"
import Script from "next/script"

const BASE_URL = "https://tobixfuoye.com.ng"

export const metadata: Metadata = {
  title: "FUOYE News & Updates 2026/2027 — Post-UTME, Fees, CAPS Dates",
  description:
    "Latest FUOYE updates for the 2026/2027 session: Post-UTME screening registration deadline, school fees, JAMB CAPS admission timeline and key dates. Verified and kept current by Tobix Technology.",
  keywords: [
    "FUOYE news 2026",
    "FUOYE updates 2026 2027",
    "FUOYE post UTME deadline",
    "FUOYE school fees 2026",
    "FUOYE CAPS admission date",
    "FUOYE screening registration",
    "Federal University Oye-Ekiti news",
  ],
  alternates: { canonical: `${BASE_URL}/news` },
  openGraph: {
    title: "FUOYE News & Updates 2026/2027",
    description:
      "Post-UTME deadline, school fees and JAMB CAPS dates for FUOYE 2026/2027 — verified and updated by a current FUOYE student.",
    url: `${BASE_URL}/news`,
    type: "website",
  },
  robots: { index: true, follow: true },
}

export const dynamic = "force-dynamic"

interface NewsRow {
  id: string
  slug: string
  title: string
  body: string
  created_at: string
  is_pinned: boolean
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const d = Math.floor(diff / 86_400_000)
  if (d < 1) return "today"
  if (d === 1) return "yesterday"
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" })
}

function naira(n: number) {
  return "₦" + n.toLocaleString("en-NG")
}

export default async function NewsPage() {
  const supabase = await createClient()
  const [{ data: posts }, cfg] = await Promise.all([
    supabase
      .from("talk_posts")
      .select("id, slug, title, body, created_at, is_pinned")
      .eq("is_published", true)
      .eq("category", "admission")
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(20),
    getAdmissionConfig(),
  ])

  const list = (posts ?? []) as NewsRow[]

  const keyDates = [
    {
      label: "Post-UTME / screening registration deadline",
      date: cfg.postUtmeDeadline,
      icon: <Calendar className="h-4 w-4" />,
    },
    {
      label: "JAMB CAPS admission opens",
      date: cfg.capsStartDate,
      icon: <GraduationCap className="h-4 w-4" />,
    },
    {
      label: "Admission exercise closes",
      date: cfg.capsEndDate,
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
  ]

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })

  return (
    <>
      <BreadcrumbLd
        items={[
          { name: "Home", url: BASE_URL },
          { name: "News & Updates", url: `${BASE_URL}/news` },
        ]}
      />
      <Script
        id="schema-news-itemlist"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: `FUOYE News & Updates ${cfg.academicYear}`,
            url: `${BASE_URL}/news`,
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
        {/* Hero */}
        <section className="relative px-4 md:px-12 lg:px-24 py-12 md:py-16 border-b border-white/5 overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="max-w-5xl mx-auto relative">
            <div className="flex items-center gap-3 mb-5">
              <div className="h-px w-10 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase flex items-center gap-2">
                <Newspaper className="h-3.5 w-3.5" /> FUOYE Updates · {cfg.academicYear}
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold leading-tight tracking-tight text-pretty mb-5">
              FUOYE News &amp;{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-sky-400">
                Updates
              </span>
            </h1>
            <p className="text-gray-400 text-sm md:text-base leading-relaxed max-w-2xl">
              Everything happening with FUOYE admission right now — Post-UTME deadlines, school
              fees, and the JAMB CAPS timeline. Verified and kept current by a real FUOYE student.
            </p>
          </div>
        </section>

        {/* Countdown + key facts */}
        <section className="px-4 md:px-12 lg:px-24 py-10">
          <div className="max-w-5xl mx-auto grid gap-6 md:grid-cols-2">
            <PostUtmeCountdown
              postUtmeDeadline={cfg.postUtmeDeadline}
              capsStartDate={cfg.capsStartDate}
              capsEndDate={cfg.capsEndDate}
              portalUrl={cfg.putmePortal}
            />

            {/* Quick facts */}
            <div className="bg-[#0f1929] border border-white/10 rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Banknote className="h-4 w-4 text-cyan-400" /> Key figures
              </h2>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-gray-400">Screening fee</dt>
                  <dd className="text-white font-semibold">{naira(cfg.screeningFee)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-gray-400">Minimum UTME score</dt>
                  <dd className="text-white font-semibold">{cfg.minUtmeScore}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-gray-400">School fees (new)</dt>
                  <dd className="text-white font-semibold">~{naira(cfg.schoolFeeNew)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-gray-400">School fees (returning)</dt>
                  <dd className="text-white font-semibold">~{naira(cfg.schoolFeeReturning)}</dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/admission/eligibility"
                  className="text-xs font-semibold bg-cyan-400/10 text-cyan-400 border border-cyan-400/20 px-3 py-1.5 rounded-full hover:bg-cyan-400/20 transition-colors"
                >
                  Check eligibility
                </Link>
                <Link
                  href="/admission/fees"
                  className="text-xs font-semibold bg-cyan-400/10 text-cyan-400 border border-cyan-400/20 px-3 py-1.5 rounded-full hover:bg-cyan-400/20 transition-colors"
                >
                  Fees calculator
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Key dates timeline */}
        <section className="px-4 md:px-12 lg:px-24 pb-4">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-cyan-400" /> Important dates
            </h2>
            <ol className="grid gap-3 sm:grid-cols-3">
              {keyDates.map((d) => (
                <li
                  key={d.label}
                  className="bg-[#0f1929] border border-white/10 rounded-2xl p-4 flex flex-col gap-2"
                >
                  <span className="text-cyan-400">{d.icon}</span>
                  <span className="text-white font-bold text-sm">{fmtDate(d.date)}</span>
                  <span className="text-gray-400 text-xs leading-snug">{d.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Latest updates list */}
        <section className="px-4 md:px-12 lg:px-24 py-10">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-lg font-bold mb-5 flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-cyan-400" /> Latest updates
            </h2>
            {list.length === 0 ? (
              <div className="bg-[#0f1929] border border-white/10 rounded-2xl p-12 text-center">
                <p className="text-gray-400 text-sm">No updates published yet.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {list.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/talk/${p.slug}`}
                      className="group block bg-[#0f1929] hover:bg-[#121e30] border border-white/8 hover:border-cyan-400/30 rounded-2xl p-5 transition-all"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-center gap-2">
                            {p.is_pinned && (
                              <span className="text-amber-400 bg-amber-400/10 border border-amber-400/20 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                                Important
                              </span>
                            )}
                            <span className="text-gray-600 text-xs">{timeAgo(p.created_at)}</span>
                          </div>
                          <h3 className="text-white text-base font-bold leading-snug group-hover:text-cyan-400 transition-colors text-pretty">
                            {p.title}
                          </h3>
                          <p className="text-gray-400 text-sm leading-relaxed line-clamp-2">
                            {p.body}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-gray-600 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
              <a
                href={cfg.putmePortal}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-medium"
              >
                FUOYE screening portal <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/admission"
                className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-medium"
              >
                All cut-off marks <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
