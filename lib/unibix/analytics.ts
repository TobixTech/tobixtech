import "server-only"
import { after } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

export const metrics = ["page_view", "apk_start", "update_check", "cbt_start", "cbt_submit", "guide_open"] as const
export type Metric = (typeof metrics)[number]

// Set UNIBIX_ANALYTICS_ENV=production on the live Worker only. Keep it
// out of shared Wrangler defaults so local previews cannot record activity.
export function analyticsEnabled() {
  if (process.env.NODE_ENV !== "production") return false
  if (process.env.VERCEL_ENV) return process.env.VERCEL_ENV === "production"
  return process.env.UNIBIX_ANALYTICS_ENV === "production"
}

export function trackUniBix(metric: Metric, build = 0) {
  // Preview requests and fixture tests must not touch production counters.
  if (!analyticsEnabled()) return
  try {
    after(async () => {
      try {
        const { error } = await createServiceClient().rpc("unibix_count_metric", { p_metric: metric, p_build: build })
          .abortSignal(AbortSignal.timeout(2500))
        if (error) console.warn("UniBix counter write failed", error.code)
      } catch {
        console.warn("UniBix counter write unavailable")
      }
    })
  } catch {
    // Analytics cannot interrupt a download, a page render or a student action.
  }
}

export async function readUniBixAnalytics() {
  if (!analyticsEnabled()) throw new Error("Production reports are not shown in preview")
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
  const from = new Date(today + "T00:00:00Z")
  from.setUTCDate(from.getUTCDate() - 29)
  const { data, error } = await createServiceClient().from("unibix_analytics_daily")
    .select("day,metric,build,total").gte("day", from.toISOString().slice(0, 10)).lte("day", today)
    .order("day", { ascending: false }).abortSignal(AbortSignal.timeout(2500))
  if (error) throw error
  return { today, rows: (data ?? []) as { day: string; metric: Metric; build: number; total: number }[] }
}
