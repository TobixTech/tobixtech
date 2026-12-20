import "server-only"
import { createServiceClient } from "@/lib/supabase/service"

type DB = ReturnType<typeof createServiceClient>
export const launchFeatures = ["anonymousTalk", "marketplace", "accommodations", "weeklyCbt", "studyPartners", "drops"] as const
export type LaunchFeature = (typeof launchFeatures)[number]
export type LaunchState = Record<LaunchFeature, boolean>

export async function launchEnabled(feature: Exclude<LaunchFeature, "drops">, db = createServiceClient()) {
  const { data } = await db.from("unibix_launch_controls").select("enabled").eq("feature", feature).maybeSingle()
  return data?.enabled === true
}

export async function readLaunchState(db = createServiceClient()): Promise<LaunchState> {
  const [controls, drops] = await Promise.all([
    db.from("unibix_launch_controls").select("feature,enabled"),
    db.from("drops_settings").select("enabled").eq("id", 1).single(),
  ])
  if (controls.error || drops.error || !["anonymousTalk","marketplace","accommodations","weeklyCbt"].every(key=>controls.data.some(row=>row.feature===key))) throw new Error("Launch controls unavailable")
  const enabled = new Set(controls.data.filter(row => row.enabled).map(row => row.feature))
  return { studyPartners: enabled.has("studyPartners"), anonymousTalk: enabled.has("anonymousTalk"), marketplace: enabled.has("marketplace"),
    accommodations: enabled.has("accommodations"), weeklyCbt: enabled.has("weeklyCbt"), drops: drops.data.enabled === true }
}

export async function readWeeklyLaunch(db = createServiceClient()) {
  const { data, error } = await db.from("unibix_launch_controls").select("enabled,active_round_id").eq("feature", "weeklyCbt").maybeSingle()
  if (error) throw error
  return { enabled: data?.enabled === true, roundId: typeof data?.active_round_id === "string" ? data.active_round_id : null }
}


export async function readAccommodationIntake(db = createServiceClient()) {
  const { data, error } = await db.from("unibix_launch_controls").select("booking_intake_open")
    .eq("feature", "accommodations").single()
  if (error) throw error
  return data.booking_intake_open ?? (process.env.UNIBIX_OWNED_BOOKING_REQUESTS_ENABLED === "1")
}
