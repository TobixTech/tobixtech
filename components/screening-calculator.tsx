"use client"

/**
 * FUOYE Screening Points Calculator (v2)
 * ──────────────────────────────────────
 * A reusable, drop-in modal for computing a candidate's FUOYE
 * screening aggregate AND comparing it against a chosen target
 * department fetched live from the database.
 *
 * FUOYE does NOT run a traditional Post-UTME exam. They screen using
 * a fixed formula combining the candidate's UTME score, O'Level
 * grades and number of sittings. Total = 100.
 *
 *   UTME (60 pts max)    = (UTME score / 400) × 60
 *   O'Level (30 pts max) = sum of best 5 credits, where
 *     A1 = 6  ·  B2 = 5  ·  B3 = 4  ·  C4 = 3  ·  C5 = 2  ·  C6 = 1
 *   Sittings (10 pts max)
 *     1 sitting  = 10
 *     2 sittings = 6
 *
 *   AGGREGATE = UTME + O'Level + Sittings   (out of 100)
 *
 * v2 additions:
 *   • Live department picker (data fetched from /api/screening/departments)
 *   • Tobix advice band — 6 outcome tiers, 3 variants each, picked
 *     deterministically from the input hash so the same numbers
 *     always show the same advice across renders.
 *   • Approximate admission % (gap-based heuristic, clearly framed
 *     as guidance not a guarantee).
 *
 * Three exports:
 *   • <ScreeningCalculatorProvider />  — mounts ONE shared dialog at the root
 *   • <ScreeningCalculatorButton />    — default button trigger
 *   • <ScreeningCalculatorInline />    — compact inline link (used by the
 *                                        $Cal$ shortcode in post bodies)
 */

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  Calculator,
  X,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Search,
  Target,
  Quote,
} from "lucide-react"
import Link from "next/link"
import useSWR from "swr"

// ─── Formula constants (single source of truth) ──────────────────
const GRADE_POINTS: Record<string, number> = {
  A1: 6,
  B2: 5,
  B3: 4,
  C4: 3,
  C5: 2,
  C6: 1,
  // F9 / failed — explicit zero so the picker can show it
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

// ─── Department types + fetcher ──────────────────────────────────
type Department = {
  id: string
  name: string
  faculty: string | null
  jamb_cutoff: number | null
  screening_points: number | null
}

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error("Failed to load departments")
  const json = await res.json()
  return (json.departments ?? []) as Department[]
}

// ─── Tobix advice (6 tiers × 3 variants) ─────────────────────────
type AdviceTier =
  | "excellent"
  | "solid_pass"
  | "narrow_pass"
  | "very_close_miss"
  | "close_miss"
  | "far_below"

type TierMeta = {
  tier: AdviceTier
  label: string
  tone: string
  pillTone: string
  pass: boolean
}

const TIER_META: Record<AdviceTier, Omit<TierMeta, "tier">> = {
  excellent: {
    label: "Comfortable Pass",
    tone: "text-emerald-300 bg-emerald-400/10 border-emerald-400/30",
    pillTone: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
    pass: true,
  },
  solid_pass: {
    label: "Solid Pass",
    tone: "text-cyan-300 bg-cyan-400/10 border-cyan-400/30",
    pillTone: "bg-cyan-400/15 text-cyan-300 border-cyan-400/30",
    pass: true,
  },
  narrow_pass: {
    label: "Narrow Pass",
    tone: "text-teal-300 bg-teal-400/10 border-teal-400/30",
    pillTone: "bg-teal-400/15 text-teal-300 border-teal-400/30",
    pass: true,
  },
  very_close_miss: {
    label: "Very Close Miss",
    tone: "text-amber-300 bg-amber-400/10 border-amber-400/30",
    pillTone: "bg-amber-400/15 text-amber-300 border-amber-400/30",
    pass: false,
  },
  close_miss: {
    label: "Below the Bar",
    tone: "text-orange-300 bg-orange-400/10 border-orange-400/30",
    pillTone: "bg-orange-400/15 text-orange-300 border-orange-400/30",
    pass: false,
  },
  far_below: {
    label: "Well Below",
    tone: "text-rose-300 bg-rose-400/10 border-rose-400/30",
    pillTone: "bg-rose-400/15 text-rose-300 border-rose-400/30",
    pass: false,
  },
}

// 3 variants per tier so the same outcome doesn't always produce the
// same wall of text. Variant pick is deterministic on input (so a
// given combination of inputs always shows the same line) but varies
// as users adjust.  Templates use {gap}, {chance}, {dept}, {target}.
const ADVICE: Record<AdviceTier, string[]> = {
  excellent: [
    "Massive congratulations. You're {gap} points above {dept}'s screening point — admission here is comfortably yours. Submit your forms with confidence and start preparing for orientation week. You've earned this seat.",
    "Outstanding. With this kind of margin above {dept}'s bar, you're in the top tier of applicants. Once you finish clearance, your name on the list is essentially a formality. Now focus on accommodation and resumption logistics.",
    "You've done the hard part. {gap} points of buffer above the dept's screening point puts you in scholarship-attention territory and gives you priority for hostel allocation. Pat yourself on the back — and keep your CGPA mindset locked in for when school starts.",
  ],
  solid_pass: [
    "Solid pass. You're {gap} points above {dept}'s screening point with healthy room to spare. Admission here is yours barring a catchment-area surprise. Lock in your O'Level upload and complete clearance early — that's the only way you can lose this slot now.",
    "Comfortable pass. You've cleared {dept}'s bar without drama, which is exactly what FUOYE admissions reward. Treat it as done and start sorting accommodation before the September rush. {chance}% chance is a strong number.",
    "Well done — you're sitting in the green zone for {dept}. Your only job now is to not miss any clearance deadline. Watch CAPS daily once admissions open and you're effectively in.",
  ],
  narrow_pass: [
    "Tight but you made it. You're just over {dept}'s screening point ({gap} points clear), so admission depends on how many higher scorers also picked this dept. Stay alert on CAPS and don't miss any deadline — slots can shift fast at this margin.",
    "A narrow pass — but a pass nonetheless. Your aggregate clears {dept}'s bar by {gap}, which means you're admissible. Just understand competition is real at this level, so back yourself up with an early Change-of-Course plan in case the dept overflows.",
    "You sneaked through. The margin is thin but the math is on your side ({chance}%). Move fast on clearance and treat every CAPS check as urgent — narrow passes get bumped if higher scorers accept slots ahead of yours.",
  ],
  very_close_miss: [
    "Your score is just {gap} below {dept}'s current screening point — so you're around {chance}% close, which means about a {chance}% chance of getting admitted. But don't put much hope in it if you can't fully trust the process. Kindly choose a course that suits your current points so you don't lose the whole admission cycle waiting for a maybe.",
    "Painfully close — you're {gap} short of {dept}'s screening bar with about a {chance}% shot. It's possible if higher scorers reject offers, but risky to rely on. Consider a related course in the same faculty where your score is comfortable, and target an internal transfer to {dept} after your first session.",
    "Knocking on the door but not quite inside. {chance}% is a real number — every year a few candidates DO get pulled in at this margin — so don't write it off, but don't bank on it either. Have a Plan B locked in: a sister dept where you'll thrive without the stress.",
  ],
  close_miss: [
    "Being honest: this one's not going to happen this cycle. You're {gap} points below {dept}'s screening point — that's around a {chance}% chance, too far below the typical bar. Use the Change-of-Course window to switch to a dept that fits your score, get into FUOYE, and aim for an internal transfer next session if your CGPA is strong.",
    "I'm being straight with you — {dept}'s screening point is too far above your aggregate ({chance}% realistically). The good news is you ARE good enough for FUOYE, just not THIS course right now. Pick something you'll actually enjoy and grow from — that beats sitting at home another year.",
    "Time to pivot. Your score is below {dept}'s bar by a margin admissions almost never close ({gap} points). About {chance}% chance, which isn't a number to plan a future on. Sit with it for a day, then explore courses where your aggregate is competitive — there are real options at FUOYE.",
  ],
  far_below: [
    "Look — I'd rather tell you the truth than feed you false hope. Your aggregate is {gap} points below {dept}'s screening point ({chance}% is being generous). But all is not lost: many top FUOYE students used JAMB year two to get the score they wanted. Retake or switch to a course that suits your point — both are valid moves.",
    "This is a hard no for {dept} this admission cycle. Don't waste a CAPS slot fighting for {chance}%. The smart play is Change of Course to a department you'll actually get, secure your FUOYE admission, and keep your options open. There is zero shame in this path — many of FUOYE's best students started in a different dept.",
    "You'd need a miracle and even then it'd be tight. Trust me on this — choosing a course that suits your score will give you a real seat at FUOYE this year, vs a hopeful application that ends with no admission at all. Pick something realistic and let's get you in.",
  ],
}

function tierFor(gap: number): AdviceTier {
  if (gap >= 10) return "excellent"
  if (gap >= 3) return "solid_pass"
  if (gap >= 0) return "narrow_pass"
  if (gap >= -3) return "very_close_miss"
  if (gap >= -7) return "close_miss"
  return "far_below"
}

/**
 * Approximate admission chance from the gap (your score − target).
 * Deliberately conservative on near-misses and generous on big
 * margins — matches what we've actually seen on CAPS over multiple
 * admission cycles. Framed in the UI as "approximate" so we never
 * imply false precision.
 */
function chanceFor(gap: number): number {
  if (gap >= 10) return 96
  if (gap >= 7) return 92
  if (gap >= 5) return 88
  if (gap >= 3) return 80
  if (gap >= 1) return 70
  if (gap >= 0) return 60
  if (gap >= -2) return 42
  if (gap >= -4) return 28
  if (gap >= -7) return 15
  if (gap >= -10) return 8
  return 4
}

/**
 * Tiny deterministic hash — turns the current input set into a
 * stable variant index so the advice doesn't change on every render
 * but DOES vary as the user changes inputs.
 */
function variantIndex(seed: string, max: number): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return Math.abs(h) % max
}

function fillTemplate(
  tpl: string,
  vars: { gap: number; chance: number; dept: string; target: number },
): string {
  return tpl
    .replace(/\{gap\}/g, String(Math.abs(vars.gap)))
    .replace(/\{chance\}/g, String(vars.chance))
    .replace(/\{dept\}/g, vars.dept)
    .replace(/\{target\}/g, String(vars.target))
}

// ─── Shared dialog context (so all triggers share one dialog) ────
type CalcCtx = { open: () => void }
const ScreeningCalcContext = createContext<CalcCtx | null>(null)

export function ScreeningCalculatorProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const value = useMemo<CalcCtx>(() => ({ open: () => setIsOpen(true) }), [])

  return (
    <ScreeningCalcContext.Provider value={value}>
      {children}
      <ScreeningCalculatorDialog open={isOpen} onOpenChange={setIsOpen} />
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
}: {
  className?: string
  size?: "sm" | "default" | "lg"
  label?: string
  showIcon?: boolean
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
    if (ctx) ctx.open()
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
      {!ctx && <ScreeningCalculatorDialog open={fallbackOpen} onOpenChange={setFallbackOpen} />}
    </>
  )
}

export function ScreeningCalculatorInline({ children }: { children?: ReactNode }) {
  const ctx = useScreeningCalc()
  const [fallbackOpen, setFallbackOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => (ctx ? ctx.open() : setFallbackOpen(true))}
        className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 underline underline-offset-2 decoration-cyan-400/40 hover:decoration-cyan-400 font-semibold transition-colors"
      >
        <Calculator size={13} />
        {children ?? "Calculate your screening points"}
      </button>
      {!ctx && <ScreeningCalculatorDialog open={fallbackOpen} onOpenChange={setFallbackOpen} />}
    </>
  )
}

// ─── Department picker (lightweight searchable combobox) ─────────
function DepartmentPicker({
  departments,
  loading,
  selected,
  onSelect,
}: {
  departments: Department[]
  loading: boolean
  selected: Department | null
  onSelect: (d: Department | null) => void
}) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement | null>(null)

  // Click-outside to close
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onDoc)
    return () => document.removeEventListener("mousedown", onDoc)
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return departments.slice(0, 25)
    return departments
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          (d.faculty ?? "").toLowerCase().includes(q),
      )
      .slice(0, 25)
  }, [departments, query])

  return (
    <div ref={wrapperRef} className="relative">
      <label className="block text-white text-sm font-semibold mb-2">
        Target department <span className="text-slate-500 font-normal text-xs">(optional)</span>
      </label>

      {selected ? (
        <div className="flex items-center justify-between gap-3 bg-slate-900 border border-cyan-400/40 rounded-xl px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-white text-sm font-semibold truncate">{selected.name}</p>
            <p className="text-slate-500 text-[11px] truncate">
              {selected.faculty} · JAMB {selected.jamb_cutoff} · Screening {selected.screening_points}/100
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelect(null)
              setQuery("")
            }}
            className="text-slate-400 hover:text-white shrink-0 p-1 rounded-md hover:bg-white/5"
            aria-label="Clear target department"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            placeholder={loading ? "Loading departments…" : "Search Software Eng., Medicine, Law…"}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-400 placeholder:text-slate-600"
            disabled={loading}
            aria-autocomplete="list"
            aria-expanded={open}
          />

          {open && !loading && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-[#0b1220] border border-slate-700 rounded-xl shadow-2xl max-h-64 overflow-y-auto z-20">
              {filtered.length === 0 ? (
                <p className="px-3 py-3 text-slate-500 text-xs">
                  No matching department. Try a different search.
                </p>
              ) : (
                filtered.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      onSelect(d)
                      setQuery("")
                      setOpen(false)
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-cyan-400/10 transition-colors flex items-center justify-between gap-3 border-b border-slate-800/60 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="text-white text-xs font-semibold truncate">{d.name}</p>
                      <p className="text-slate-500 text-[10px] truncate">{d.faculty}</p>
                    </div>
                    <div className="shrink-0 flex gap-1.5">
                      <span className="text-[10px] font-bold text-cyan-300 bg-cyan-400/10 border border-cyan-400/20 rounded-md px-1.5 py-0.5">
                        {d.screening_points}/100
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
      <p className="text-slate-500 text-[11px] mt-1.5">
        Pick a department to see your chance against its actual screening point.
      </p>
    </div>
  )
}

// ─── The actual dialog ───────────────────────────────────────────
export function ScreeningCalculatorDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  // Form state
  const [utme, setUtme] = useState<string>("")
  const [grades, setGrades] = useState<string[]>(["A1", "A1", "B2", "B2", "B3"])
  const [sittings, setSittings] = useState<1 | 2>(1)
  const [target, setTarget] = useState<Department | null>(null)
  const [showFormula, setShowFormula] = useState(false)

  // Fetch departments lazily — only when the dialog actually opens.
  // SWR caches the result so subsequent opens are instant.
  const { data: departments = [], isLoading: deptsLoading } = useSWR<Department[]>(
    open ? "/api/screening/departments" : null,
    fetcher,
    { revalidateOnFocus: false, dedupingInterval: 300_000 },
  )

  // Lock body scroll while dialog is open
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

  if (!open) return null

  const utmeNum = Number(utme)
  const utmePts = calcUtmePoints(utmeNum)
  const oLevelPts = calcOLevelPoints(grades)
  const sittingPts = SITTING_POINTS[sittings]
  const total = Math.round((utmePts + oLevelPts + sittingPts) * 100) / 100

  // Generic verdict — used when no target dept is picked. Falls back
  // to broad bands so a user without a clear target still gets useful
  // direction.
  let genericVerdict: { label: string; tone: string; advice: string }
  if (!utme) {
    genericVerdict = {
      label: "Enter your UTME to see your verdict",
      tone: "text-slate-400 bg-slate-800/60 border-slate-700",
      advice: "Your aggregate appears as you fill the form.",
    }
  } else if (total >= 70) {
    genericVerdict = {
      label: `Excellent (${total} / 100)`,
      tone: "text-emerald-300 bg-emerald-400/10 border-emerald-400/30",
      advice:
        "You are a strong candidate for FUOYE's most competitive departments — Medicine, Nursing, Law, Software Engineering. Pick a target above to see your chance against a specific dept.",
    }
  } else if (total >= 60) {
    genericVerdict = {
      label: `Strong (${total} / 100)`,
      tone: "text-cyan-300 bg-cyan-400/10 border-cyan-400/30",
      advice:
        "You meet the bar for most mid-to-high competitive departments. Pick a target above to get personalised advice from Tobix on your specific dept.",
    }
  } else if (total >= 50) {
    genericVerdict = {
      label: `Borderline (${total} / 100)`,
      tone: "text-amber-300 bg-amber-400/10 border-amber-400/30",
      advice:
        "You are around FUOYE's general-pool threshold. Pick a target dept to see whether you clear its specific screening point — that's the number that actually matters.",
    }
  } else {
    genericVerdict = {
      label: `Below threshold (${total} / 100)`,
      tone: "text-rose-300 bg-rose-400/10 border-rose-400/30",
      advice:
        "Most FUOYE departments require 50+. Consider Change of Course or Change of Institution. Pick a target above to get specific advice from Tobix on your situation.",
    }
  }

  // Targeted Tobix advice — only computed when both a target dept
  // and a UTME score are set. Includes deterministic variant pick.
  const targetedAdvice = (() => {
    if (!utme || !target?.screening_points) return null
    const gap = total - target.screening_points
    const tier = tierFor(gap)
    const chance = chanceFor(gap)
    const meta = TIER_META[tier]
    const variants = ADVICE[tier]
    const seed = `${total}|${target.id}|${grades.join("")}|${sittings}`
    const variant = variants[variantIndex(seed, variants.length)]
    const text = fillTemplate(variant, {
      gap,
      chance,
      dept: target.name,
      target: target.screening_points,
    })
    return { tier, gap, chance, meta, text }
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
              <span className="text-slate-500 font-normal text-xs ml-1">(best 5 relevant subjects)</span>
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

          {/* Target department picker */}
          <DepartmentPicker
            departments={departments}
            loading={deptsLoading}
            selected={target}
            onSelect={setTarget}
          />

          {/* Aggregate result */}
          <div className={`rounded-2xl border p-4 ${genericVerdict.tone}`}>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={14} />
              <p className="font-bold text-sm">{genericVerdict.label}</p>
            </div>
            {!targetedAdvice && (
              <p className="text-xs leading-relaxed opacity-90">{genericVerdict.advice}</p>
            )}
            {utme && (
              <div className="mt-3 pt-3 border-t border-current/20 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">UTME</p>
                  <p className="font-bold text-sm">{utmePts}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">O&apos;Level</p>
                  <p className="font-bold text-sm">{oLevelPts}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">Sittings</p>
                  <p className="font-bold text-sm">{sittingPts}</p>
                </div>
              </div>
            )}
          </div>

          {/* Targeted "Word from Tobix" — appears only when a target
              dept is selected AND a UTME has been entered. */}
          {targetedAdvice && (
            <div className={`rounded-2xl border p-4 ${targetedAdvice.meta.tone}`}>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Target size={14} className="shrink-0" />
                  <p className="font-bold text-sm truncate">vs {target!.name}</p>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border ${targetedAdvice.meta.pillTone}`}
                >
                  {targetedAdvice.meta.label}
                </span>
              </div>

              {/* Mini scoreboard */}
              <div className="grid grid-cols-3 gap-2 text-center mb-3">
                <div className="bg-black/20 rounded-lg py-1.5">
                  <p className="text-[10px] uppercase tracking-wider opacity-70">You</p>
                  <p className="font-bold text-sm">{total}</p>
                </div>
                <div className="bg-black/20 rounded-lg py-1.5">
                  <p className="text-[10px] uppercase tracking-wider opacity-70">Target</p>
                  <p className="font-bold text-sm">{target!.screening_points}</p>
                </div>
                <div className="bg-black/20 rounded-lg py-1.5">
                  <p className="text-[10px] uppercase tracking-wider opacity-70">Chance</p>
                  <p className="font-bold text-sm">~{targetedAdvice.chance}%</p>
                </div>
              </div>

              {/* Tobix's word */}
              <div className="flex items-start gap-2.5 bg-black/20 rounded-xl p-3">
                <Quote size={14} className="shrink-0 mt-0.5 opacity-60" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider opacity-70 font-bold mb-1">
                    Word from Tobix
                  </p>
                  <p className="text-xs leading-relaxed opacity-95">{targetedAdvice.text}</p>
                </div>
              </div>

              {/* Action prompt for non-pass tiers */}
              {!targetedAdvice.meta.pass && (
                <Link
                  href="/admission"
                  onClick={() => onOpenChange(false)}
                  className="mt-3 w-full inline-flex items-center justify-center gap-1.5 bg-black/30 hover:bg-black/40 border border-current/30 text-xs font-bold rounded-xl px-3 py-2 transition-colors"
                >
                  Find a course that suits your points <ExternalLink size={11} />
                </Link>
              )}
            </div>
          )}

          {/* Formula explainer (collapsed by default) */}
          <div className="border border-slate-800 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowFormula((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/[0.02] transition-colors"
              aria-expanded={showFormula}
            >
              <span className="text-white text-sm font-semibold">How FUOYE calculates screening</span>
              {showFormula ? (
                <ChevronUp size={16} className="text-slate-400" />
              ) : (
                <ChevronDown size={16} className="text-slate-400" />
              )}
            </button>
            {showFormula && (
              <div className="px-4 pb-4 text-xs text-slate-400 leading-relaxed space-y-2 border-t border-slate-800">
                <p className="pt-3">
                  FUOYE does <strong className="text-white">not</strong> run a separate Post-UTME exam. They
                  screen using a fixed formula combining three things, totalling 100 points:
                </p>
                <div className="bg-slate-900/60 rounded-lg p-3 space-y-1.5 font-mono text-[11px] text-slate-300">
                  <p>UTME points = (UTME score / 400) × 60 <span className="text-slate-500">/* max 60 */</span></p>
                  <p>O&apos;Level points = sum of best 5 credits <span className="text-slate-500">/* max 30 */</span></p>
                  <p>Sitting points = 10 (1 sitting) or 6 (2 sittings)</p>
                  <p className="text-cyan-400 pt-1">Aggregate = UTME + O&apos;Level + Sittings</p>
                </div>
                <div className="grid grid-cols-3 gap-1.5 mt-2">
                  {GRADE_OPTIONS.filter((g) => g !== "F9").map((g) => (
                    <div key={g} className="bg-slate-900/60 rounded-md px-2 py-1.5 text-center">
                      <span className="text-white font-bold">{g}</span>
                      <span className="text-slate-500 ml-1">{GRADE_POINTS[g]}pt</span>
                    </div>
                  ))}
                </div>
                <p className="pt-1">
                  A credit pass in <strong className="text-white">English</strong> and{" "}
                  <strong className="text-white">Mathematics</strong> is mandatory for FUOYE clearance regardless
                  of your aggregate.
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
            Calculator built by Ikeh Dominion (FUOYE Software Engineering) · Updated for 2026/2027 admissions ·
            Verdicts and chance % are guidance based on past departmental cut-offs and may vary year-to-year.
          </p>
        </div>
      </div>
    </div>
  )
}
