import Link from "next/link"
import { FINAL_CBT_STATUSES, isFinalCbtSubmission } from "@/lib/final-cbt-submission"
import { suggestProfileName } from "@/lib/profile-display-name"
import { notFound, redirect } from "next/navigation"
import { verifyAdminSession } from "@/lib/admin-auth"
import { createServiceClient } from "@/lib/supabase/service"

export const dynamic = "force-dynamic"

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const formatLagos = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })
const activityLabels: Record<string, string> = {
  post_like: "Liked a Talk post",
  post_unlike: "Removed a like from a Talk post",
  comment_like: "Liked a Talk comment",
  comment_unlike: "Removed a like from a Talk comment",
  comment_posted: "Posted a Talk comment",
}
const examLabels: Record<string, string> = {
  in_progress: "Started CBT",
  submitted: "Submitted CBT",
  failed: "Submitted CBT · Below pass mark",
  expired: "CBT attempt expired",
}
const filters = [
  { value: "all", label: "All" },
  { value: "study", label: "Study" },
  { value: "cbt", label: "CBT" },
  { value: "talk", label: "Talk" },
] as const
type Filter = (typeof filters)[number]["value"]
type Activity = { key: string; kind: Exclude<Filter, "all">; title: string; summary: string; at: string | null }
type ResourceActivity = { key: string; title: string; type: string; count: number; latest: string | null }

function timestamp(value: string | null | undefined) {
  return value ? Date.parse(value) : Number.NaN
}

function DateTime({ value, fallback = "Time not recorded" }: { value?: string | null; fallback?: string }) {
  const parsed = timestamp(value)
  return Number.isFinite(parsed) && value
    ? <time dateTime={value}>{formatLagos.format(parsed)}</time>
    : <span>{fallback}</span>
}

function grade(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100 ? `${Math.round(value)}%` : null
}

function usedTime(value: number | null | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null
  const seconds = Math.floor(value)
  if (seconds < 60) return `${seconds}s`
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return hours ? `${hours}h ${minutes}m` : `${minutes}m ${seconds % 60}s`
}

function textWithCourse(entry?: { course_code?: string | null; title?: string | null }) {
  const title = entry?.title?.trim()
  const code = entry?.course_code?.trim()
  if (!title) return code
  return code && !title.toUpperCase().startsWith(code.toUpperCase()) ? `${code} · ${title}` : title
}

function Count({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-950/60 p-3 sm:p-4">
    <dt className="text-sm font-medium text-slate-300">{label}</dt>
    <dd className={typeof value === "number" ? "mt-1 text-2xl font-semibold tabular-nums text-white" : "mt-1 break-words text-base font-semibold text-slate-100"}>{value}</dd>
    {detail && <dd className="mt-1 text-xs leading-relaxed text-slate-400">{detail}</dd>}
  </div>
}

export default async function UserActivityPage({ params, searchParams }: {
  params: Promise<{ id: string }>
  searchParams?: Promise<{ activity?: string | string[] }>
}) {
  if (!(await verifyAdminSession()).valid) redirect("/admin")
  const { id } = await params
  if (!uuid.test(id)) notFound()
  const selected = (await searchParams)?.activity
  const filter: Filter = selected === "study" || selected === "cbt" || selected === "talk" ? selected : "all"

  const db = createServiceClient()
  const { data: profile, error } = await db.from("user_profiles").select("name,email,level,faculty,auth_user_id,last_seen_at").eq("id", id).maybeSingle()
  if (error) throw new Error("Unable to load the user activity profile.")
  if (!profile) notFound()

  const [attempts, submissions, views, community] = await Promise.all([
    db.from("exam_attempts").select("id,exam_id,status,percentage,started_at,submitted_at", { count: "exact" })
      .eq("profile_id", id).order("started_at", { ascending: false }).limit(30),
    db.from("exam_attempts").select("exam_id,percentage,submitted_at,time_used_seconds", { count: "exact" })
      .eq("profile_id", id).in("status", [...FINAL_CBT_STATUSES]).not("submitted_at", "is", null).order("submitted_at", { ascending: false, nullsFirst: false }).limit(1),
    db.from("study_guide_open_events").select("id,resource_id,viewed_at", { count: "exact" })
      .eq("profile_id", id).order("viewed_at", { ascending: false }).limit(30),
    profile.auth_user_id
      ? db.from("profile_community_activity").select("id,action,created_at", { count: "exact" })
        .eq("auth_user_id", profile.auth_user_id).order("created_at", { ascending: false }).limit(30)
      : Promise.resolve(null),
  ])
  const recentAttempts = attempts.data ?? []
  const latestSubmission = submissions.data?.[0]
  const recentViews = views.data ?? []
  const examIds = [...new Set([...recentAttempts.map(a => a.exam_id), latestSubmission?.exam_id].filter((v): v is string => Boolean(v)))]
  const resourceIds = [...new Set(recentViews.map(a => a.resource_id).filter(Boolean))]
  const [examNames, resourceNames] = await Promise.all([
    examIds.length ? db.from("practice_exams").select("id,course_code,title").in("id", examIds) : Promise.resolve({ data: [], error: null }),
    resourceIds.length ? db.from("student_resources").select("id,course_code,title,file_type").in("id", resourceIds) : Promise.resolve({ data: [], error: null }),
  ])
  const examById = new Map((examNames.data ?? []).map(x => [x.id, x] as const))
  const resourceById = new Map((resourceNames.data ?? []).map(x => [x.id, x] as const))
  const resourceGroups = new Map<string, ResourceActivity>()
  for (const view of recentViews) {
    if (!view.resource_id) continue
    const record = resourceGroups.get(view.resource_id)
    const resource = resourceById.get(view.resource_id)
    if (record) {
      record.count += 1
      const previous = timestamp(record.latest)
      const current = timestamp(view.viewed_at)
      if (Number.isFinite(current) && (!Number.isFinite(previous) || current > previous)) record.latest = view.viewed_at
    } else {
      resourceGroups.set(view.resource_id, {
        key: view.resource_id, title: textWithCourse(resource) || "Untitled study resource",
        type: resource?.file_type === "study_guide" ? "Study guide" : resource?.file_type === "pdf" ? "PDF" : "Study resource",
        count: 1, latest: view.viewed_at,
      })
    }
  }
  const recentResources = [...resourceGroups.values()].slice(0, 6)
  const activity: Activity[] = [
    ...recentAttempts.map((a): Activity => ({
      key: "exam-" + a.id, kind: "cbt", title: examLabels[a.status] ?? "CBT attempt",
      summary: [textWithCourse(examById.get(a.exam_id)) || "Exam practice", isFinalCbtSubmission(a.status, a.submitted_at) ? grade(a.percentage) : null].filter(Boolean).join(" · "),
      at: a.submitted_at ?? a.started_at,
    })),
    ...recentViews.map((a): Activity => ({
      key: "guide-" + a.id, kind: "study", title: "Opened a study resource",
      summary: textWithCourse(resourceById.get(a.resource_id)) || "Study Library", at: a.viewed_at,
    })),
    ...(community?.data ?? []).map((a): Activity => ({
      key: "talk-" + a.id, kind: "talk", title: activityLabels[a.action] ?? "Community activity",
      summary: "Recorded while signed in", at: a.created_at,
    })),
  ].filter(a => Number.isFinite(timestamp(a.at)) && (filter === "all" || a.kind === filter))
    .sort((a, b) => timestamp(b.at) - timestamp(a.at)).slice(0, 45)
  const hadIncompleteData = Boolean(attempts.error || submissions.error || views.error || community?.error || examNames.error || resourceNames.error)
  const suggestedName = profile.name?.trim() ? null : suggestProfileName(profile.email)
  const name = profile.name?.trim() || suggestedName || "Student profile"
  const submissionTime = usedTime(latestSubmission?.time_used_seconds)
  const submissionGrade = grade(latestSubmission?.percentage)

  return <main className="min-h-screen bg-slate-950 text-slate-100">
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-8 sm:py-8">
      <Link href="/admin/profiles" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 px-3 text-sm font-medium text-cyan-200 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
        <span aria-hidden="true">←</span> Back to profiles
      </Link>
      <header className="relative isolate overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-cyan-400/70 via-sky-500/40 to-transparent" aria-hidden="true" />
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Student profile · Admin only</p>
        <h1 className="mt-2 break-words text-2xl font-bold tracking-tight sm:text-3xl">{name}</h1>
        {suggestedName && <p className="mt-1 text-xs text-slate-400">Name suggested from email</p>}
        <p className="mt-2 break-words text-sm text-slate-300">{[profile.level, profile.faculty].filter(Boolean).join(" · ") || "No level or faculty recorded"}</p>
        <p className="mt-3 text-xs text-slate-400">Last seen: <DateTime value={profile.last_seen_at} fallback="Not recorded" /> · Nigeria time</p>
      </header>

      {hadIncompleteData && <p role="status" className="rounded-xl border border-amber-700/60 bg-amber-950/25 p-3 text-sm text-amber-200">Some activity could not be loaded. Unavailable counts are not shown as zero.</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="study-heading" className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-cyan-300">Study Library</p>
          <h2 id="study-heading" className="mt-1 text-xl font-semibold tracking-tight">Reading activity</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">Signed-in opens count once per guide per day. This does not measure reading time or completion.</p>
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">
            <Count label="Resource opens" value={views.error ? "Unavailable" : (views.count ?? "Unavailable")} detail="Total recorded views" />
            <Count label="Recent resources" value={views.error ? "Unavailable" : resourceGroups.size} detail="Distinct in the latest 30 view records" />
          </dl>
          {!views.error && recentResources.length > 0 && <div className="mt-4">
            <h3 className="text-sm font-semibold text-slate-200">Recently opened</h3>
            <ul className="mt-2 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/50">
              {recentResources.map(resource => <li key={resource.key} className="min-w-0 px-3 py-2.5">
                <p className="break-words text-sm font-medium text-slate-100">{resource.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{resource.type} · {resource.count} {resource.count === 1 ? "open" : "opens"} in recent records</p>
                <p className="mt-1 text-xs text-slate-400">Last opened: <DateTime value={resource.latest} /></p>
              </li>)}
            </ul>
            {resourceGroups.size > recentResources.length && <p className="mt-2 text-xs text-slate-400">Showing the latest {recentResources.length} of {resourceGroups.size} recent resources.</p>}
          </div>}
          {!views.error && recentResources.length === 0 && <p className="mt-4 rounded-xl border border-dashed border-slate-700 p-3 text-sm text-slate-400">No recent resource opens recorded.</p>}
        </section>

        <section aria-labelledby="cbt-heading" className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-300">Exam practice</p>
          <h2 id="cbt-heading" className="mt-1 text-xl font-semibold tracking-tight">CBT activity</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">Attempts include sessions that were started but not submitted.</p>
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">
            <Count label="Total attempts" value={attempts.error ? "Unavailable" : (attempts.count ?? "Unavailable")} />
            <Count label="Submitted" value={submissions.error ? "Unavailable" : (submissions.count ?? "Unavailable")} />
          </dl>
          {latestSubmission ? <div className="mt-4 min-w-0 rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-300">Latest recorded submission</p>
            <p className="mt-1 break-words text-sm font-semibold text-slate-100">{textWithCourse(examById.get(latestSubmission.exam_id)) || "Exam practice"}</p>
            <p className="mt-1 text-xs text-slate-400"><DateTime value={latestSubmission.submitted_at} /></p>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              <div><dt className="text-xs text-slate-400">Score</dt><dd className="mt-1 font-semibold text-slate-100">{submissionGrade ?? "Not recorded"}</dd></div>
              <div><dt className="text-xs text-slate-400">Recorded attempt time</dt><dd className="mt-1 font-semibold text-slate-100">{submissionTime ?? "Not recorded"}</dd></div>
            </dl>
          </div> : !submissions.error && <p className="mt-4 rounded-xl border border-dashed border-slate-700 p-3 text-sm text-slate-400">No submitted CBT recorded.</p>}
        </section>
      </div>

      <section id="activity" aria-labelledby="activity-heading" className="scroll-mt-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="activity-heading" className="text-xl font-semibold tracking-tight">Recent activity</h2>
            <p className="mt-1 text-sm text-slate-400">Newest recorded events first, in Nigeria time.</p>
          </div>
          <p className="rounded-full border border-slate-700 px-2.5 py-1 text-xs text-slate-300">
            Talk actions: {!community ? "Not linked" : community.error ? "Unavailable" : (community.count ?? "Unavailable")}
          </p>
        </div>
        <nav aria-label="Filter recent activity" className="mt-3 flex flex-wrap gap-2">
          {filters.map(item => <Link key={item.value}
            href={item.value === "all" ? `/admin/profiles/${id}#activity` : `/admin/profiles/${id}?activity=${item.value}#activity`}
            aria-current={filter === item.value ? "true" : undefined}
            className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${filter === item.value ? "border-cyan-500/60 bg-cyan-950 text-cyan-100" : "border-slate-700 text-slate-200 hover:bg-slate-800"}`}>
            {item.label}
          </Link>)}
        </nav>
        {activity.length ? <ol className="mt-3 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/50">
          {activity.map(item => <li key={item.key} className="grid min-w-0 gap-y-1 px-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-4 sm:px-4">
            <div className="min-w-0"><p className="break-words text-sm font-semibold text-slate-100">{item.title}</p><p className="mt-1 break-words text-sm text-slate-300">{item.summary}</p></div>
            <p className="text-xs text-slate-400 sm:text-right"><DateTime value={item.at} /></p>
          </li>)}
        </ol> : <p className="mt-3 rounded-xl border border-dashed border-slate-700 p-3 text-sm text-slate-400">
          {hadIncompleteData ? "No available events in this view. Some activity may be missing." : "No recorded events in this view."}
        </p>}
        <p className="mt-3 text-xs leading-relaxed text-slate-400">Recent events are limited to the latest 30 records per category. Talk shows signed-in recorded actions only. Private messages and comment text are not shown.</p>
      </section>
    </div>
  </main>
}
