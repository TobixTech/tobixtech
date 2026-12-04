import Link from "next/link"
import { isFinalCbtSubmission } from "@/lib/final-cbt-submission"
import { redirect } from "next/navigation"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { UserProfilesAdmin, type LearningSummary, type Profile } from "./client"

export const dynamic = "force-dynamic"

const pageSize = 500
const cohortSize = 80
const pageBudget = 24

// Explicitly report any unavailable/truncated source rather than displaying false zeroes.
async function pages<T>(
  get: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  budget: number,
) {
  const rows: T[] = []
  for (let i = 0; i < budget; i++) {
    const low = i * pageSize
    const result = await get(low, low + pageSize - 1)
    if (result.error) return { rows, complete: false }
    rows.push(...(result.data ?? []))
    if ((result.data?.length ?? 0) < pageSize) return { rows, complete: true }
  }
  return { rows, complete: false }
}

function later(current: string | null, added: string | null) {
  return added && (!current || Date.parse(added) > Date.parse(current)) ? added : current
}

function emptySummary(): LearningSummary {
  return {
    submitted: 0, lastSubmission: null, lastCbtStart: null, guideOpens: 0,
    lastGuideOpen: null, lastTalk: null, talkActions: 0, cbtComplete: true,
    guideComplete: true, talkComplete: true, sharing: { shares: 0, visitors: 0, newProfiles: 0, links: 0 },
  }
}

export default async function AdminUserProfilesPage() {
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  if (error || !hasTrustedAdminRole(user)) redirect("/admin")

  const db = createServiceClient()
  const { rows: profiles, complete: profilesComplete } = await pages((from, to) =>
    db.from("user_profiles")
      .select("id,auth_user_id,name,email,whatsapp,level,faculty,first_seen_at,last_seen_at,email_collected_at,email_source,engagement_score,page_views,ai_conversations")
      .order("id").range(from, to), pageBudget)

  if (!profiles.length && !profilesComplete) throw new Error("Unable to load student profiles")

  const activityByProfile = new Map(profiles.map(profile => [profile.id, emptySummary()] as const))
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString()
  for (let offset = 0; offset < profiles.length; offset += cohortSize) {
    const cohort = profiles.slice(offset, offset + cohortSize)
    const ids = cohort.map(profile => profile.id)
    const authIds = [...new Set(cohort.flatMap(profile => profile.auth_user_id ? [profile.auth_user_id] : []))]
    const [attempts, views, community, links] = await Promise.all([
      pages((from, to) => db.from("exam_attempts").select("profile_id,status,started_at,submitted_at")
        .in("profile_id", ids).or(`started_at.gte.${since},submitted_at.gte.${since}`)
        .order("id").range(from, to), pageBudget),
      pages((from, to) => db.from("study_guide_open_events").select("profile_id,viewed_at,student_resources!inner(file_type)")
        .in("profile_id", ids).gte("viewed_at", since).eq("student_resources.file_type", "study_guide")
        .order("id").range(from, to), pageBudget),
      authIds.length ? pages((from, to) => db.from("profile_community_activity").select("auth_user_id,created_at")
        .in("auth_user_id", authIds).gte("created_at", since).order("id").range(from, to), pageBudget)
        : Promise.resolve({ rows: [], complete: true }),
      pages((from, to) => db.from("exam_share_links").select("owner_profile_id,share_count,unique_visits,new_profiles")
        .in("owner_profile_id", ids).order("id").range(from, to), pageBudget),
    ])

    for (const row of attempts.rows) {
      const metric = row.profile_id ? activityByProfile.get(row.profile_id) : undefined
      if (!metric) continue
      if (row.started_at && Date.parse(row.started_at) >= Date.parse(since)) metric.lastCbtStart = later(metric.lastCbtStart, row.started_at)
      if (isFinalCbtSubmission(row.status, row.submitted_at) && Date.parse(row.submitted_at) >= Date.parse(since)) {
        metric.submitted++
        metric.lastSubmission = later(metric.lastSubmission, row.submitted_at)
      }
    }

    for (const row of views.rows) {
      const metric = row.profile_id ? activityByProfile.get(row.profile_id) : undefined
      if (!metric) continue
      metric.guideOpens++
      metric.lastGuideOpen = later(metric.lastGuideOpen, row.viewed_at)
    }

    const talk = new Map<string, { count: number; last: string | null }>()
    for (const row of community.rows) {
      if (!row.auth_user_id) continue
      const entry = talk.get(row.auth_user_id) ?? { count: 0, last: null }
      entry.count++
      entry.last = later(entry.last, row.created_at)
      talk.set(row.auth_user_id, entry)
    }

    for (const profile of cohort) {
      const metric = activityByProfile.get(profile.id)
      if (!metric) continue
      const talkEntry = profile.auth_user_id && talk.get(profile.auth_user_id)
      if (talkEntry) {
        metric.talkActions = talkEntry.count
        metric.lastTalk = talkEntry.last
      }
      metric.cbtComplete = attempts.complete
      metric.guideComplete = views.complete
      metric.talkComplete = community.complete || !profile.auth_user_id
      if (!links.complete) metric.sharing = null
    }

    if (links.complete) for (const row of links.rows) {
      const metrics = row.owner_profile_id ? activityByProfile.get(row.owner_profile_id)?.sharing : null
      if (!metrics) continue
      metrics.shares += Number(row.share_count ?? 0)
      metrics.visitors += Number(row.unique_visits ?? 0)
      metrics.newProfiles += Number(row.new_profiles ?? 0)
      metrics.links++
    }
  }

  const adminProfiles = profiles.map((profile): Profile => ({
    id: profile.id,
    name: profile.name,
    email: profile.email,
    whatsapp: profile.whatsapp,
    level: profile.level,
    faculty: profile.faculty,
    first_seen_at: profile.first_seen_at,
    last_seen_at: profile.last_seen_at,
    email_collected_at: profile.email_collected_at,
    email_source: profile.email_source,
    engagement_score: profile.engagement_score,
    page_views: profile.page_views,
    ai_conversations: profile.ai_conversations,
    registered: Boolean(profile.auth_user_id),
    activity: activityByProfile.get(profile.id) ?? emptySummary(),
  }))

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        <Link href="/admin" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 px-3 text-sm font-medium text-cyan-200 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"><span aria-hidden="true">←</span> Back to Admin</Link>
        <header className="rounded-2xl border border-slate-800 border-t-cyan-500/50 bg-slate-900 p-5 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Admin workspace</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Users &amp; activity</h1>
          <p className="mt-2 text-sm text-slate-300">See who is using Exam Practice and the Study Library. Manage collected email addresses in a separate view.</p>
        </header>
        {!profilesComplete && <p role="status" className="rounded-lg border border-amber-900 bg-amber-950/40 p-3 text-sm text-amber-200">The full directory could not be loaded. Counts and filters below cover only loaded profiles.</p>}
        <UserProfilesAdmin initialProfiles={adminProfiles} />
      </div>
    </main>
  )
}
