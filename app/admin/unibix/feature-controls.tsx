import { LearningPulse } from "./learning-pulse"
import { PartnerReports } from "./partner-reports"
import Link from "next/link"
import { readLaunchState } from "@/lib/unibix/launch-controls"
import { FeatureSwitches } from "./feature-switches"

export async function FeatureControls() {
  const state = await readLaunchState().catch(() => null)
  if (!state) return <p role="alert">Couldn’t load feature settings. Reload to try again.</p>
  return <section className="space-y-4">
    <LearningPulse/>
    <FeatureSwitches initial={state}/>
    <PartnerReports/>
    <p className="text-sm text-slate-300">Weekly CBT challenges can be prepared while paused. Airtime rewards use Drops when rewards are configured. <Link href="/admin/unibix/weekly-cbt" className="text-cyan-200 underline">Manage challenges</Link></p>
  </section>
}
