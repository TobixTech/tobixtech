"use client"
import { useRef, useState } from "react"
import type { LaunchFeature, LaunchState } from "@/lib/unibix/launch-controls"

const items: [LaunchFeature, string, string][] = [
  ["anonymousTalk", "Anonymous Tobix Talk", "Anonymous posts and replies. The regular Community feed stays available."],
  ["marketplace", "Marketplace", "Student listings, enquiries and seller inbox."],
  ["accommodations", "Accommodations", "Yearly rentals, requests, reviews and roommate matching in UniBix."],
  ["studyPartners", "Study Partners", "Student matching, invitations and shared study sessions in UniBix and on the website."],
  ["weeklyCbt", "Weekly CBT challenge", "The scheduled challenge and its leaderboard. Regular CBT stays available."],
  ["drops", "Drops", "Student gift inbox and claims on UniBix and TobixFuoye."],
]

const routes:Record<LaunchFeature,[string,string,string,string,string]>={
 studyPartners:["Campus → Study Partners","Set up a study profile, choose a course, then invite a partner or join a group.","Review the reporting queue and confirm staff can moderate.","/admin/unibix/features#partner-reports","Partner reports"],
 weeklyCbt:["CBT → Weekly challenge","Read the round rules, start a timed attempt, then review the leaderboard.","Schedule a round before launch. Enable Drops separately for gift claims.","/admin/unibix/weekly-cbt","Manage rounds"],
 accommodations:["Campus → Accommodation","Compare yearly rent, check availability and track a request.","Check inventory and intake first. Managed enquiries have a separate activation switch.","/admin/unibix/housing","Review housing"],
 marketplace:["Campus → Marketplace","Browse listings or save a draft and submit it for review.","Assign a reviewer before accepting listings.","/admin/unibix/marketplace","Review listings"],
 anonymousTalk:["Campus → Anonymous Talk","Read posts and submit a question without displaying your name to peers.","Check moderation coverage. Regular Talk stays available when paused.","/admin/unibix/anonymous-talk","Moderation"],
 drops:["Me → My Drops","Open your inbox and check a gift’s expiry before claiming.","Prepare gifts and confirm fulfilment arrangements.","/admin/drops","Manage gifts"]
}
export function FeatureSwitches({ initial }: { initial: LaunchState }) {
  const [features, setFeatures] = useState(initial)
  const [busy, setBusy] = useState<LaunchFeature | "refresh" | null>(null)
  const [message, setMessage] = useState("")
  const [stale, setStale] = useState(false)
  const locked = useRef(false)
  const active = items.filter(([key]) => features[key]).length
  async function update(feature?: LaunchFeature, label?: string) {
    if (locked.current || (feature && stale)) return
    const enabled = feature && !features[feature]
    if (enabled && !window.confirm("Launch " + label + " for students?")) return
    locked.current = true
    setBusy(feature ?? "refresh")
    setMessage("")
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    try {
      const response = await fetch(feature ? "/api/admin/unibix/features" : "/api/unibix/features", {
        cache: "no-store", signal: controller.signal,
        ...(feature ? { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ feature, enabled }) } : {}),
      })
      const result = await response.json()
      if (!response.ok || !items.every(([key]) => typeof result.features?.[key] === "boolean")
          || (feature && result.features[feature] !== enabled)) {
        setStale(true)
        setMessage((result.error || "Status could not be verified.") + " Refresh before making changes.")
        return
      }
      setFeatures(result.features)
      setStale(false)
      setMessage(feature ? label + (enabled ? " is active." : " is paused.") : "Status updated.")
    } catch {
      setStale(true)
      setMessage("Couldn’t verify the current settings. Refresh before making changes.")
    } finally {
      clearTimeout(timer)
      locked.current = false
      setBusy(null)
    }
  }
  return <>
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-cyan-300/20 bg-cyan-300/5 px-4 py-3">
      <div className="text-sm font-medium text-cyan-100">{stale ? "Status unverified" : active + " active · " + (items.length-active) + " paused"}</div>
      <button type="button" disabled={!!busy} onClick={() => void update()} className="min-h-11 rounded-xl bg-cyan-300/10 px-4 text-sm font-semibold text-cyan-100 disabled:opacity-60">
        {busy === "refresh" ? "Checking…" : "Refresh"}
      </button>
    </div>
    {message && <p role="status" className="text-sm text-cyan-100">{message}</p>}
    <ul className="grid min-w-0 gap-4 xl:grid-cols-2">
      {items.map(([key,label,description]) => {
        const [location,journey,check,url,action]=routes[key]
        const live=features[key]
        return <li key={key} className="flex min-w-0 flex-col gap-4 rounded-3xl border border-slate-700 bg-gradient-to-br from-slate-900 to-slate-950 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-white">{label}</h2>
            <span className={live?"text-sm text-emerald-300":"text-sm text-slate-300"}>{stale?"Check status":live?"● Live":"○ Paused"}</span>
          </div>
          <div className="rounded-2xl border border-cyan-300/15 bg-cyan-300/5 p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-200">Student view</p>
            <p className="mt-2 font-semibold text-white">{location}</p>
            <p className="mt-1 text-sm leading-6 text-slate-300">{journey}</p>
          </div>
          <details className="text-sm text-slate-300">
            <summary className="min-h-11 cursor-pointer py-3 font-semibold text-slate-100">Before you launch</summary>
            <p>{description}</p><p className="mt-2">{check}</p>
          </details>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 pt-3">
            <a href={url} className="min-h-11 py-3 text-sm font-semibold text-cyan-200">{action} →</a>
            <button type="button" aria-label={(live?"Pause ":"Launch ")+label} role="switch" aria-checked={live} disabled={!!busy||stale}
              onClick={()=>void update(key,label)}
              className={"min-h-11 rounded-xl px-5 text-sm font-bold disabled:opacity-60 motion-safe:transition active:scale-95 "+(live?"border border-amber-200/40 text-amber-100":"bg-cyan-300 text-slate-950")}>
              {busy===key?"Saving…":live?"Pause":"Launch"}
            </button>
          </div>
        </li>
      })}
    </ul>
  </>
}
