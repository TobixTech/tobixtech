"use client"

/**
 * "Escrow & Staff" tab for /admin.
 *
 * Two responsibilities in one screen:
 *   1. Manage Tobix staff (add / edit / deactivate inspection agents)
 *   2. Per booking group: assign staff, set inspection hours, release or refund
 *
 * All actions call /api/admin/escrow or /api/admin/staff and rely on a
 * logged-in Supabase user (the same gate the /admin route itself uses).
 */

import { useEffect, useMemo, useState, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import {
  Users2,
  ShieldCheck,
  HandCoins,
  Undo2,
  UserPlus,
  Clock,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Pencil,
  Trash2,
} from "lucide-react"

// ------------ Types ------------

interface Staff {
  id: string
  name: string
  whatsapp: string
  email: string | null
  role: string
  coverage_area: string | null
  notes: string | null
  is_active: boolean
  created_at: string
}

interface EscrowRow {
  group_id: string
  group_code: string
  accommodation_id: string | null
  accommodation_name: string | null
  total_price: number
  max_occupants: number
  current_occupants: number
  group_status: string
  inspection_status: string
  inspection_deadline: string | null
  inspection_hours: number | null
  funds_released_at: string | null
  assigned_staff_id: string | null
  assigned_staff_name: string | null
  assigned_staff_whatsapp: string | null
  amount_collected: number
  paid_count: number
  released_count: number
  refunded_count: number
  created_at: string
  updated_at: string
}

// ------------ Helpers ------------

const naira = (n: number | null | undefined) =>
  `NGN ${Number(n ?? 0).toLocaleString("en-NG")}`

function countdown(deadlineIso: string | null): string {
  if (!deadlineIso) return "—"
  const ms = new Date(deadlineIso).getTime() - Date.now()
  if (ms <= 0) return "elapsed"
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h left` : `${h}h ${m}m left`
}

function inspectionBadge(status: string) {
  const map: Record<string, string> = {
    pending:       "bg-amber-500/10 text-amber-400 border-amber-500/20",
    confirmed:     "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    rejected:      "bg-rose-500/10 text-rose-400 border-rose-500/20",
    auto_released: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    not_started:   "bg-slate-700 text-slate-400 border-slate-600",
  }
  return map[status] ?? map.not_started
}

// ================================================================
//                              Component
// ================================================================

export function EscrowStaffTab() {
  const [staff, setStaff] = useState<Staff[]>([])
  const [rows, setRows] = useState<EscrowRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "confirmed" | "rejected" | "auto_released" | "not_started">("all")
  const [showStaffForm, setShowStaffForm] = useState(false)
  const [editingStaff, setEditingStaff] = useState<Partial<Staff> | null>(null)
  const [busy, setBusy] = useState<string | null>(null)      // row id currently processing
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null)

  const supabase = useMemo(() => createClient(), [])

  // ----- Loaders -----
  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [staffResponse, rowsRes] = await Promise.all([
        fetch("/api/admin/staff", { cache: "no-store" }),
        supabase
          .from("booking_escrow_summary")
          .select("*")
          .order("created_at", { ascending: false }),
      ])
      const staffRes = await staffResponse.json().catch(() => null)
      if (!staffResponse.ok) {
        throw new Error(staffRes?.error ?? "Unable to load staff")
      }
      if (rowsRes.error) {
        throw new Error(rowsRes.error.message)
      }
      setStaff(Array.isArray(staffRes?.staff) ? staffRes.staff : [])
      setRows(Array.isArray(rowsRes.data) ? (rowsRes.data as EscrowRow[]) : [])
    } catch (error) {
      console.error("[v0] Escrow tab load failed:", error)
      setStaff([])
      setRows([])
      showToast("err", "Escrow data could not be loaded. Try Refresh.")
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    loadAll()

    // live updates when payments flip state or staff get reassigned
    const ch = supabase
      .channel("escrow-tab")
      .on("postgres_changes", { event: "*", schema: "public", table: "booking_groups" }, loadAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "booking_payments" }, loadAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "staff" }, loadAll)
      .subscribe()

    const ticker = setInterval(() => {
      // force re-render every minute so countdowns update
      setRows((r) => [...r])
    }, 60_000)

    return () => {
      supabase.removeChannel(ch)
      clearInterval(ticker)
    }
  }, [supabase, loadAll])

  const showToast = (kind: "ok" | "err", text: string) => {
    setToast({ kind, text })
    setTimeout(() => setToast(null), 3500)
  }

  // Shared 403 handler — the Supabase session may have expired; send them
  // back to the standard login page with a return path to /admin.
  const handleForbidden = () => {
    showToast("err", "Session expired. Redirecting to login…")
    setTimeout(() => {
      window.location.href = "/auth/login?next=/admin"
    }, 1200)
  }

  // ----- Staff CRUD -----
  const saveStaff = async () => {
    if (!editingStaff?.name?.trim() || !editingStaff?.whatsapp?.trim()) {
      showToast("err", "Name and WhatsApp number are required.")
      return
    }
    const method = editingStaff.id ? "PATCH" : "POST"
    const res = await fetch("/api/admin/staff", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingStaff),
    })
    if (res.status === 403) {
      handleForbidden()
      return
    }
    const data = await res.json()
    if (!res.ok) {
      showToast("err", data?.error ?? "Save failed")
      return
    }
    showToast("ok", editingStaff.id ? "Staff updated" : "Staff added")
    setEditingStaff(null)
    setShowStaffForm(false)
    loadAll()
  }

  const deactivateStaff = async (id: string) => {
    if (!confirm("Deactivate this staff member? Past assignments stay on record.")) return
    const res = await fetch(`/api/admin/staff?id=${id}`, { method: "DELETE" })
    if (res.status === 403) {
      handleForbidden()
      return
    }
    if (res.ok) {
      showToast("ok", "Staff deactivated")
      loadAll()
    } else {
      showToast("err", "Could not deactivate")
    }
  }

  // ----- Escrow actions -----
  const callEscrow = async (body: Record<string, unknown>) => {
    const groupId = body.groupId as string
    setBusy(groupId)
    try {
      const res = await fetch("/api/admin/escrow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (res.status === 403) {
        handleForbidden()
        return false
      }
      const data = await res.json()
      if (!res.ok) {
        showToast("err", data?.error ?? "Action failed")
        return false
      }
      showToast("ok", "Done")
      await loadAll()
      return true
    } finally {
      setBusy(null)
    }
  }

  const releaseFunds = (r: EscrowRow) => {
    if (!confirm(`Release ${naira(r.amount_collected)} to the landlord of ${r.accommodation_name}?`)) return
    return callEscrow({ action: "release", groupId: r.group_id })
  }
  const refundAll = (r: EscrowRow) => {
    const reason = prompt("Reason for refund?", "Apartment did not match listing")
    if (!reason) return
    return callEscrow({ action: "refund", groupId: r.group_id, reason })
  }
  const assignStaff = (r: EscrowRow, staffId: string) =>
    callEscrow({ action: "assign_staff", groupId: r.group_id, staffId })
  const setInspection = (r: EscrowRow) => {
    const raw = prompt(
      "Inspection hours (0 to disable / release immediately, 1–720 otherwise):",
      String(r.inspection_hours ?? 72),
    )
    if (raw === null) return
    const hours = Number(raw)
    if (!Number.isFinite(hours) || hours < 0 || hours > 720) {
      showToast("err", "Hours must be 0–720")
      return
    }
    return callEscrow({ action: "set_inspection", groupId: r.group_id, hours })
  }

  // ----- Filtering -----
  const filtered = rows.filter((r) => {
    if (statusFilter !== "all" && r.inspection_status !== statusFilter) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      String(r.group_code ?? "").toLowerCase().includes(q) ||
      String(r.accommodation_name ?? "").toLowerCase().includes(q) ||
      String(r.assigned_staff_name ?? "").toLowerCase().includes(q)
    )
  })

  const activeStaff = staff.filter((s) => s.is_active)

  return (
    <div className="space-y-8">
      {/* --- toast --- */}
      {toast && (
        <div
          className={`fixed top-20 right-6 z-50 px-4 py-2.5 rounded-xl border text-sm font-medium ${
            toast.kind === "ok"
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
              : "bg-rose-500/10 text-rose-300 border-rose-500/30"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* =====================================================
          SECTION 1 — Staff directory
         ===================================================== */}
      <section className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <ShieldCheck size={18} className="text-cyan-400" />
              Tobix Staff
            </h2>
            <p className="text-xs text-slate-400">
              People you can assign to booking groups for in-person apartment inspections.
            </p>
          </div>
          <button
            onClick={() => {
              setEditingStaff({ role: "inspection_agent", is_active: true })
              setShowStaffForm(true)
            }}
            className="flex items-center gap-1.5 text-sm bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg transition-colors"
          >
            <UserPlus size={14} /> Add staff
          </button>
        </div>

        {showStaffForm && editingStaff && (
          <div className="bg-slate-950/60 border border-slate-700/50 rounded-xl p-4 mb-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="text-xs text-slate-400">
              Name
              <input
                type="text"
                value={editingStaff.name ?? ""}
                onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })}
                className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/50"
              />
            </label>
            <label className="text-xs text-slate-400">
              WhatsApp (e.g. +2348031234567)
              <input
                type="text"
                value={editingStaff.whatsapp ?? ""}
                onChange={(e) => setEditingStaff({ ...editingStaff, whatsapp: e.target.value })}
                className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/50"
              />
            </label>
            <label className="text-xs text-slate-400">
              Role
              <select
                value={editingStaff.role ?? "inspection_agent"}
                onChange={(e) => setEditingStaff({ ...editingStaff, role: e.target.value })}
                className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/50"
              >
                <option value="inspection_agent">Inspection agent</option>
                <option value="admin">Admin</option>
                <option value="landlord_agent">Landlord agent</option>
              </select>
            </label>
            <label className="text-xs text-slate-400">
              Coverage area
              <input
                type="text"
                value={editingStaff.coverage_area ?? ""}
                onChange={(e) => setEditingStaff({ ...editingStaff, coverage_area: e.target.value })}
                placeholder="e.g. Oye-Ekiti, Ikole, All"
                className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/50"
              />
            </label>
            <label className="text-xs text-slate-400 md:col-span-2">
              Notes (internal)
              <textarea
                value={editingStaff.notes ?? ""}
                onChange={(e) => setEditingStaff({ ...editingStaff, notes: e.target.value })}
                rows={2}
                className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/50"
              />
            </label>
            <div className="md:col-span-2 flex items-center gap-2 justify-end">
              <button
                onClick={() => {
                  setShowStaffForm(false)
                  setEditingStaff(null)
                }}
                className="px-3 py-1.5 rounded-lg text-sm bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveStaff}
                className="px-3 py-1.5 rounded-lg text-sm bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-medium transition-colors"
              >
                {editingStaff.id ? "Save changes" : "Add staff"}
              </button>
            </div>
          </div>
        )}

        {staff.length === 0 ? (
          <div className="text-center py-8 text-sm text-slate-500 border border-dashed border-slate-700 rounded-xl">
            No staff yet. Add yourself as the first inspection agent.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {staff.map((s) => (
              <div
                key={s.id}
                className={`rounded-xl border p-3 flex items-start justify-between gap-3 ${
                  s.is_active
                    ? "bg-slate-950/50 border-slate-700/70"
                    : "bg-slate-900/30 border-slate-800 opacity-60"
                }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{s.name}</p>
                  <p className="text-xs text-slate-400 truncate">{s.whatsapp}</p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 mt-1">
                    {(s.role ?? "staff").replaceAll("_", " ")}
                    {s.coverage_area ? ` · ${s.coverage_area}` : ""}
                  </p>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    onClick={() => {
                      setEditingStaff(s)
                      setShowStaffForm(true)
                    }}
                    className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300"
                    title="Edit"
                  >
                    <Pencil size={12} />
                  </button>
                  {s.is_active && (
                    <button
                      onClick={() => deactivateStaff(s.id)}
                      className="p-1.5 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                      title="Deactivate"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* =====================================================
          SECTION 2 — Escrow controls for booking groups
         ===================================================== */}
      <section className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <HandCoins size={18} className="text-cyan-400" />
              Escrow &amp; Inspection Control
            </h2>
            <p className="text-xs text-slate-400">
              Funds are held by Tobix until you release them. Default inspection window:
              72h (admin-configurable per group).
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search code, apartment, staff..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-slate-900/80 border border-slate-700 rounded-lg text-xs pl-7 pr-3 py-1.5 focus:outline-none focus:border-cyan-400/50"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="bg-slate-900/80 border border-slate-700 rounded-lg text-xs px-2 py-1.5 focus:outline-none focus:border-cyan-400/50"
            >
              <option value="all">All inspection states</option>
              <option value="not_started">Not started</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="rejected">Rejected</option>
              <option value="auto_released">Auto-released</option>
            </select>
            <button
              onClick={loadAll}
              className="flex items-center gap-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1.5 rounded-lg transition-colors"
            >
              <RefreshCw size={11} /> Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-10 text-sm text-slate-500">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-8 text-center">
            <Users2 size={24} className="mx-auto text-slate-600 mb-2" />
            <p className="text-sm">No groups match the current filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {filtered.map((r) => {
              const totalDue = Number(r.total_price ?? 0)
              const collectedPct = totalDue
                ? Math.min(100, Math.round((Number(r.amount_collected) / totalDue) * 100))
                : 0
              const hasCollected = Number(r.amount_collected) > 0 && r.released_count === 0 && r.refunded_count === 0
              const isBusy = busy === r.group_id
              return (
                <div
                  key={r.group_id}
                  className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-cyan-400 tracking-wider">
                          {r.group_code}
                        </span>
                        <span
                          className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${inspectionBadge(r.inspection_status)}`}
                        >
                          {String(r.inspection_status ?? "not_started").replaceAll("_", " ")}
                        </span>
                      </div>
                      <p className="text-sm text-white truncate">
                        {r.accommodation_name ?? "Unknown apartment"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {r.current_occupants}/{r.max_occupants} occupants ·{" "}
                        {r.paid_count} paid · {r.released_count} released ·{" "}
                        {r.refunded_count} refunded
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-emerald-400 font-semibold text-sm">
                        {naira(r.amount_collected)}
                      </p>
                      <p className="text-[11px] text-slate-500">of {naira(totalDue)}</p>
                    </div>
                  </div>

                  {/* collection bar */}
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-400 transition-all"
                      style={{ width: `${collectedPct}%` }}
                    />
                  </div>

                  {/* inspection countdown */}
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <Clock size={12} />
                    <span>
                      Inspection window:{" "}
                      <span className="text-slate-200">
                        {r.inspection_hours === 0
                          ? "disabled"
                          : `${r.inspection_hours ?? 72}h`}
                      </span>
                      {r.inspection_deadline && r.inspection_status === "pending" && (
                        <> · {countdown(r.inspection_deadline)}</>
                      )}
                    </span>
                  </div>

                  {/* staff assignment */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500 shrink-0">Staff:</span>
                    <select
                      disabled={isBusy || activeStaff.length === 0}
                      value={r.assigned_staff_id ?? ""}
                      onChange={(e) => e.target.value && assignStaff(r, e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 focus:outline-none focus:border-cyan-400/50 disabled:opacity-50"
                    >
                      <option value="">
                        {activeStaff.length === 0 ? "Add staff above first" : "Assign staff…"}
                      </option>
                      {activeStaff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.whatsapp}){s.coverage_area ? ` · ${s.coverage_area}` : ""}
                        </option>
                      ))}
                    </select>
                    {r.assigned_staff_name && (
                      <span className="text-emerald-400 shrink-0">
                        <CheckCircle2 size={12} className="inline mr-1" />
                        {r.assigned_staff_name.split(" ")[0]}
                      </span>
                    )}
                  </div>

                  {/* actions */}
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    <button
                      onClick={() => setInspection(r)}
                      disabled={isBusy}
                      className="flex items-center gap-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Clock size={11} /> Set hours
                    </button>
                    <button
                      onClick={() => releaseFunds(r)}
                      disabled={isBusy || !hasCollected}
                      className="flex items-center gap-1 text-xs bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      title={!hasCollected ? "Nothing paid to release" : "Release funds to landlord"}
                    >
                      <CheckCircle2 size={11} /> Release
                    </button>
                    <button
                      onClick={() => refundAll(r)}
                      disabled={isBusy || !hasCollected}
                      className="flex items-center gap-1 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Undo2 size={11} /> Refund
                    </button>
                    <a
                      href={`/booking/${r.group_code}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 px-2.5 py-1.5 rounded-lg transition-colors"
                    >
                      View page
                    </a>
                  </div>

                  {r.funds_released_at && (
                    <p className="text-[11px] text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 size={11} /> Released{" "}
                      {new Date(r.funds_released_at).toLocaleString("en-NG")}
                    </p>
                  )}
                  {r.refunded_count > 0 && (
                    <p className="text-[11px] text-rose-400 flex items-center gap-1">
                      <XCircle size={11} /> {r.refunded_count} slot(s) refunded
                    </p>
                  )}
                  {!r.assigned_staff_id && r.paid_count > 0 && r.inspection_status === "pending" && (
                    <p className="text-[11px] text-amber-400 flex items-center gap-1">
                      <AlertTriangle size={11} /> Needs staff assignment — inspection clock is ticking.
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
