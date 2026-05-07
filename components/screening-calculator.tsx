"use client"

/**
 * FUOYE Screening Points Calculator
 * ──────────────────────────────────
 * A reusable, drop-in modal for computing a candidate's FUOYE
 * screening aggregate. FUOYE does NOT run a traditional Post-UTME
 * exam — they screen using a fixed formula combining the candidate's
 * UTME score, O'Level grades and number of sittings. Total = 100.
 *
 *   UTME (60 pts max)   = (UTME score / 400) × 60
 *   O'Level (30 pts max) = sum of best 5 credits, where
 *     A1 = 6  ·  B2 = 5  ·  B3 = 4  ·  C4 = 3  ·  C5 = 2  ·  C6 = 1
 *   Sittings (10 pts max)
 *     1 sitting  = 10
 *     2 sittings = 6
 *
 *   AGGREGATE = UTME + O'Level + Sittings   (out of 100)
 *
 * Source verified against publicly published FUOYE screening
 * formula. Stored as a single source of truth here so updates only
 * need to happen in one place.
 *
 * Three exports:
 *   • <ScreeningCalculatorDialog />  — controlled wrapper
 *   • <ScreeningCalculatorButton />  — default button trigger (any size/variant)
 *   • <ScreeningCalculatorInline />  — compact inline link for use inside
 *                                      post bodies via the $Cal$ shortcode
 *
 * The actual modal UI is rendered once at the document root the
 * first time it opens. Multiple triggers on the same page all share
 * the same dialog state via a tiny React context, so we don't end
 * up mounting N copies of the calculator.
 */

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { Calculator, X, Sparkles, ChevronDown, ChevronUp, ExternalLink } from "lucide-react"
import Link from "next/link"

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

// Default subject lineup is editable. Most FUOYE departments require
// English + Maths + 3 relevant subjects. We label slot 1 & 2 as
// "English" and "Mathematics" because those are universal at FUOYE
// (and a credit pass in both is mandatory for clearance).
const DEFAULT_SUBJECTS = [
  "English Language",
  "Mathematics",
  "Subject 3",
  "Subject 4",
  "Subject 5",
] as const

function calcUtmePoints(utme: number): number {
  if (!Number.isFinite(utme) || utme <= 0) return 0
  // Cap at 400 (max possible UTME).
  const clamped = Math.min(400, Math.max(0, utme))
  return Math.round((clamped / 400) * 60 * 100) / 100
}

function calcOLevelPoints(grades: string[]): number {
  return grades.reduce((sum, g) => sum + (GRADE_POINTS[g] ?? 0), 0)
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
      {/* Fallback: standalone usage outside provider — still works */}
      {!ctx && (
        <ScreeningCalculatorDialog open={fallbackOpen} onOpenChange={setFallbackOpen} />
      )}
    </>
  )
}

/**
 * Inline link variant — used by the $Cal$ shortcode inside post
 * bodies. Renders as a clickable, underlined cyan link so it blends
 * with prose.
 */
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
  const [showFormula, setShowFormula] = useState(false)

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

  // Verdict band — matched against typical FUOYE departmental thresholds.
  // These are guidance only; exact dept cutoffs vary year-to-year.
  let verdict: { label: string; tone: string; advice: string }
  if (!utme) {
    verdict = {
      label: "Enter your UTME to see your verdict",
      tone: "text-slate-400 bg-slate-800/60 border-slate-700",
      advice: "Your aggregate appears as you fill the form.",
    }
  } else if (total >= 70) {
    verdict = {
      label: `Excellent (${total} / 100)`,
      tone: "text-emerald-300 bg-emerald-400/10 border-emerald-400/30",
      advice:
        "You are a strong candidate for FUOYE's most competitive departments — Medicine, Nursing, Law, Software Engineering. Pick your dream course with confidence.",
    }
  } else if (total >= 60) {
    verdict = {
      label: `Strong (${total} / 100)`,
      tone: "text-cyan-300 bg-cyan-400/10 border-cyan-400/30",
      advice:
        "You meet the bar for most mid-to-high competitive departments. Computing, Engineering and Sciences are well within reach.",
    }
  } else if (total >= 50) {
    verdict = {
      label: `Borderline (${total} / 100)`,
      tone: "text-amber-300 bg-amber-400/10 border-amber-400/30",
      advice:
        "You are around FUOYE's general-pool threshold. Consider less competitive departments in the same faculty, and prepare a Change-of-Course backup.",
    }
  } else {
    verdict = {
      label: `Below threshold (${total} / 100)`,
      tone: "text-rose-300 bg-rose-400/10 border-rose-400/30",
      advice:
        "Most FUOYE departments require 50+. Consider Change of Course or Change of Institution. You can also retake JAMB next year — many top FUOYE students did.",
    }
  }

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

          {/* Result */}
          <div className={`rounded-2xl border p-4 ${verdict.tone}`}>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={14} />
              <p className="font-bold text-sm">{verdict.label}</p>
            </div>
            <p className="text-xs leading-relaxed opacity-90">{verdict.advice}</p>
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
            Verdict bands are guidance based on past departmental cut-offs and may vary year-to-year.
          </p>
        </div>
      </div>
    </div>
  )
}
