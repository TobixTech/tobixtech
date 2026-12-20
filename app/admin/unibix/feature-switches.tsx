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
    <ul className="divide-y divide-slate-700 rounded-2xl border border-slate-700 bg-slate-900">
      {items.map(([key,label,description]) => <li key={key} className="flex items-center justify-between gap-4 p-4 sm:p-5">
        <div>
          <h2 className="font-semibold">{label}</h2>
          <p className="mt-1 text-sm text-slate-300">{description}</p>
        </div>
        <button type="button" aria-label={label} role="switch" aria-checked={features[key]} disabled={!!busy || stale}
          onClick={() => void update(key,label)}
          className={`min-h-11 min-w-24 rounded-xl border px-3 text-sm font-semibold disabled:opacity-60 ${features[key] ? "border-cyan-400 bg-cyan-200/10 text-cyan-100" : "border-slate-600 text-slate-200"}`}>
          {busy===key ? "Saving…" : features[key] ? "Active" : "Paused"}
        </button>
      </li>)}
    </ul>
  </>
}
