"use client"

import { suggestProfileName } from "@/lib/profile-display-name"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

export type LearningSummary = {
  submitted: number
  lastSubmission: string | null
  lastCbtStart: string | null
  guideOpens: number
  lastGuideOpen: string | null
  lastTalk: string | null
  talkActions: number
  cbtComplete: boolean
  guideComplete: boolean
  talkComplete: boolean
  sharing: { shares: number; visitors: number; newProfiles: number; links: number } | null
}

export type Profile = {
  id: string
  registered: boolean
  name: string | null
  email: string | null
  whatsapp: string | null
  level: string | null
  faculty: string | null
  first_seen_at: string | null
  last_seen_at: string | null
  email_collected_at: string | null
  email_source: string | null
  engagement_score: number | null
  page_views: number | null
  ai_conversations: number | null
  activity: LearningSummary
}

const button = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-40"
const field = "mt-1 w-full min-h-11 min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-cyan-300"
const formatter = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })
const time = (s: string | null) => s ? Date.parse(s) || 0 : 0
const showCount = (n: number, complete: boolean) => complete ? n : n ? `${n}+` : "—"
const perPage = 20
const sourceName = (profile: Profile) => profile.email_source?.trim() || "Unknown source"
const displayName = (profile: Profile) => profile.name?.trim() || suggestProfileName(profile.email) || "Student profile"

function ActivityDate({ value, fallback = "Not recorded" }: { value: string | null; fallback?: string }) {
  return value && time(value) ? <time dateTime={value}>{formatter.format(time(value))}</time> : <>{fallback}</>
}

function latest(p: Profile) {
  const candidates: [string, string | null][] = [
    ["Submitted CBT", p.activity.lastSubmission],
    ["Opened study guide", p.activity.lastGuideOpen],
    ["Started CBT", p.activity.lastCbtStart],
    ["Talk activity", p.activity.lastTalk],
    ["Profile seen", p.last_seen_at],
  ]
  return candidates.sort((a, b) => time(b[1]) - time(a[1]))[0]
}

function Stat({ title, count, when, available = true }: { title: string; count: number; when: string | null; available?: boolean }) {
  return <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 sm:p-3">
    <dt className="text-xs font-medium text-slate-300">{title}</dt>
    <dd className="mt-0.5 text-lg font-semibold tabular-nums text-cyan-100">{showCount(count, available)}</dd>
    <dd className="mt-0.5 break-words text-xs leading-relaxed text-slate-400"><ActivityDate value={when} fallback={available ? "None in last 30 days" : "Data incomplete"} /></dd>
  </div>
}

export function UserProfilesAdmin({ initialProfiles }: { initialProfiles: Profile[] }) {
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const [view, setView] = useState<"activity" | "email">("activity")
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("all")
  const [level, setLevel] = useState("")
  const [sort, setSort] = useState("recent")
  const [page, setPage] = useState(0)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [compose, setCompose] = useState<string | null>(null)
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [review, setReview] = useState(false)
  const [sending, setSending] = useState(false)
  const [mailResult, setMailResult] = useState<{ id: string; text: string } | null>(null)

  const emailProfiles = useMemo(() => initialProfiles.filter(p => Boolean(p.email?.trim())), [initialProfiles])
  const directoryStats = useMemo(() => {
    const sources = new Map<string, number>()
    for (const p of emailProfiles) sources.set(sourceName(p), 1 + (sources.get(sourceName(p)) ?? 0))
    return {
      sources: [...sources.entries()].sort((a, b) => b[1] - a[1]),
      registered: initialProfiles.filter(p => p.registered).length,
      levels: [...new Set(initialProfiles.flatMap(p => p.level ? [p.level] : []))].sort((a, b) => a.localeCompare(b, "en", { numeric: true })),
    }
  }, [emailProfiles, initialProfiles])

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase()
    const population = view === "email" ? emailProfiles : initialProfiles
    return population.filter(p => {
      if (view === "email" && filter !== "all" && sourceName(p) !== filter) return false
      if (view === "activity") {
        if (level && p.level !== level) return false
        if (filter === "registered" && !p.registered) return false
        if (filter === "unlinked" && p.registered) return false
        if (filter === "submitted" && !p.activity.submitted) return false
        if (filter === "guides" && !p.activity.guideOpens) return false
        if (filter === "engaged" && (p.engagement_score ?? 0) < 10) return false
      }
      return !q || [displayName(p), p.email, p.faculty, p.level].some(value => value?.toLowerCase().includes(q))
    }).sort((a, b) => {
      if (sort === "name") return displayName(a).localeCompare(displayName(b))
      if (sort === "submitted") return b.activity.submitted - a.activity.submitted || time(b.activity.lastSubmission) - time(a.activity.lastSubmission)
      if (sort === "guides") return b.activity.guideOpens - a.activity.guideOpens || time(b.activity.lastGuideOpen) - time(a.activity.lastGuideOpen)
      if (view === "email") return time(b.email_collected_at) - time(a.email_collected_at)
      return time(latest(b)[1]) - time(latest(a)[1])
    })
  }, [emailProfiles, filter, initialProfiles, level, search, sort, view])

  const visible = matches.slice(page * perPage, (page + 1) * perPage)
  const partial = initialProfiles.some(p => !p.activity.cbtComplete || !p.activity.guideComplete || !p.activity.talkComplete)

  function changeView(next: typeof view) {
    if (next === view || sending) return
    setView(next)
    setSearch("")
    setFilter("all")
    setSort("recent")
    setLevel("")
    setPage(0)
    setExpanded(null)
    setCompose(null)
    setReview(false)
    setSubject("")
    setBody("")
  }

  function openCompose(id: string) {
    if (sending) return
    setCompose(compose === id ? null : id)
    setReview(false)
    setSubject("")
    setBody("")
    setMailResult(null)
  }

  async function sendEmail(p: Profile) {
    if (!p.email || compose !== p.id || !subject.trim() || !body.trim() || !review || sending) return
    setSending(true)
    setMailResult(null)
    setReview(false)
    try {
      const res = await fetch("/api/admin/email/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "custom", emails: [p.email], subject: subject.trim(), body: body.trim() }),
      })
      const result = await res.json().catch(() => null)
      if (res.ok && result?.ok === true && result?.sent === 1) {
        setMailResult({ id: p.id, text: "The provider accepted the email. Delivery is not confirmed." })
        setCompose(null)
        setSubject("")
        setBody("")
      } else {
        setMailResult({ id: p.id, text: typeof result?.error === "string" ? result.error : "The email service did not confirm acceptance. Check send records before retrying." })
      }
    } catch {
      setMailResult({ id: p.id, text: "Send status is unknown. Check send records before retrying." })
    } finally {
      setSending(false)
    }
  }

  return <div className="space-y-4">
    <nav aria-label="Users workspace" className="flex flex-wrap gap-2">
      <button type="button" className={button + (view === "activity" ? " border-cyan-500 bg-cyan-500/15 text-cyan-100" : "")} aria-pressed={view === "activity"} disabled={sending} onClick={() => changeView("activity")}>User activity</button>
      <button type="button" className={button + (view === "email" ? " border-cyan-500 bg-cyan-500/15 text-cyan-100" : "")} aria-pressed={view === "email"} disabled={sending} onClick={() => changeView("email")}>Email collection</button>
    </nav>
    {view === "activity" ? <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">All profiles <span className="text-cyan-200">{initialProfiles.length}</span></h2>
          <p className="mt-1 text-sm text-slate-400">{directoryStats.registered} with linked sign-in · {initialProfiles.length - directoryStats.registered} without linked sign-in</p>
        </div>
        <button type="button" className={button} disabled={refreshing} onClick={() => startRefresh(() => router.refresh())}>{refreshing ? "Refreshing activity…" : "Refresh activity"}</button>
      </div>
      <p className="text-sm leading-relaxed text-slate-400">Learning counts cover the last 30 days. CBT counts include submitted attempts at any score. Signed-in guide opens count once per guide per day, not as completed reading. Dates use Nigeria time.</p>
      {partial && <p role="status" className="rounded-lg border border-amber-900 bg-amber-950/40 p-3 text-sm text-amber-200">Some activity records are unavailable; a dash or + marks incomplete counts.</p>}
    </> : <>
      <h2 className="text-lg font-semibold">Email collection <span className="text-cyan-200">{emailProfiles.length}</span></h2>
      <p className="text-sm text-slate-400">Collected addresses are not necessarily subscribed. Existing email preferences are checked by the sending service.</p>
      {directoryStats.sources.length > 0 && <details className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm"><summary className="cursor-pointer py-1 font-medium text-cyan-100">Collection sources</summary><ul className="mt-2 flex flex-wrap gap-2">{directoryStats.sources.map(([source, count]) => <li key={source} className="max-w-full break-words rounded-lg bg-slate-800 px-2.5 py-1 text-slate-200">{source}: {count}</li>)}</ul></details>}
    </>}
    <section aria-label="Directory filters" className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 text-sm text-slate-300 sm:grid-cols-2 lg:grid-cols-4">
      <label>Search<input type="search" className={field} value={search} onChange={e => { setSearch(e.target.value); setPage(0) }} placeholder="Name, email, faculty or level" /></label>
      <label>{view === "activity" ? "Show profiles" : "Collection source"}<select className={field} value={filter} onChange={e => { setFilter(e.target.value); setPage(0) }}>
        {view === "activity" ? <>
          <option value="all">All profiles</option><option value="registered">Linked sign-in</option><option value="unlinked">No linked sign-in</option><option value="submitted">Submitted CBT</option><option value="guides">Opened study guide</option><option value="engaged">Engagement score 10+</option>
        </> : <><option value="all">All sources</option>{directoryStats.sources.map(([source]) => <option key={source} value={source}>{source}</option>)}</>}
      </select></label>
      {view === "activity" && <label>Level<select className={field} value={level} onChange={e => { setLevel(e.target.value); setPage(0) }}><option value="">All levels</option>{directoryStats.levels.map(value => <option key={value} value={value}>{value}</option>)}</select></label>}
      <label>Sort by<select className={field} value={sort} onChange={e => { setSort(e.target.value); setPage(0) }}>
        <option value="recent">{view === "activity" ? "Last recorded activity" : "Recently collected"}</option><option value="name">Name A–Z</option>
        {view === "activity" && <><option value="submitted">Most CBT submissions</option><option value="guides">Most guide opens</option></>}
      </select></label>
    </section>
    <p aria-live="polite" className="text-sm text-slate-400">{matches.length ? `Showing ${page * perPage + 1}–${Math.min((page + 1) * perPage, matches.length)} of ${matches.length}` : "No profiles match these filters."}</p>
    <ul className="space-y-2">
      {visible.map(p => {
        const [lastLabel, lastDate] = latest(p)
        const whatsapp = p.whatsapp?.replace(/\D/g, "")
        return <li key={p.id} className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/70 p-3 sm:p-4">
          {view === "activity" ? <>
            <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(12rem,1.1fr)_minmax(22rem,2fr)_auto] lg:items-center">
              <div className="min-w-0">
                <h3 className="break-words font-semibold">{displayName(p)}</h3>
                {!p.name?.trim() && suggestProfileName(p.email) && <p className="text-xs text-slate-400">Name suggested from email</p>}
                <p className="mt-0.5 break-words text-xs text-slate-400">{[p.level, p.faculty].filter(Boolean).join(" · ")}</p>
                <p className="text-xs text-slate-400">{p.registered ? "Linked sign-in" : "No linked sign-in"}</p>
              </div>
              <dl className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="col-span-2 min-w-0 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 sm:col-span-1 sm:p-3">
                  <dt className="text-xs font-medium text-slate-300">Latest recorded activity</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-cyan-100">{time(lastDate) ? lastLabel : "No record"}</dd>
                  <dd className="mt-0.5 break-words text-xs leading-relaxed text-slate-400"><ActivityDate value={lastDate} /></dd>
                </div>
                <Stat title="CBTs submitted" count={p.activity.submitted} when={p.activity.lastSubmission} available={p.activity.cbtComplete} />
                <Stat title="Study guide opens" count={p.activity.guideOpens} when={p.activity.lastGuideOpen} available={p.activity.guideComplete} />
              </dl>
              <button type="button" className={button + " justify-self-start"} aria-expanded={expanded === p.id} aria-controls={`detail-${p.id}`} onClick={() => setExpanded(expanded === p.id ? null : p.id)}>{expanded === p.id ? "Hide details" : "Quick view"}</button>
            </div>
            {expanded === p.id && <div id={`detail-${p.id}`} className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <dl className="grid gap-3 text-sm text-slate-200 sm:grid-cols-2 lg:grid-cols-3">
                <div><dt className="text-xs text-slate-400">First seen</dt><dd><ActivityDate value={p.first_seen_at} /></dd></div>
                <div><dt className="text-xs text-slate-400">Latest CBT start (30 days)</dt><dd><ActivityDate value={p.activity.lastCbtStart} fallback={p.activity.cbtComplete ? "None recorded" : "Data incomplete"} /></dd></div>
                <div><dt className="text-xs text-slate-400">Talk likes, comments and other recorded actions (30 days)</dt><dd>{p.registered ? <>{showCount(p.activity.talkActions, p.activity.talkComplete)} · <ActivityDate value={p.activity.lastTalk} /></> : "No linked account"}</dd></div>
                <div><dt className="text-xs text-slate-400">Site engagement</dt><dd>Score {p.engagement_score ?? "—"} · {p.page_views ?? 0} page views · {p.ai_conversations ?? 0} AI conversations</dd></div>
                <div><dt className="text-xs text-slate-400">Attributed exam shares</dt><dd>{p.activity.sharing ? `${p.activity.sharing.links} links · ${p.activity.sharing.shares} shares · ${p.activity.sharing.visitors} visitors · ${p.activity.sharing.newProfiles} new profiles` : "Data incomplete"}</dd></div>
              </dl>
              <Link className={button + " mt-3 text-cyan-200"} href={`/admin/profiles/${encodeURIComponent(p.id)}`}>Open full activity history</Link>
            </div>}
          </> : <>
            <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0"><h3 className="break-words font-semibold">{displayName(p)}</h3><p className="mt-0.5 break-all text-sm text-slate-300">{p.email}</p></div>
              <div className="text-sm text-slate-300"><p className="break-words">{sourceName(p)}</p><p className="mt-0.5 text-xs text-slate-400"><ActivityDate value={p.email_collected_at} /></p></div>
              <div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={sending} aria-expanded={compose === p.id} onClick={() => openCompose(p.id)}>{compose === p.id ? "Close compose" : "Compose email"}</button>
                {whatsapp && <a className={button} href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}</div>
            </div>
            {compose === p.id && <div className="mt-3 grid gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm">
              <p className="break-all text-slate-300">To: {p.email}</p>
              {review ? <div className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 p-3">
                <p className="break-words font-semibold">{subject.trim()}</p><p className="mt-2 whitespace-pre-wrap break-words text-slate-300">{body.trim()}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={button} onClick={() => setReview(false)}>Edit</button>
                  <button type="button" className={button + " border-cyan-500 text-cyan-100"} onClick={() => void sendEmail(p)}>Confirm send</button>
                </div>
              </div> : <>
                <label>Subject<input className={field} value={subject} disabled={sending} onChange={e => setSubject(e.target.value)} /></label>
                <label>Message<textarea className={field + " min-h-24 py-2"} rows={4} maxLength={10000} value={body} disabled={sending} onChange={e => setBody(e.target.value)} /></label>
                <button type="button" className={button + " justify-self-start text-cyan-100"} disabled={sending || !subject.trim() || !body.trim()} onClick={() => setReview(true)}>{sending ? "Sending…" : "Review email"}</button>
              </>}
            </div>}
            {mailResult?.id === p.id && <p role="status" className="mt-2 text-sm text-slate-300">{mailResult.text}</p>}
          </>}
        </li>
      })}
    </ul>
    {matches.length > perPage && <nav aria-label="Profile list pages" className="flex flex-wrap items-center gap-2">
      <button type="button" className={button} disabled={!page || sending} onClick={() => setPage(page - 1)}>Previous</button>
      <span className="px-1 text-sm text-slate-300">Page {page + 1} of {Math.ceil(matches.length / perPage)}</span>
      <button type="button" className={button} disabled={(page + 1) * perPage >= matches.length || sending} onClick={() => setPage(page + 1)}>Next</button>
    </nav>}
  </div>
}
