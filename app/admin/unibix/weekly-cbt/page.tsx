import Link from "next/link"
import { requireUniBixAdmin } from "../admin-access"
import { createServiceClient } from "@/lib/supabase/service"
import { readWeeklyLaunch } from "@/lib/unibix/launch-controls"
import { WeeklyChallengeEditor } from "./editor"
import { WeeklyStandingsAdmin } from "./standings"

export const dynamic = "force-dynamic"

export default async function Page() {
  await requireUniBixAdmin()
  const db = createServiceClient()
  const [rounds, archived, launch] = await Promise.all([
    db.from("unibix_cbt_rounds").select("id,title,state,opens_at,closes_at,duration_seconds,draft_revision,archived_at,ended_at,paused_at,effective_closes_at").is("archived_at",null).order("opens_at", { ascending: false }).limit(75),
    db.from("unibix_cbt_rounds").select("id,title,state,opens_at,closes_at,duration_seconds,draft_revision,archived_at,ended_at,paused_at,effective_closes_at").not("archived_at","is",null).order("archived_at",{ascending:false}).limit(75),
    readWeeklyLaunch(db),
  ])
  return <main className="space-y-5">
    <header className="space-y-2 rounded-2xl border border-slate-700 bg-slate-900 p-5">
      <h1 className="text-2xl font-bold">Weekly CBT challenges</h1>
      <p className="text-slate-300">Select verified practice banks and define one official mixed challenge plus optional subject tracks. Save privately, schedule to lock the pools, then open from feature controls. Legacy manual rounds remain available.</p>
      <Link href="/admin/unibix/features" className="text-cyan-200 underline">Student access is {launch.enabled ? "active" : "paused"}</Link>
    </header>
    {rounds.error||archived.error ? <p role="alert">Couldn’t load challenges.</p>
      : <WeeklyChallengeEditor rounds={[...rounds.data,...archived.data]} selected={launch.roundId} serverNow={new Date().toISOString()}/>}
    <WeeklyStandingsAdmin key={launch.roundId}/>
  </main>
}
