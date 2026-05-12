import { createServiceClient } from "@/lib/supabase/service"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { UserProfilesAdmin } from "./client"

export const dynamic = "force-dynamic"

export default async function AdminUserProfilesPage() {
  // Check admin auth
  const cookieStore = await cookies()
  const adminSession = cookieStore.get("tobix_admin_session")?.value
  if (adminSession !== process.env.ADMIN_PASSWORD) {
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
  const { data: profiles } = await db
    .from("user_profiles")
    .select("*")
    .order("last_seen_at", { ascending: false })
    .limit(100)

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
        <UserProfilesAdmin initialProfiles={profiles ?? []} />
      </div>
    </div>
  )
}
