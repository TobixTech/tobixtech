import {ShareButton} from "@/components/talk/share-button"
import Link from "next/link"
import type { Metadata } from "next"
import { ArrowRight, CalendarDays, ExternalLink, GraduationCap, Newspaper } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { BreadcrumbLd } from "@/components/seo/json-ld"

const BASE_URL = "https://tobixfuoye.com.ng"
const OFFICIAL_NEWS = "https://news.fuoye.edu.ng/"
const CALENDAR_SOURCE = `${OFFICIAL_NEWS}fuoye-closes-december-16-adopts-erp-lms-for-three-week-online-teaching/`
const ADMISSIONS_PORTAL = "https://casaps.fuoye.edu.ng/"
const CUT_OFF_SOURCE = "https://fuoye.edu.ng/programme-minimum-entry-score-for-2026-2027-admission/"
const LMS_PORTAL = "https://erp.fuoye.edu.ng/"
const RESUMPTION_DAY = "2027-02-09"
const ARCHIVE_BEFORE = "2026-11-26T00:00:00+01:00"

export const metadata: Metadata = {
  title: "FUOYE News & School Updates 2026/2027",
  description: "Find official-source FUOYE academic calendar updates, resumption dates, online class notices and admissions information for 2026/2027.",
  alternates: { canonical: `${BASE_URL}/news` },
  openGraph: {
    title: "FUOYE News & School Updates 2026/2027",
    description: "Key campus dates, learning notices and admissions updates, with links to official FUOYE sources.",
    url: `${BASE_URL}/news`,
    type: "website",
  },
}

export const dynamic = "force-dynamic"

interface NewsRow {
  id: string
  slug: string
  title: string
  created_at: string
}

const displayDate = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric",
})
const isoLagosDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit",
})
const officialLink = "inline-flex min-h-11 items-center gap-2 rounded-lg font-semibold text-cyan-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-cyan-600 dark:text-cyan-300"
const calendarDates = [
  { label: "Campus closes", start: "2026-12-16", text: "16 December 2026" },
  { label: "Online classes", start: "2027-01-18", end: "2027-02-08", text: "18 January to 8 February 2027" },
  { label: "In-person classes resume", start: RESUMPTION_DAY, text: "9 February 2027" },
]

function PostList({ posts }: { posts: NewsRow[] }) {
  return (
    <ul className="divide-y divide-border">
      {posts.map((post) => (
        <li key={post.id}>
          <Link href={`/talk/${encodeURIComponent(post.slug)}`} className="group flex min-h-14 items-center justify-between gap-3 py-3.5 hover:text-cyan-800 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-cyan-600 dark:hover:text-cyan-300">
            <span className="min-w-0">
              <time dateTime={post.created_at} className="block text-xs text-muted-foreground">
                {displayDate.format(new Date(post.created_at))}
              </time>
              <span className="block break-words font-semibold group-hover:underline">{post.title}</span>
            </span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function CalendarNotice({ current }: { current: boolean }) {
  return (
    <article id="academic-calendar" className="space-y-5 rounded-2xl border border-cyan-300/70 bg-cyan-50/70 p-5 sm:p-7 dark:border-cyan-800 dark:bg-cyan-950/30">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-100 px-3 py-1.5 text-cyan-950 dark:bg-cyan-900 dark:text-cyan-100">
          <CalendarDays className="size-3.5" aria-hidden="true" /> {current ? "Pinned · Academic calendar" : "Past · Academic calendar"}
        </span>
        <time dateTime="2026-11-26" className="text-muted-foreground">26 November 2026</time>
      </div>
      <div>
        <h2 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">December break, online classes and return to campus</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          FUOYE will use its official learning platform for the three-week online teaching period.
        </p>
      </div>
      <dl className="grid gap-2 sm:grid-cols-3">
        {calendarDates.map(({ label, start, end, text }) => (
          <div key={start} className="rounded-xl border border-border bg-background/80 p-3.5">
            <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-sm font-bold">
              {end ? <><time dateTime={start}>18 January</time>{" to "}<time dateTime={end}>8 February 2027</time></> : <time dateTime={start}>{text}</time>}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-x-5 gap-y-1">
        <a href={CALENDAR_SOURCE} className={officialLink}>Read the official notice <ExternalLink className="size-4" aria-hidden="true" /></a>
        <a href={LMS_PORTAL} className={officialLink}>Open the FUOYE learning portal <ExternalLink className="size-4" aria-hidden="true" /></a>
      </div>
    </article>
  )
}

export default async function NewsPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("talk_posts")
    .select("id, slug, title, created_at")
    .eq("is_published", true)
    .in("category", ["admission", "admissions", "campus"])
    .not("slug", "is", null)
    .order("created_at", { ascending: false })
    .limit(30)

  const posts = (data ?? []) as NewsRow[]
  const recent = posts.filter((post) => Date.parse(post.created_at) >= Date.parse(ARCHIVE_BEFORE))
  const archive = posts.filter((post) => Date.parse(post.created_at) < Date.parse(ARCHIVE_BEFORE))
  const calendarIsCurrent = isoLagosDate.format(new Date()) <= RESUMPTION_DAY

  return (
    <>
      <BreadcrumbLd items={[{ name: "Home", url: BASE_URL }, { name: "School Updates", url: `${BASE_URL}/news` }]} />
      <div className="min-h-screen bg-background text-foreground">
        <div className="mx-auto max-w-5xl space-y-7 px-4 pb-16 pt-8 sm:space-y-9 sm:px-8 sm:pt-12">
          <header>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-cyan-800 dark:text-cyan-300">
              <Newspaper className="size-4" aria-hidden="true" /> TobixFuoye · 2026/2027
            </p>
            <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">FUOYE News &amp; School Updates</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Campus dates, online classes and admissions notices, with links to the university sources.
              TobixFuoye is an independent student hub, not the university.
            </p>
            <div className="mt-3"><ShareButton title="FUOYE News & School Updates" url="https://tobixfuoye.com.ng/news" label="Share campus news"/></div>
          </header>

          {calendarIsCurrent && <CalendarNotice current />}

          <section aria-labelledby="latest-updates" className="space-y-3">
            <h2 id="latest-updates" className="text-xl font-bold tracking-tight">Latest updates</h2>
            <article id="part-time-admission" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground">
                <GraduationCap className="size-4 text-cyan-700 dark:text-cyan-300" aria-hidden="true" />
                Admissions <span aria-hidden="true">·</span> <time dateTime="2026-12-04">4 December 2026</time>
              </p>
              <h3 className="mt-2 text-lg font-bold">FUOYE part-time admission results released</h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                FUOYE’s admissions portal lists the release as of 4 December. If you applied, open the official portal,
                select Admission Status and follow the part-time instructions.
              </p>
              <a href={ADMISSIONS_PORTAL} className={officialLink + " mt-2"}>Check admission status on CASAPS <ExternalLink className="size-4" aria-hidden="true" /></a>
            </article>
          </section>

          {recent.length > 0 && (
            <section aria-labelledby="community-updates" className="rounded-2xl border border-border bg-card px-5 pt-4 sm:px-6">
              <h2 id="community-updates" className="text-lg font-bold">Recent posts from Tobix Talk</h2>
              <PostList posts={recent} />
            </section>
          )}

          <section aria-labelledby="official-quick-links" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 id="official-quick-links" className="text-lg font-bold">Official links</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Check your programme’s fees and cut-off directly with FUOYE before paying or applying.
            </p>
            <div className="mt-2 flex flex-col items-start gap-x-5 sm:flex-row sm:flex-wrap">
              <a href={ADMISSIONS_PORTAL} className={officialLink}>Admissions &amp; payments <ExternalLink className="size-4" aria-hidden="true" /></a>
              <a href={CUT_OFF_SOURCE} className={officialLink}>Programme cut-offs <ExternalLink className="size-4" aria-hidden="true" /></a>
              <a href={OFFICIAL_NEWS} className={officialLink}>FUOYE news desk <ExternalLink className="size-4" aria-hidden="true" /></a>
            </div>
          </section>

          <section aria-labelledby="updates-archive" className="space-y-3">
            <h2 id="updates-archive" className="text-xl font-bold tracking-tight">Archive</h2>
            {!calendarIsCurrent && <CalendarNotice current={false} />}
            <details className="rounded-2xl border border-border bg-card px-5 sm:px-6">
              <summary className="min-h-12 cursor-pointer py-3.5 font-semibold focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-cyan-600">Older admissions and campus posts</summary>
              <p className="pb-2 text-sm text-muted-foreground">These are kept for reference. Dates, fees and requirements in older posts may no longer apply.</p>
              {archive.length > 0 ? <PostList posts={archive} /> : (
                <p className="pb-3 text-sm text-muted-foreground">{error ? "Older posts couldn’t load right now." : "There are no older posts to show."}</p>
              )}
            </details>
          </section>
        </div>
      </div>
    </>
  )
}
