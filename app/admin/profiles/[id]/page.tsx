import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { verifyAdminSession } from "@/lib/admin-auth"
import { createServiceClient } from "@/lib/supabase/service"

export const dynamic = "force-dynamic"

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const formatDate = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })
const activityLabels: Record<string, string> = {
  post_like: "Liked a Talk post",
  post_unlike: "Removed a like from a Talk post",
  comment_like: "Liked a Talk comment",
  comment_unlike: "Removed a like from a Talk comment",
  comment_posted: "Posted a Talk comment",
}
const examLabels: Record<string,string> = { in_progress: "Started CBT", submitted: "Submitted CBT", failed: "Attempt recorded as failed", expired: "CBT attempt expired" }
type Activity = { key: string; type: string; summary: string; at: string }

export default async function UserActivityPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await verifyAdminSession()).valid) redirect("/admin")
  const { id } = await params
  if (!uuid.test(id)) notFound()
  const db = createServiceClient()
  const { data: profile, error } = await db.from("user_profiles").select("name,level,faculty,auth_user_id,last_seen_at").eq("id", id).maybeSingle()
  if (error) throw new Error("Unable to load the user activity profile.")
  if (!profile) notFound()
  const [attempts, views, community] = await Promise.all([
    db.from("exam_attempts").select("id,exam_id,status,percentage,started_at,submitted_at", { count: "exact" })
      .eq("profile_id", id).order("started_at", { ascending: false }).limit(30),
    db.from("student_resource_views").select("id,resource_id,viewed_at", { count: "exact" })
      .eq("profile_id", id).order("viewed_at", { ascending: false }).limit(30),
    profile.auth_user_id
      ? db.from("profile_community_activity").select("id,action,created_at", { count: "exact" }).eq("auth_user_id", profile.auth_user_id).order("created_at", { ascending: false }).limit(30)
      : Promise.resolve(null),
  ])
  const recentAttempts = attempts.data ?? []
  const recentViews = views.data ?? []
  const examIds = [...new Set(recentAttempts.map(a => a.exam_id).filter(Boolean))]
  const resourceIds = [...new Set(recentViews.map(a => a.resource_id).filter(Boolean))]
  const [examNames, resourceNames] = await Promise.all([
    examIds.length ? db.from("practice_exams").select("id,course_code,title").in("id", examIds) : Promise.resolve({ data: [] }),
    resourceIds.length ? db.from("student_resources").select("id,course_code,title").in("id", resourceIds) : Promise.resolve({ data: [] }),
  ])
  const examById = new Map<string, string>((examNames.data ?? []).map(x => [x.id, x.course_code ? x.course_code + " · " + x.title : x.title]))
  const resourceById = new Map<string, string>((resourceNames.data ?? []).map(x => [x.id, x.course_code ? x.course_code + " · " + x.title : x.title]))
  const activity: Activity[] = [
    ...recentAttempts.map(a => ({
      key: "exam-" + a.id, type: examLabels[a.status] ?? "CBT attempt",
      summary: (examById.get(a.exam_id) ?? "Exam practice") + (a.status === "submitted" && typeof a.percentage === "number" ? " · " + Math.round(a.percentage) + "%" : ""),
      at: a.submitted_at ?? a.started_at,
    })),
    ...recentViews.map(a => ({
      key: "guide-" + a.id, type: "Opened a study resource", summary: resourceById.get(a.resource_id) ?? "Study Library", at: a.viewed_at,
    })),
    ...(community?.data ?? []).map(a => ({
      key: "talk-" + a.id, type: activityLabels[a.action] ?? "Community activity", summary: "Recorded while signed in", at: a.created_at,
    })),
  ].filter(a => Boolean(a.at)).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 45)
  const metrics = [
    { label: "CBT attempts", value: attempts.error ? "Unavailable" : (attempts.count ?? 0) },
    { label: "Study views", value: views.error ? "Unavailable" : (views.count ?? 0) },
    { label: "Recorded Talk actions", value: !community ? "Not linked" : community.error ? "Unavailable" : (community.count ?? 0) },
  ]

  return <main className="min-h-screen bg-slate-950 text-slate-100">
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-8">
      <Link href="/admin/profiles" className="inline-flex min-h-11 items-center rounded-lg border border-slate-700 px-3 text-sm text-cyan-200 hover:bg-slate-900">Back to profiles</Link>
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Admin · User activity</p>
        <h1 className="break-words text-2xl font-bold sm:text-3xl">{profile.name || "Unnamed profile"}</h1>
        <p className="text-sm text-slate-400">{[profile.level, profile.faculty].filter(Boolean).join(" · ") || "No level or faculty recorded"}</p>
        {profile.last_seen_at && <p className="text-sm text-slate-400">Last seen: {formatDate.format(new Date(profile.last_seen_at))}</p>}
      </header>
      <dl className="grid gap-3 sm:grid-cols-3">
        {metrics.map(({label,value}) => <div key={label} className="rounded-xl border border-slate-800 bg-slate-900 p-4"><dt className="text-sm text-slate-400">{label}</dt><dd className="mt-1 text-xl font-semibold">{value}</dd></div>)}
      </dl>
      <section aria-labelledby="activity-heading" className="space-y-3">
        <h2 id="activity-heading" className="text-lg font-semibold">Recent activity</h2>
        <p className="text-sm text-slate-400">Talk activity starts when signed-in recording is enabled. Older anonymous likes and comments are not assigned to anyone. Private messages and comment text are not shown here.</p>
        {(attempts.error || views.error || community?.error) && <p role="status" className="rounded-lg border border-amber-700/50 p-3 text-sm text-amber-200">Some activity could not be loaded. Unavailable counts are not reported as zero.</p>}
        {activity.length ? <ol className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900">
          {activity.map(item => <li key={item.key} className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-4 py-3">
            <div className="min-w-0"><p className="font-medium">{item.type}</p><p className="break-words text-sm text-slate-400">{item.summary}</p></div>
            <time dateTime={item.at} className="text-xs text-slate-400">{formatDate.format(new Date(item.at))}</time>
          </li>)}
        </ol> : <p className="rounded-xl border border-dashed border-slate-700 p-4 text-sm text-slate-400">No activity available to show.</p>}
      </section>
    </div>
  </main>
}
