import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { launchFeatures, readLaunchState, readWeeklyLaunch } from "@/lib/unibix/launch-controls"

export const dynamic = "force-dynamic"
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site")
    return reply({ error: "Forbidden." }, 403)
  try {
    const auth = await createClient()
    const { data: { user }, error } = await auth.auth.getUser()
    if (error || !user || user.is_anonymous || !user.email_confirmed_at || !hasTrustedAdminRole(user))
      return reply({ error: "Staff access only." }, 403)
    const raw = await request.text()
    if (raw.length > 256) return reply({ error: "Invalid feature setting." }, 400)
    let input
    try { input = JSON.parse(raw) } catch { return reply({ error: "Invalid feature setting." }, 400) }
    if (!input || !launchFeatures.some(name => name === input.feature) || typeof input.enabled !== "boolean")
      return reply({ error: "Invalid feature setting." }, 400)
    const db = createServiceClient()
    if (input.feature === "weeklyCbt" && input.enabled && !(await readWeeklyLaunch(db)).roundId)
      return reply({ error: "Schedule a challenge before turning on Weekly CBT." }, 409)
    const result = input.feature === "drops"
      ? await db.from("drops_settings").update({ enabled: input.enabled }).eq("id", 1).eq("enabled", !input.enabled).select("enabled").maybeSingle()
      : await db.from("unibix_launch_controls").update({ enabled: input.enabled }).eq("feature", input.feature).eq("enabled", !input.enabled).select("enabled").maybeSingle()
    if (result.error) throw result.error
    if (!result.data) return reply({ error: "The setting changed or is unavailable." }, 409)
    return reply({ features: await readLaunchState(db) })
  } catch {
    return reply({ error: "Could not save the feature setting. Reload to check its current status." }, 503)
  }
}
