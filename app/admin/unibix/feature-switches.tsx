"use client"
import { useState } from "react"
import type { LaunchFeature, LaunchState } from "@/lib/unibix/launch-controls"

const items: [LaunchFeature, string, string][] = [
  ["anonymousTalk", "Anonymous Tobix Talk", "Anonymous posts and replies. The regular Community feed stays available."],
  ["marketplace", "Marketplace", "Student listings, enquiries and seller inbox."],
  ["accommodations", "Accommodations", "Rooms, bookings, reviews and roommate matching in UniBix."],
  ["studyPartners", "Study Partners", "Student matching, invitations and shared study sessions in UniBix and on the website."],
  ["weeklyCbt", "Weekly CBT challenge", "The scheduled challenge and its leaderboard. Regular CBT stays available."],
  ["drops", "Drops", "Student gift inbox and claims on UniBix and TobixFuoye."],
]

export function FeatureSwitches({ initial }: { initial: LaunchState }) {
  const [features, setFeatures] = useState(initial)
  const [busy, setBusy] = useState<LaunchFeature | null>(null)
  const [message, setMessage] = useState("")
  async function update(feature: LaunchFeature, label: string) {
    const enabled = !features[feature]
    if (busy || (enabled && !window.confirm("Launch " + label + " for students?"))) return
    setBusy(feature)
    setMessage("")
    try {
      const response = await fetch("/api/admin/unibix/features", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ feature, enabled }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Could not save the setting.")
      setFeatures(result.features)
      setMessage(label + (enabled ? " is active." : " is paused."))
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save the setting.") }
    finally { setBusy(null) }
  }
  return <>
    <ul className="divide-y divide-slate-700 rounded-2xl border border-slate-700 bg-slate-900">
      {items.map(([key,label,description]) => <li key={key} className="flex items-center justify-between gap-4 p-4 sm:p-5">
        <div>
          <h2 className="font-semibold">{label}</h2>
          <p className="mt-1 text-sm text-slate-300">{description}</p>
        </div>
        <button type="button" aria-label={label} role="switch" aria-checked={features[key]} disabled={!!busy}
          onClick={() => void update(key,label)}
          className={`min-h-11 min-w-24 rounded-xl border px-3 text-sm font-semibold disabled:opacity-60 ${features[key] ? "border-cyan-400 bg-cyan-200/10 text-cyan-100" : "border-slate-600 text-slate-200"}`}>
          {busy===key ? "Saving…" : features[key] ? "Active" : "Paused"}
        </button>
      </li>)}
    </ul>
    {message && <p role="status" className="text-sm text-cyan-100">{message}</p>}
  </>
}
