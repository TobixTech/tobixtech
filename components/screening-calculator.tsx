"use client"

/**
 * FUOYE Screening Points Calculator
 * ──────────────────────────────────
 * Reusable, drop-in modal for computing a candidate's FUOYE
 * screening aggregate. FUOYE does NOT run a Post-UTME exam — they
 * screen with a fixed formula combining UTME, O'Level grades and
 * sittings. Total = 100.
 *
 *   UTME (60 pts max)    = (UTME score / 400) × 60
 *   O'Level (30 pts max) = sum of best 5 credits
 *     A1=6 · B2=5 · B3=4 · C4=3 · C5=2 · C6=1
 *   Sittings (10 pts max)
 *     1 sitting=10 · 2 sittings=6
 *
 * The calculator now ships with:
 *   • A live-fetched, searchable department picker (every FUOYE
 *     dept and its current screening point loaded from
 *     /api/screening/departments via SWR).
 *   • Pre-selection. Department cards across the site can render a
 *     trigger that opens the dialog with their dept already chosen
 *     (via the `targetDeptId` prop / context.open argument).
 *   • Dept-aware advice. Once a target is set, all verdict copy is
 *     specific to that dept's screening point — including the
 *     "very close miss" honesty callout the user explicitly asked
 *     for.
 *   • Multiple deterministic variants per outcome tier so the same
 *     numbers always show the same advice but adjusting any input
 *     varies the message.
 *
 * Three exports:
 *   • <ScreeningCalculatorProvider />  — mount once at the root
 *   • <ScreeningCalculatorButton />    — default button trigger
 *   • <ScreeningCalculatorInline />    — inline link for $Cal$ shortcode
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  Calculator,
  X,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Search,
  Check,
  AlertTriangle,
  AlertOctagon,
  Heart,
} from "lucide-react"
import Link from "next/link"
import useSWR from "swr"
import {
  generateAdvice,
  type Department as AdviceDept,
  type AdviceResult,
} from "@/lib/screening-advice"

// ─── Formula constants (single source of truth) ──────────────────
const GRADE_POINTS: Record<string, number> = {
  A1: 6,
  B2: 5,
  B3: 4,
  C4: 3,
  C5: 2,
  C6: 1,
  F9: 0,
}
const GRADE_OPTIONS = ["A1", "B2", "B3", "C4", "C5", "C6", "F9"] as const
const SITTING_POINTS: Record<1 | 2, number> = { 1: 10, 2: 6 }

const DEFAULT_SUBJECTS = [
  "English Language",
  "Mathematics",
  "Subject 3",
  "Subject 4",
  "Subject 5",
] as const

function calcUtmePoints(utme: number): number {
  if (!Number.isFinite(utme) || utme <= 0) return 0
  const clamped = Math.min(400, Math.max(0, utme))
  return Math.round((clamped / 400) * 60 * 100) / 100
}
function calcOLevelPoints(grades: string[]): number {
  return grades.reduce((sum, g) => sum + (GRADE_POINTS[g] ?? 0), 0)
}

// ─── Shared dialog context ───────────────────────────────────────
type OpenOpts = { targetDeptId?: string }
type CalcCtx = { open: (opts?: OpenOpts) => void }
const ScreeningCalcContext = createContext<CalcCtx | null>(null)

export function ScreeningCalculatorProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [pendingDeptId, setPendingDeptId] = useState<string | undefined>(undefined)

  const open = useCallback((opts?: OpenOpts) => {
    setPendingDeptId(opts?.targetDeptId)
    setIsOpen(true)
  }, [])

  const value = useMemo<CalcCtx>(() => ({ open }), [open])

  return (
    <ScreeningCalcContext.Provider value={value}>
      {children}
      <ScreeningCalculatorDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        initialDeptId={pendingDeptId}
      />
    </ScreeningCalcContext.Provider>
  )
}

function useScreeningCalc() {
  return useContext(ScreeningCalcContext)
}

// ─── Triggers ────────────────────────────────────────────────────
export function ScreeningCalculatorButton({
  className,
  size = "default",
  label = "Calculate Screening Points",
  showIcon = true,
  targetDeptId,
}: {
  className?: string
  size?: "sm" | "default" | "lg"
  label?: string
  showIcon?: boolean
  /**
   * Optional FUOYE dept id. When provided, clicking the trigger
   * opens the calculator with this dept pre-selected so the
   * candidate doesn't have to search again.
   */
  targetDeptId?: string
}) {
  const ctx = useScreeningCalc()
  const [fallbackOpen, setFallbackOpen] = useState(false)

  const sizeCls =
    size === "sm"
      ? "px-3 py-1.5 text-xs gap-1.5"
      : size === "lg"
      ? "px-5 py-3 text-sm gap-2"
      : "px-4 py-2 text-xs gap-1.5"

  const handleClick = () => {
    if (ctx) ctx.open({ targetDeptId })
    else setFallbackOpen(true)
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          className ??
          `inline-flex items-center font-semibold rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-900 transition-colors ${sizeCls}`
        }
      >
        {showIcon && <Calculator size={size === "lg" ? 16 : 13} />}
        {label}
      </button>
      {!ctx && (
        <ScreeningCalculatorDialog
          open={fallbackOpen}
          onOpenChange={setFallbackOpen}
          initialDeptId={targetDeptId}
        />
      )}
    </>
  )
}

export function ScreeningCalculatorInline({
  children,
  targetDeptId,
}: {
  children?: ReactNode
  targetDeptId?: string
}) {
  const ctx = useScreeningCalc()
  const [fallbackOpen, setFallbackOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => (ctx ? ctx.open({ targetDeptId }) : setFallbackOpen(true))}
        className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 underline underline-offset-2 decoration-cyan-400/40 hover:decoration-cyan-400 font-semibold transition-colors"
      >
        <Calculator size={13} />
        {children ?? "Calculate your screening points"}
      </button>
      {!ctx && (
        <ScreeningCalculatorDialog
          open={fallbackOpen}
          onOpenChange={setFallbackOpen}
          initialDeptId={targetDeptId}
        />
      )}
    </>
  )
}

// ─── SWR fetcher ─────────────────────────────────────────────────
const fetcher = (url: string) => fetch(url).then((r) => r.json())

// ─── The actual dialog ───────────────────────────────────────────
export function ScreeningCalculatorDialog({
  open,
  onOpenChange,
  initialDeptId,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  initialDeptId?: string
}) {
  // Fetch dept list lazily — only when the dialog is first opened.
  // SWR will keep it cached for subsequent opens.
  const { data: deptResp } = useSWR<{ departments: AdviceDept[] }>(
    open ? "/api/screening/departments" : null,
    fetcher,
    { revalidateOnFocus: false, dedupingInterval: 600_000 },
  )
  const departments = deptResp?.departments ?? []

  // Form state
  const [utme, setUtme] = useState<string>("")
  const [grades, setGrades] = useState<string[]>(["A1", "A1", "B2", "B2", "B3"])
  const [sittings, setSittings] = useState<1 | 2>(1)
  const [showFormula, setShowFormula] = useState(false)

  // Department picker state
  const [selectedDeptId, setSelectedDeptId] = useState<string | undefined>(initialDeptId)
  const [deptSearch, setDeptSearch] = useState("")
  const [pickerOpen, setPickerOpen] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)

  // Sync incoming prop changes (e.g. dept-card click after dialog already opened once)
  useEffect(() => {
    if (open && initialDeptId !== undefined) {
      setSelectedDeptId(initialDeptId)
      setPickerOpen(false)
    }
  }, [open, initialDeptId])

  // Lock body scroll
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  // ESC to close
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false)
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [open, onOpenChange])

  // Click outside to close picker dropdown (without closing dialog)
  useEffect(() => {
    if (!pickerOpen) return
    const onDoc = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false)
      }
    }
    document.addEventListener("mousedown", onDoc)
    return () => document.removeEventListener("mousedown", onDoc)
  }, [pickerOpen])

  if (!open) return null

  const utmeNum = Number(utme)
  const utmePts = calcUtmePoints(utmeNum)
  const oLevelPts = calcOLevelPoints(grades)
  const sittingPts = SITTING_POINTS[sittings]
  const total = Math.round((utmePts + oLevelPts + sittingPts) * 100) / 100

  const selectedDept = departments.find((d) => d.id === selectedDeptId) ?? null
  const facultySiblings = selectedDept
    ? departments.filter((d) => d.faculty_id === selectedDept.faculty_id)
    : []

  const advice: AdviceResult = generateAdvice({
    utme: utmeNum,
    utmePts,
    oLevelPts,
    sittingPts,
    sittings,
    total,
    dept: selectedDept,
    facultySiblings,
  })

  const filteredDepts = (() => {
    const q = deptSearch.trim().toLowerCase()
    if (!q) return departments
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.faculty_name?.toLowerCase().includes(q) ?? false),
    )
  })()

  const updateGrade = (idx: number, g: string) => {
    setGrades((prev) => prev.map((p, i) => (i === idx ? g : p)))
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="screening-calc-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        onClick={() => onOpenChange(false)}
        aria-label="Close calculator"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />

      {/* Panel */}
      <div className="relative w-full sm:max-w-lg bg-[#0b1220] border border-slate-700/60 sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[#0b1220]/95 backdrop-blur border-b border-slate-800 px-5 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-400/15 border border-cyan-400/30 flex items-center justify-center">
              <Calculator size={16} className="text-cyan-400" />
            </div>
            <div>
              <h2 id="screening-calc-title" className="text-white font-bold text-sm leading-tight">
                FUOYE Screening Calculator
              </h2>
              <p className="text-slate-500 text-[11px]">UTME + O&apos;Level + Sittings = 100 pts</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* ── Department picker ───────────────────────────── */}
          <div ref={pickerRef}>
            <label className="block text-white text-sm font-semibold mb-2">
              Target department
              <span className="text-slate-500 font-normal text-xs ml-1">
                (so Tobix can give real, dept-specific advice)
              </span>
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                className="w-full bg-slate-900 border border-slate-700 hover:border-slate-600 rounded-xl px-4 py-3 text-left text-sm focus:outline-none focus:border-cyan-400 flex items-center justify-between gap-3"
                aria-haspopup="listbox"
                aria-expanded={pickerOpen}
              >
                <span className={selectedDept ? "text-white" : "text-slate-500"}>
                  {selectedDept ? (
                    <>
                      <span className="font-semibold">{selectedDept.name}</span>
                      <span className="text-slate-500 ml-1.5 text-xs">
                        · screens at {selectedDept.screening_point}
                      </span>
                    </>
                  ) : (
                    "Choose a department to see real advice"
                  )}
                </span>
                <ChevronDown size={14} className="text-slate-500 shrink-0" />
              </button>

              {pickerOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-[#0b1220] border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-20">
                  <div className="p-2 border-b border-slate-800">
                    <div className="relative">
                      <Search
                        size={13}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        type="text"
                        autoFocus
                        value={deptSearch}
                        onChange={(e) => setDeptSearch(e.target.value)}
                        placeholder="Search department or faculty…"
                        className="w-full bg-slate-900/60 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/50"
                      />
                    </div>
                  </div>
                  <div className="max-h-64 overflow-y-auto" role="listbox">
                    {selectedDeptId && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDeptId(undefined)
                          setPickerOpen(false)
                          setDeptSearch("")
                        }}
                        className="w-full text-left px-4 py-2 text-xs text-slate-400 hover:bg-slate-800/60 border-b border-slate-800"
                      >
                        Clear selection
                      </button>
                    )}
                    {!deptResp ? (
                      <p className="px-4 py-3 text-xs text-slate-500">Loading departments…</p>
                    ) : filteredDepts.length === 0 ? (
                      <p className="px-4 py-3 text-xs text-slate-500">No matches.</p>
                    ) : (
                      filteredDepts.map((d) => {
                        const sel = d.id === selectedDeptId
                        return (
                          <button
                            key={d.id}
                            type="button"
                            role="option"
                            aria-selected={sel}
                            onClick={() => {
                              setSelectedDeptId(d.id)
                              setPickerOpen(false)
                              setDeptSearch("")
                            }}
                            className={`w-full text-left px-4 py-2.5 hover:bg-slate-800/60 transition-colors flex items-start justify-between gap-3 ${sel ? "bg-cyan-400/[0.06]" : ""}`}
                          >
                            <div className="min-w-0">
                              <p className="text-white text-xs font-semibold truncate">
                                {d.name}
                              </p>
                              {d.faculty_name && (
                                <p className="text-slate-500 text-[11px] truncate">
                                  {d.faculty_name}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-cyan-400 text-[11px] font-semibold">
                                {d.screening_point}
                              </span>
                              {sel && <Check size={13} className="text-cyan-400" />}
                            </div>
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
            {selectedDept && (
              <p className="text-slate-500 text-[11px] mt-1.5">
                {selectedDept.faculty_name} · JAMB cut-off {selectedDept.jamb_cutoff} · screens at{" "}
                {selectedDept.screening_point}/100
              </p>
            )}
          </div>

          {/* UTME score */}
          <div>
            <label htmlFor="utme-score" className="block text-white text-sm font-semibold mb-2">
              Your UTME score
              <span className="text-slate-500 font-normal text-xs ml-1">(out of 400)</span>
            </label>
            <input
              id="utme-score"
              type="number"
              min={0}
              max={400}
              inputMode="numeric"
              value={utme}
              onChange={(e) => setUtme(e.target.value)}
              placeholder="e.g. 245"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white text-base focus:outline-none focus:border-cyan-400 placeholder:text-slate-600"
            />
            {utme && (
              <p className="text-cyan-400 text-xs mt-1.5">
                = {utmePts} UTME points <span className="text-slate-500">/ 60 max</span>
              </p>
            )}
          </div>

          {/* O'Level grades */}
          <div>
            <label className="block text-white text-sm font-semibold mb-2">
              Your O&apos;Level grades
              <span className="text-slate-500 font-normal text-xs ml-1">
                (best 5 relevant subjects)
              </span>
            </label>
            <div className="space-y-2">
              {DEFAULT_SUBJECTS.map((subj, i) => (
                <div key={subj} className="flex items-center gap-2">
                  <span className="text-slate-400 text-xs flex-1 truncate">{subj}</span>
                  <select
                    value={grades[i]}
                    onChange={(e) => updateGrade(i, e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-cyan-400 min-w-[88px]"
                    aria-label={`Grade for ${subj}`}
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g} ({GRADE_POINTS[g]} pt{GRADE_POINTS[g] === 1 ? "" : "s"})
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <p className="text-cyan-400 text-xs mt-2">
              = {oLevelPts} O&apos;Level points <span className="text-slate-500">/ 30 max</span>
            </p>
          </div>

          {/* Sittings */}
          <div>
            <label className="block text-white text-sm font-semibold mb-2">
              Number of O&apos;Level sittings
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[1, 2].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSittings(n as 1 | 2)}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                    sittings === n
                      ? "bg-cyan-400/15 border-cyan-400 text-cyan-300"
                      : "bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600"
                  }`}
                >
                  {n} sitting{n === 1 ? "" : "s"} · {SITTING_POINTS[n as 1 | 2]} pts
                </button>
              ))}
            </div>
            <p className="text-cyan-400 text-xs mt-2">
              = {sittingPts} sitting points <span className="text-slate-500">/ 10 max</span>
            </p>
          </div>

          {/* ── Verdict + dept-aware advice ─────────────────── */}
          <div className={`rounded-2xl border p-4 ${advice.tone}`}>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <Sparkles size={14} />
              <span className="font-bold text-sm">{advice.headline}</span>
              <span className="ml-auto text-[10px] uppercase tracking-wider font-bold opacity-70 px-2 py-0.5 rounded-full bg-black/20">
                {advice.badge}
              </span>
            </div>
            <p className="text-xs leading-relaxed opacity-90">{advice.body}</p>

            {/* Score breakdown */}
            {utme && (
              <div className="mt-3 pt-3 border-t border-current/20 grid grid-cols-4 gap-2 text-center">
                <div>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">UTME</p>
                  <p className="font-bold text-sm">{utmePts}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">O&apos;Level</p>
                  <p className="font-bold text-sm">{oLevelPts}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">Sitting</p>
                  <p className="font-bold text-sm">{sittingPts}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">Total</p>
                  <p className="font-bold text-sm">{total}</p>
                </div>
              </div>
            )}
          </div>

          {/* ── Tobix advice callout (very close miss / below) ─ */}
          {advice.callout && (
            <div
              className={`rounded-2xl border p-4 ${
                advice.callout.kind === "warning"
                  ? "bg-amber-400/[0.06] border-amber-400/30"
                  : advice.callout.kind === "danger"
                  ? "bg-rose-400/[0.06] border-rose-400/30"
                  : "bg-emerald-400/[0.06] border-emerald-400/30"
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center ${
                    advice.callout.kind === "warning"
                      ? "bg-amber-400/15 text-amber-300"
                      : advice.callout.kind === "danger"
                      ? "bg-rose-400/15 text-rose-300"
                      : "bg-emerald-400/15 text-emerald-300"
                  }`}
                >
                  {advice.callout.kind === "warning" ? (
                    <AlertTriangle size={15} />
                  ) : advice.callout.kind === "danger" ? (
                    <AlertOctagon size={15} />
                  ) : (
                    <Heart size={15} />
                  )}
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-bold mb-1 ${
                      advice.callout.kind === "warning"
                        ? "text-amber-200"
                        : advice.callout.kind === "danger"
                        ? "text-rose-200"
                        : "text-emerald-200"
                    }`}
                  >
                    {advice.callout.title}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-300">{advice.callout.body}</p>
                </div>
              </div>
            </div>
          )}

          {/* ── Suggested alternatives in same faculty ──────── */}
          {advice.alternatives && advice.alternatives.length > 0 && (
            <div className="rounded-2xl border border-slate-700/60 bg-slate-900/40 p-4">
              <p className="text-white text-sm font-semibold mb-2">
                Departments your aggregate already clears
                {selectedDept?.faculty_name && (
                  <span className="text-slate-500 font-normal text-xs ml-1">
                    (in {selectedDept.faculty_name})
                  </span>
                )}
              </p>
              <ul className="space-y-1.5">
                {advice.alternatives.map((a) => (
                  <li
                    key={a.name}
                    className="flex items-center justify-between gap-3 bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-2"
                  >
                    <span className="text-slate-300 text-xs truncate">{a.name}</span>
                    <span className="text-cyan-400 text-xs font-semibold shrink-0">
                      {a.screening_point}/100
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-slate-500 text-[11px] mt-2 leading-relaxed">
                Use JAMB&apos;s Change of Course window. A degree from FUOYE counts — the specific
                department label matters less than getting in this year.
              </p>
            </div>
          )}

          {/* Formula explainer */}
          <div className="border border-slate-800 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowFormula((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/[0.02] transition-colors"
              aria-expanded={showFormula}
            >
              <span className="text-white text-sm font-semibold">
                How FUOYE calculates screening
              </span>
              {showFormula ? (
                <ChevronUp size={16} className="text-slate-400" />
              ) : (
                <ChevronDown size={16} className="text-slate-400" />
              )}
            </button>
            {showFormula && (
              <div className="px-4 pb-4 text-xs text-slate-400 leading-relaxed space-y-2 border-t border-slate-800">
                <p className="pt-3">
                  FUOYE does <strong className="text-white">not</strong> run a separate Post-UTME
                  exam. They screen using a fixed formula, totalling 100 points:
                </p>
                <div className="bg-slate-900/60 rounded-lg p-3 space-y-1.5 font-mono text-[11px] text-slate-300">
                  <p>
                    UTME points = (UTME score / 400) × 60{" "}
                    <span className="text-slate-500">/* max 60 */</span>
                  </p>
                  <p>
                    O&apos;Level points = sum of best 5 credits{" "}
                    <span className="text-slate-500">/* max 30 */</span>
                  </p>
                  <p>Sitting points = 10 (1 sitting) or 6 (2 sittings)</p>
                  <p className="text-cyan-400 pt-1">
                    Aggregate = UTME + O&apos;Level + Sittings
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-1.5 mt-2">
                  {GRADE_OPTIONS.filter((g) => g !== "F9").map((g) => (
                    <div
                      key={g}
                      className="bg-slate-900/60 rounded-md px-2 py-1.5 text-center"
                    >
                      <span className="text-white font-bold">{g}</span>
                      <span className="text-slate-500 ml-1">{GRADE_POINTS[g]}pt</span>
                    </div>
                  ))}
                </div>
                <p className="pt-1">
                  A credit pass in <strong className="text-white">English</strong> and{" "}
                  <strong className="text-white">Mathematics</strong> is mandatory for FUOYE
                  clearance regardless of your aggregate.
                </p>
              </div>
            )}
          </div>

          {/* Action footer */}
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href="/admission"
              onClick={() => onOpenChange(false)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-900 text-xs font-bold rounded-xl px-4 py-2.5 transition-colors"
            >
              See dept cut-offs <ExternalLink size={11} />
            </Link>
            <Link
              href="/jamb-guide"
              onClick={() => onOpenChange(false)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold rounded-xl px-4 py-2.5 transition-colors"
            >
              JAMB → FUOYE guide
            </Link>
          </div>
          <p className="text-[10px] text-slate-600 text-center leading-relaxed">
            Calculator built by Ikeh Dominion (FUOYE Software Engineering) · Updated for 2026/2027
            admissions · Verdict bands and admission % are honest analytical estimates based on past
            FUOYE intake patterns and may vary year-to-year.
          </p>
        </div>
      </div>
    </div>
  )
}
