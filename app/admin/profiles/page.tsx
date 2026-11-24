import { createServiceClient } from "@/lib/supabase/service"
import {createClient} from "@/lib/supabase/server"
import {hasTrustedAdminRole} from "@/lib/admin-role"
import { redirect } from "next/navigation"
import { UserProfilesAdmin } from "./client"

export const dynamic = "force-dynamic"

export default async function AdminUserProfilesPage() {
  // Check admin auth
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  if (error||!hasTrustedAdminRole(user)) {
    redirect("/admin")
  }

  const db = createServiceClient()

  // Get profile stats
  const { count: totalProfiles } = await db
    .from("user_profiles")
    .select("*", { count: "exact", head: true })

  const { count: withEmail } = await db
    .from("user_profiles")
    .select("*", { count: "exact", head: true })
    .not("email", "is", null)

  const { count: highEngagement } = await db
    .from("user_profiles")
    .select("*", { count: "exact", head: true })
    .gte("engagement_score", 10)

  // Get recent profiles
  const { data: profiles, error: profilesError } = await db
    .from("user_profiles")
    .select("*")
    .order("last_seen_at", { ascending: false })
    .limit(100)
  if (profilesError) {
    console.error("[admin/profiles] failed to load profiles", profilesError)
    throw new Error("Unable to load student profiles")
  }

  const profileIds = (profiles ?? []).map(profile => profile.id)
  let profilesWithActivity = (profiles ?? []).map(profile => ({
    ...profile,
    learningActivity: { examAttempts: 0, passed: 0, failed: 0, averageScore: null as number | null, resourceViews: 0 },
  }))
  if (profileIds.length) {
    const [attemptsResult, resourceViewsResult] = await Promise.all([
      db.from("exam_attempts").select("profile_id, status, percentage").in("profile_id", profileIds).limit(10000),
      db.from("student_resource_views").select("profile_id").in("profile_id", profileIds).limit(10000),
    ])
    if (attemptsResult.error || resourceViewsResult.error) {
      console.error("[admin/profiles] failed to load learning activity", attemptsResult.error ?? resourceViewsResult.error)
      throw new Error("Unable to load student learning activity. Apply the learning profile migration and try again.")
    }

    const activityByProfile = new Map(profileIds.map(id => [id, {
      examAttempts: 0,
      passed: 0,
      failed: 0,
      scoreTotal: 0,
      scoredAttempts: 0,
      resourceViews: 0,
    }]))
    for (const attempt of attemptsResult.data ?? []) {
      if (!attempt.profile_id) continue
      const activity = activityByProfile.get(attempt.profile_id)
      if (!activity) continue
      activity.examAttempts += 1
      if (attempt.status === "failed") activity.failed += 1
      if (attempt.status === "submitted") activity.passed += 1
      if (typeof attempt.percentage === "number") {
        activity.scoreTotal += attempt.percentage
        activity.scoredAttempts += 1
      }
    }
    for (const view of resourceViewsResult.data ?? []) {
      if (view.profile_id) {
        const activity = activityByProfile.get(view.profile_id)
        if (activity) activity.resourceViews += 1
      }
    }
    profilesWithActivity = profilesWithActivity.map(profile => {
      const activity = activityByProfile.get(profile.id)
      return {
        ...profile,
        learningActivity: {
          examAttempts: activity?.examAttempts ?? 0,
          passed: activity?.passed ?? 0,
          failed: activity?.failed ?? 0,
          averageScore: activity?.scoredAttempts ? Math.round(activity.scoreTotal / activity.scoredAttempts) : null,
          resourceViews: activity?.resourceViews ?? 0,
        },
      }
    })
  }

  // Referral totals are based on signed profile-owned short links, not raw clicks.
  const shareByProfile = new Map<string,{shares:number;visitors:number;newProfiles:number;links:number}>()
  if (profileIds.length) {
    const {data:shareLinks,error:shareError}=await db.from("exam_share_links")
      .select("owner_profile_id,share_count,unique_visits,new_profiles").in("owner_profile_id",profileIds).limit(10000)
    if (shareError) {
      console.error("[admin/profiles] share tracking not ready",shareError.code)
    } else {
      for(const row of shareLinks??[]){
        if(!row.owner_profile_id)continue
        const stats=shareByProfile.get(row.owner_profile_id)??{shares:0,visitors:0,newProfiles:0,links:0}
        stats.shares+=Number(row.share_count||0);stats.visitors+=Number(row.unique_visits||0)
        stats.newProfiles+=Number(row.new_profiles||0);stats.links+=1
        shareByProfile.set(row.owner_profile_id,stats)
      }
    }
  }
  profilesWithActivity=profilesWithActivity.map(profile=>({...profile,
    sharing:shareByProfile.get(profile.id)??{shares:0,visitors:0,newProfiles:0,links:0}
  }))

  // Get email collection sources breakdown
  const { data: sourceBreakdown } = await db
    .from("user_profiles")
    .select("email_source")
    .not("email", "is", null)

  const sourceCounts = (sourceBreakdown || []).reduce((acc, p) => {
    const source = p.email_source || "unknown"
    acc[source] = (acc[source] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">User Profiles</h1>
            <p className="text-slate-400 text-sm mt-1">
              Shadow profiles and email collection tracking
            </p>
          </div>
          <a
            href="/admin"
            className="px-4 py-2 text-sm text-slate-400 hover:text-white border border-slate-700 rounded-lg"
          >
            Back to Admin
          </a>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <p className="text-slate-400 text-xs uppercase tracking-wide">Total Profiles</p>
            <p className="text-2xl font-bold text-white mt-1">{totalProfiles ?? 0}</p>
          </div>
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <p className="text-slate-400 text-xs uppercase tracking-wide">With Email</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">{withEmail ?? 0}</p>
            <p className="text-xs text-slate-500">
              {totalProfiles ? Math.round(((withEmail ?? 0) / totalProfiles) * 100) : 0}% conversion
            </p>
          </div>
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <p className="text-slate-400 text-xs uppercase tracking-wide">High Engagement</p>
            <p className="text-2xl font-bold text-cyan-400 mt-1">{highEngagement ?? 0}</p>
            <p className="text-xs text-slate-500">Score 10+</p>
          </div>
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <p className="text-slate-400 text-xs uppercase tracking-wide">Collection Rate</p>
            <p className="text-2xl font-bold text-violet-400 mt-1">
              {totalProfiles && highEngagement 
                ? Math.round(((withEmail ?? 0) / Math.max(highEngagement, 1)) * 100) 
                : 0}%
            </p>
            <p className="text-xs text-slate-500">Of engaged users</p>
          </div>
        </div>

        {/* Source breakdown */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 mb-8">
          <h3 className="text-sm font-semibold text-white mb-3">Email Collection Sources</h3>
          <div className="flex flex-wrap gap-3">
            {Object.entries(sourceCounts).map(([source, count]) => (
              <div key={source} className="px-3 py-2 rounded-lg bg-slate-800/60 border border-slate-700">
                <span className="text-slate-400 text-xs">{source}:</span>
                <span className="text-white font-semibold ml-2">{count}</span>
              </div>
            ))}
            {Object.keys(sourceCounts).length === 0 && (
              <p className="text-slate-500 text-sm">No emails collected yet</p>
            )}
          </div>
        </div>

        {/* Profiles list */}
        <UserProfilesAdmin initialProfiles={profilesWithActivity} />
      </div>
    </div>
  )
}
