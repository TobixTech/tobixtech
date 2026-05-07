"use client"

import { useEffect, useState, useMemo } from "react"
import {
  Loader2,
  RefreshCw,
  Search,
  MapPin,
  Wallet,
  Users,
  Phone,
  Calendar,
  CheckCircle2,
  Heart,
  Filter,
  Sparkles,
} from "lucide-react"

// Mirrors the columns in the accommodation_requests table.
interface AccommodationRequest {
  id: string
  full_name: string
  whatsapp: string
  budget_min: number
  budget_max: number
  room_type: string
  area: string
  occupants_pref: number
  gender_pref: string | null
  move_in_window: string | null
  open_to_roommates: boolean
  must_haves: string[]
  notes: string | null
  status: "open" | "contacted" | "fulfilled" | "closed"
  admin_notes: string | null
  created_at: string
  updated_at: string
}

const ROOM_TYPE_LABEL: Record<string, string> = {
  self_con: "Self-contained",
  single: "Single room",
  shared: "Shared room",
  en_suite: "En-suite",
  flat: "Whole flat",
  any: "Anything in budget",
}

const STATUS_BADGE: Record<AccommodationRequest["status"], string> = {
  open: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  contacted: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  fulfilled: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  closed: "bg-slate-500/15 text-slate-400 border-slate-500/30",
}

const STATUS_LABEL: Record<AccommodationRequest["status"], string> = {
  open: "Open",
  contacted: "Contacted",
  fulfilled: "Fulfilled",
  closed: "Closed",
}

function formatNGN(n: number): string {
  if (!Number.isFinite(n)) return "₦0"
  return `₦${n.toLocaleString()}`
}

function formatRelative(iso: string): string {
  try {
    const d = new Date(iso)
    const diff = Date.now() - d.getTime()
    const min = Math.floor(diff / 60_000)
    if (min < 1) return "just now"
    if (min < 60) return `${min}m ago`
    const hr = Math.floor(min / 60)
    if (hr < 24) return `${hr}h ago`
    const days = Math.floor(hr / 24)
    if (days < 7) return `${days}d ago`
    return d.toLocaleDateString()
  } catch {
    return iso
  }
}

export default function AccommodationRequestsTab() {
  const [requests, setRequests] = useState<AccommodationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<"all" | AccommodationRequest["status"]>("all")
  const [search, setSearch] = useState("")
  const [savingId, setSavingId] = useState<string | null>(null)

  async function loadRequests() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/accommodation/request/admin", {
        headers: { "Cache-Control": "no-cache" },
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? "Could not load requests.")
        setRequests([])
        return
      }
      setRequests(Array.isArray(json.requests) ? json.requests : [])
    } catch {
      setError("Network error.")
      setRequests([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRequests()
  }, [])

  async function updateRequest(
    id: string,
    patch: { status?: AccommodationRequest["status"]; admin_notes?: string },
  ) {
    setSavingId(id)
    try {
      const res = await fetch("/api/accommodation/request/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        setError(j.error ?? "Could not update request.")
        return
      }
      // Patch local state in place
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...patch } as AccommodationRequest : r)),
      )
    } finally {
      setSavingId(null)
    }
  }

  // Aggregate stats
  const stats = useMemo(() => {
    return {
      total: requests.length,
      open: requests.filter((r) => r.status === "open").length,
      contacted: requests.filter((r) => r.status === "contacted").length,
      fulfilled: requests.filter((r) => r.status === "fulfilled").length,
      open_to_roommates: requests.filter((r) => r.open_to_roommates && r.status !== "closed").length,
    }
  }, [requests])

  // Top areas (demand heatmap, simple top-5)
  const topAreas = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of requests) {
      if (r.status === "closed") continue
      counts.set(r.area, (counts.get(r.area) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
  }, [requests])

  // Filtered list
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase()
    return requests.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false
      if (!s) return true
      return (
        r.full_name.toLowerCase().includes(s) ||
        r.whatsapp.toLowerCase().includes(s) ||
        r.area.toLowerCase().includes(s) ||
        (r.notes ?? "").toLowerCase().includes(s)
      )
    })
  }, [requests, statusFilter, search])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Sparkles size={16} className="text-cyan-400" />
            Room Requests
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 leading-relaxed max-w-xl">
            Students who couldn&apos;t find a fitting listing. Use this to know
            which areas / budgets / room types you should onboard hostels for next.
          </p>
        </div>
        <button
          onClick={loadRequests}
          disabled={loading}
          className="flex items-center gap-1.5 text-xs font-medium text-slate-300 bg-slate-800/60 hover:bg-slate-700/60 border border-slate-700 rounded-xl px-3 py-2 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Stats + demand heatmap */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total", value: stats.total, color: "text-white" },
          { label: "Open", value: stats.open, color: "text-cyan-300" },
          { label: "Contacted", value: stats.contacted, color: "text-amber-300" },
          { label: "Fulfilled", value: stats.fulfilled, color: "text-emerald-300" },
          { label: "Open to roommate", value: stats.open_to_roommates, color: "text-pink-300" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-700/50 bg-slate-900/40 p-3">
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
              {s.label}
            </p>
            <p className={`text-xl font-bold mt-0.5 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {topAreas.length > 0 && (
        <div className="rounded-xl border border-slate-700/50 bg-slate-900/40 p-4">
          <div className="flex items-center gap-2 mb-3">
            <MapPin size={13} className="text-cyan-400" />
            <p className="text-xs font-semibold text-white uppercase tracking-wide">
              Most-requested areas
            </p>
          </div>
          <div className="space-y-2">
            {topAreas.map(([area, n]) => {
              const pct = (n / stats.total) * 100
              return (
                <div key={area} className="flex items-center gap-3">
                  <p className="text-xs text-slate-300 w-44 truncate">{area}</p>
                  <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-cyan-500/70"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400 w-8 text-right tabular-nums">{n}</p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, WhatsApp, area, notes…"
            className="w-full bg-slate-800 border border-slate-700 text-white text-sm rounded-xl pl-9 pr-3 py-2 focus:outline-none focus:border-cyan-400/60"
          />
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-slate-800/60 border border-slate-700 p-1">
          {(["all", "open", "contacted", "fulfilled", "closed"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                statusFilter === s
                  ? "bg-cyan-500 text-slate-900"
                  : "text-slate-300 hover:bg-slate-700/60"
              }`}
            >
              {s === "all" ? "All" : STATUS_LABEL[s as AccommodationRequest["status"]]}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-500">
          <Loader2 size={18} className="animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-12 text-center text-slate-400 text-sm">
          <Filter size={20} className="mx-auto mb-2 opacity-40" />
          No requests match your filters yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <article
              key={r.id}
              className="rounded-xl border border-slate-700/50 bg-slate-900/40 hover:border-slate-600 transition-colors"
            >
              <div className="p-4 sm:p-5">
                {/* Top row */}
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center justify-center w-9 h-9 rounded-full bg-cyan-500/15 text-cyan-300 shrink-0">
                      <span className="text-xs font-bold">
                        {r.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "?"}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{r.full_name}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Phone size={10} />
                        <a
                          href={`https://wa.me/${r.whatsapp.replace(/[^\d]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-cyan-300 transition-colors"
                        >
                          {r.whatsapp}
                        </a>
                        <span className="mx-1.5 text-slate-600">•</span>
                        {formatRelative(r.created_at)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border ${STATUS_BADGE[r.status]}`}
                  >
                    {STATUS_LABEL[r.status]}
                  </span>
                </div>

                {/* Body grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 font-semibold flex items-center gap-1">
                      <Wallet size={10} /> Budget
                    </p>
                    <p className="text-slate-200 font-medium">
                      {formatNGN(r.budget_min)} – {formatNGN(r.budget_max)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 font-semibold">
                      Room type
                    </p>
                    <p className="text-slate-200 font-medium">
                      {ROOM_TYPE_LABEL[r.room_type] ?? r.room_type}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 font-semibold flex items-center gap-1">
                      <MapPin size={10} /> Area
                    </p>
                    <p className="text-slate-200 font-medium truncate">{r.area}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 font-semibold flex items-center gap-1">
                      <Users size={10} /> Occupants
                    </p>
                    <p className="text-slate-200 font-medium">
                      {r.occupants_pref === 1
                        ? "Just them"
                        : `${r.occupants_pref} people (${r.occupants_pref - 1} roommate${r.occupants_pref - 1 === 1 ? "" : "s"})`}
                    </p>
                  </div>
                </div>

                {/* Secondary row */}
                <div className="flex flex-wrap items-center gap-2 mt-3 text-[11px]">
                  {r.move_in_window && r.move_in_window !== "flexible" && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-slate-300">
                      <Calendar size={10} />
                      {r.move_in_window.replace("_", " ")}
                    </span>
                  )}
                  {r.gender_pref && r.gender_pref !== "no_preference" && r.occupants_pref > 1 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-slate-300">
                      <Users size={10} />
                      {r.gender_pref}
                    </span>
                  )}
                  {r.open_to_roommates && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-pink-500/40 bg-pink-500/10 px-2 py-0.5 text-pink-300">
                      <Heart size={10} />
                      open to roommate match
                    </span>
                  )}
                  {r.must_haves.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-cyan-300"
                    >
                      {m}
                    </span>
                  ))}
                </div>

                {r.notes && (
                  <div className="mt-3 rounded-lg border border-slate-700/50 bg-slate-800/50 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-0.5 font-semibold">
                      Notes
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{r.notes}</p>
                  </div>
                )}

                {/* Admin actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {(["open", "contacted", "fulfilled", "closed"] as const).map((s) => {
                    const active = r.status === s
                    return (
                      <button
                        key={s}
                        disabled={savingId === r.id || active}
                        onClick={() => updateRequest(r.id, { status: s })}
                        className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-colors ${
                          active
                            ? `${STATUS_BADGE[s]}`
                            : "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500"
                        } disabled:opacity-50`}
                      >
                        {active && <CheckCircle2 size={10} className="inline mr-1" />}
                        Mark {STATUS_LABEL[s]}
                      </button>
                    )
                  })}
                  <a
                    href={`https://wa.me/${r.whatsapp.replace(/[^\d]/g, "")}?text=${encodeURIComponent(`Hi ${r.full_name.split(" ")[0]}, this is Tobix — about your room request…`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg px-2.5 py-1 transition-colors"
                  >
                    <Phone size={10} />
                    Open WhatsApp
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
