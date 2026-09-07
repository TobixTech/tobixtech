"use client"

import { useEffect, useState } from "react"
import { GitMerge, Loader2, RefreshCw, Search, ShieldAlert, X } from "lucide-react"

/**
 * Admin "Merges" tab.
 *
 * Two modes inside the same panel:
 *   1. PROPOSALS — list of every merge_proposals row with status, who
 *      accepted, and an Execute / Cancel control.
 *   2. FORCE     — admin types two booking codes and force-merges them,
 *      bypassing the student-accept flow. Useful for siblings, friends
 *      arranging things off-site, or rescuing broken proposals.
 */
type Group = {
  id: string
  group_code: string
  total_price: number
  current_occupants: number
  status: string
}

type Proposal = {
  id: string
  status:
    | "pending"
    | "accepted_by_source"
    | "accepted_by_target"
    | "accepted"
    | "executed"
    | "rejected"
    | "expired"
    | "cancelled"
  proposed_by: "ai" | "admin" | "student"
  source_accepted: boolean
  target_accepted: boolean
  reasoning: string | null
  notes: string | null
  expires_at: string
  executed_at: string | null
  created_at: string
  source_group: Group | null
  target_group: Group | null
  accommodation: { id: string; name: string; max_roommates: number; occupancy_mode: string } | null
}

const STATUS_COLORS: Record<Proposal["status"], string> = {
  pending: "bg-slate-700/40 text-slate-300 border-slate-600",
  accepted_by_source: "bg-cyan-500/10 text-cyan-200 border-cyan-500/30",
  accepted_by_target: "bg-cyan-500/10 text-cyan-200 border-cyan-500/30",
  accepted: "bg-emerald-500/15 text-emerald-200 border-emerald-500/40",
  executed: "bg-emerald-500/25 text-emerald-100 border-emerald-500/50",
  rejected: "bg-rose-500/10 text-rose-200 border-rose-500/30",
  expired: "bg-slate-800 text-slate-400 border-slate-700",
  cancelled: "bg-slate-800 text-slate-400 border-slate-700",
}

export function MergesTab() {
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("active")
  const [refreshKey, setRefreshKey] = useState(0)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Force-merge form state
  const [survivorCode, setSurvivorCode] = useState("")
  const [loserCode, setLoserCode] = useState("")
  const [forcing, setForcing] = useState(false)
  const [forceMsg, setForceMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetch("/api/admin/merge", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return
        if (j.ok) {
          setLoadError(null)
          setProposals(Array.isArray(j.proposals) ? (j.proposals as Proposal[]) : [])
        } else {
          setLoadError(j.error ?? "Merge proposals could not be loaded")
        }
      })
      .catch(() => !cancelled && setLoadError("Merge proposals could not be loaded"))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  const visible = proposals.filter((p) => {
    if (statusFilter === "all") return true
    if (statusFilter === "active") {
      return ["pending", "accepted_by_source", "accepted_by_target", "accepted"].includes(p.status)
    }
    return p.status === statusFilter
  })

  async function handleForceMerge() {
    if (!survivorCode.trim() || !loserCode.trim()) return
    setForcing(true)
    setForceMsg(null)
    try {
      const res = await fetch("/api/admin/merge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sourceCode: survivorCode, targetCode: loserCode }),
      })
      const j = await res.json()
      if (j.ok) {
        setForceMsg({
          type: "ok",
          text: `Merged ${loserCode.toUpperCase()} into ${survivorCode.toUpperCase()}.`,
        })
        setSurvivorCode("")
        setLoserCode("")
        setRefreshKey((k) => k + 1)
      } else {
        setForceMsg({ type: "err", text: j.error ?? "Merge failed" })
      }
    } catch {
      setForceMsg({ type: "err", text: "Network error" })
    } finally {
      setForcing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <GitMerge size={18} className="text-cyan-300" />
          <h2 className="text-base font-semibold text-white">Booking merges</h2>
        </div>
        <button
          onClick={() => setRefreshKey((k) => k + 1)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300"
        >
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      {/* Force-merge form */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
        <div className="flex items-center gap-2 mb-2">
          <ShieldAlert size={14} className="text-amber-300" />
          <h3 className="text-sm font-semibold text-amber-100">Force-merge two bookings</h3>
        </div>
        <p className="text-xs text-amber-200/80 mb-3 leading-relaxed">
          Bypass the student-accept flow. Use sparingly — the LOSER code is absorbed into the
          SURVIVOR; balances are recomputed for everyone. Both codes must be on the same listing
          and within the listing&apos;s occupancy cap.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            value={survivorCode}
            onChange={(e) => setSurvivorCode(e.target.value)}
            placeholder="Survivor code (TBX4K6)"
            className="rounded-lg bg-slate-950/60 border border-slate-700 text-slate-100 text-xs px-3 py-2 font-mono uppercase placeholder:text-slate-600 placeholder:normal-case"
          />
          <input
            value={loserCode}
            onChange={(e) => setLoserCode(e.target.value)}
            placeholder="Loser code (TBX9PQ)"
            className="rounded-lg bg-slate-950/60 border border-slate-700 text-slate-100 text-xs px-3 py-2 font-mono uppercase placeholder:text-slate-600 placeholder:normal-case"
          />
          <button
            onClick={handleForceMerge}
            disabled={forcing || !survivorCode.trim() || !loserCode.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500/30 hover:bg-amber-500/40 disabled:opacity-40 border border-amber-500/50 text-amber-50 text-xs font-semibold px-3 py-2"
          >
            {forcing ? <Loader2 size={12} className="animate-spin" /> : <GitMerge size={12} />}
            Force merge
          </button>
        </div>
        {forceMsg && (
          <p
            className={`mt-2 text-xs ${
              forceMsg.type === "ok" ? "text-emerald-300" : "text-rose-300"
            }`}
          >
            {forceMsg.text}
          </p>
        )}
      </div>

      {/* Status filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(["active", "executed", "rejected", "expired", "all"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
              statusFilter === s
                ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-100"
                : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Proposals list */}
      {loadError ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">{loadError}. Try Refresh.</div>
      ) : loading ? (
        <p className="text-xs text-slate-500 flex items-center gap-2">
          <Loader2 size={12} className="animate-spin" /> Loading proposals…
        </p>
      ) : visible.length === 0 ? (
        <p className="text-xs text-slate-500">No proposals matching that filter.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((p) => (
            <li
              key={p.id}
              className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-xs"
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex items-center gap-2">
                  <span className="font-mono font-semibold text-slate-100">
                    {p.source_group?.group_code ?? "?"}
                  </span>
                  <span className="text-slate-500">+</span>
                  <span className="font-mono font-semibold text-slate-100">
                    {p.target_group?.group_code ?? "?"}
                  </span>
                  <span className="text-slate-500">on</span>
                  <span className="text-slate-300 truncate max-w-[180px]">
                    {p.accommodation?.name ?? "(deleted)"}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-medium uppercase tracking-wide ${STATUS_COLORS[p.status]}`}
                >
                  {p.status.replace(/_/g, " ")}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-slate-400 text-[11px]">
                <div>
                  By <span className="text-slate-200">{p.proposed_by}</span> ·{" "}
                  {new Date(p.created_at).toLocaleString()}
                </div>
                <div className="text-right">
                  Source {p.source_accepted ? "✓" : "—"} · Target {p.target_accepted ? "✓" : "—"}
                </div>
              </div>
              {(p.source_group || p.target_group) && (
                <div className="mt-2 text-[11px] text-slate-500">
                  {p.source_group && (
                    <span>
                      {p.source_group.current_occupants} occupants · NGN{" "}
                      {p.source_group.total_price.toLocaleString()}
                    </span>
                  )}
                  {p.source_group && p.target_group && <span className="mx-2">·</span>}
                  {p.target_group && (
                    <span>
                      {p.target_group.current_occupants} occupants · NGN{" "}
                      {p.target_group.total_price.toLocaleString()}
                    </span>
                  )}
                </div>
              )}
              {p.status === "accepted" && (
                <button
                  onClick={async () => {
                    if (!p.source_group || !p.target_group) return
                    const res = await fetch("/api/admin/merge", {
                      method: "POST",
                      headers: { "content-type": "application/json" },
                      body: JSON.stringify({
                        sourceCode: p.source_group.group_code,
                        targetCode: p.target_group.group_code,
                      }),
                    })
                    const j = await res.json()
                    if (j.ok) setRefreshKey((k) => k + 1)
                    else alert(j.error ?? "Merge failed")
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-100 font-semibold px-3 py-1.5 text-[11px]"
                >
                  <GitMerge size={11} /> Execute merge
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
