"use client"

/**
 * FUOYE Admission Eligibility Checker (client)
 * ────────────────────────────────────────────
 * Student enters their UTME score (and optionally their number of
 * O'Level sittings). We classify every FUOYE department into:
 *   • Strong chance   — score is comfortably above the dept minimum
 *   • Possible        — score meets the minimum but is close to it
 *   • Below cut-off   — score is under the dept minimum
 *
 * Data is the same live department list the screening calculator uses
 * (`/api/screening/departments`), so cut-offs always match the admin's
 * latest figures. This is intentionally NOT a guarantee — FUOYE admits
 * on a screening aggregate — so the copy is careful to frame results as
 * eligibility, not certainty, and we cross-link the screening calculator
 * for the precise aggregate.
 */

import { useMemo, useState } from "react"
import useSWR from "swr"
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  GraduationCap,
  TrendingUp,
  Calculator,
} from "lucide-react"
import Link from "next/link"

type Dept = {
  id: string
  name: string
  jamb_cutoff: number
  screening_point: number
  faculty_name: string | null
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

type Tier = "strong" | "possible" | "below"

const TIER_META: Record<
  Tier,
  { label: string; color: string; bg: string; border: string; icon: typeof CheckCircle2 }
> = {
  strong: {
    label: "Strong chance",
    color: "text-emerald-400",
    bg: "bg-emerald-400/10",
    border: "border-emerald-400/25",
    icon: CheckCircle2,
  },
  possible: {
    label: "Possible — close call",
    color: "text-amber-400",
    bg: "bg-amber-400/10",
    border: "border-amber-400/25",
    icon: AlertTriangle,
  },
  below: {
    label: "Below cut-off",
    color: "text-rose-400",
    bg: "bg-rose-400/10",
    border: "border-rose-400/25",
    icon: XCircle,
  },
}

function classify(score: number, cutoff: number): Tier {
  if (score < cutoff) return "below"
  if (score >= cutoff + 20) return "strong"
  return "possible"
}

export function EligibilityChecker({ minUtme }: { minUtme: number }) {
  const { data, isLoading } = useSWR<{ departments: Dept[] }>(
    "/api/screening/departments",
    fetcher,
    { revalidateOnFocus: false, dedupingInterval: 600_000 },
  )
  const departments = data?.departments ?? []

  const [scoreInput, setScoreInput] = useState("")
  const [submitted, setSubmitted] = useState<number | null>(null)
  const [search, setSearch] = useState("")
  const [tierFilter, setTierFilter] = useState<Tier | "all">("all")

  const score = submitted

  const results = useMemo(() => {
    if (score === null) return []
    const q = search.trim().toLowerCase()
    return departments
      .map((d) => ({ ...d, tier: classify(score, d.jamb_cutoff) }))
      .filter((d) => (tierFilter === "all" ? true : d.tier === tierFilter))
      .filter(
        (d) =>
          !q ||
          d.name.toLowerCase().includes(q) ||
          (d.faculty_name?.toLowerCase().includes(q) ?? false),
      )
      .sort((a, b) => {
        // strong → possible → below, then by cutoff desc
        const order: Record<Tier, number> = { strong: 0, possible: 1, below: 2 }
        if (order[a.tier] !== order[b.tier]) return order[a.tier] - order[b.tier]
        return b.jamb_cutoff - a.jamb_cutoff
      })
  }, [departments, score, search, tierFilter])

  const counts = useMemo(() => {
    if (score === null) return { strong: 0, possible: 0, below: 0 }
    return departments.reduce(
      (acc, d) => {
        acc[classify(score, d.jamb_cutoff)]++
        return acc
      },
      { strong: 0, possible: 0, below: 0 } as Record<Tier, number>,
    )
  }, [departments, score])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const n = Number(scoreInput)
    if (Number.isFinite(n) && n >= 0 && n <= 400) {
      setSubmitted(n)
      setTierFilter("all")
    }
  }

  const belowMin = score !== null && score < minUtme

  return (
    <div className="space-y-6">
      {/* Input */}
      <form onSubmit={handleSubmit} className="bg-[#0f1929] border border-white/10 rounded-2xl p-5">
        <label htmlFor="utme" className="block text-white text-sm font-semibold mb-2">
          Enter your UTME score
          <span className="text-slate-500 font-normal text-xs ml-1">(out of 400)</span>
        </label>
        <div className="flex gap-2">
          <input
            id="utme"
            type="number"
            inputMode="numeric"
            min={0}
            max={400}
            value={scoreInput}
            onChange={(e) => setScoreInput(e.target.value)}
            placeholder="e.g. 245"
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white text-base focus:outline-none focus:border-cyan-400 placeholder:text-slate-600"
          />
          <button
            type="submit"
            className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold px-5 rounded-xl transition-colors flex items-center gap-1.5 text-sm"
          >
            <Search className="h-4 w-4" /> Check
          </button>
        </div>
        <p className="text-slate-500 text-xs mt-2">
          FUOYE&apos;s general minimum UTME score is {minUtme}. Departments may require more.
        </p>
      </form>

      {/* Results */}
      {score !== null && (
        <>
          {belowMin && (
            <div className="bg-rose-400/10 border border-rose-400/25 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-rose-300 font-semibold text-sm">
                  Your score ({score}) is below FUOYE&apos;s minimum of {minUtme}.
                </p>
                <p className="text-rose-200/70 text-xs mt-1 leading-relaxed">
                  You may not be eligible for FUOYE this session. Consider Change of Institution to a
                  school with a lower minimum, or check the departments below that are closest to your
                  score.
                </p>
              </div>
            </div>
          )}

          {/* Summary chips */}
          <div className="grid grid-cols-3 gap-3">
            {(["strong", "possible", "below"] as Tier[]).map((t) => {
              const meta = TIER_META[t]
              const Icon = meta.icon
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTierFilter((prev) => (prev === t ? "all" : t))}
                  className={`rounded-2xl border p-3 text-left transition-all ${meta.bg} ${
                    tierFilter === t ? meta.border : "border-white/10"
                  } hover:${meta.border}`}
                >
                  <Icon className={`h-4 w-4 ${meta.color} mb-1`} />
                  <div className="text-xl font-bold text-white">{counts[t]}</div>
                  <div className={`text-[11px] font-medium ${meta.color}`}>{meta.label}</div>
                </button>
              )
            })}
          </div>

          {/* Search within results */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search a department or faculty…"
              className="w-full bg-[#0f1929] border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-400/50"
            />
          </div>

          {tierFilter !== "all" && (
            <button
              type="button"
              onClick={() => setTierFilter("all")}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
            >
              Clear filter — show all departments
            </button>
          )}

          {/* List */}
          {isLoading ? (
            <p className="text-slate-500 text-sm text-center py-8">Loading departments…</p>
          ) : results.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8">No departments match.</p>
          ) : (
            <ul className="space-y-2">
              {results.map((d) => {
                const meta = TIER_META[d.tier]
                const Icon = meta.icon
                const gap = score - d.jamb_cutoff
                return (
                  <li
                    key={d.id}
                    className={`flex items-center gap-3 rounded-2xl border p-4 ${meta.bg} ${meta.border}`}
                  >
                    <Icon className={`h-5 w-5 ${meta.color} shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-semibold truncate">{d.name}</p>
                      {d.faculty_name && (
                        <p className="text-slate-400 text-xs truncate">{d.faculty_name}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-white text-sm font-bold">{d.jamb_cutoff}</p>
                      <p className={`text-[11px] ${meta.color}`}>
                        {gap >= 0 ? `+${gap} above` : `${gap} below`}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {/* Cross-links */}
          <div className="bg-cyan-400/[0.06] border border-cyan-400/20 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <TrendingUp className="h-6 w-6 text-cyan-400 shrink-0" />
            <div className="flex-1">
              <p className="text-white text-sm font-semibold">
                Eligibility is not a guarantee
              </p>
              <p className="text-slate-400 text-xs mt-0.5 leading-relaxed">
                FUOYE admits on a 100-point screening aggregate (UTME + O&apos;Level + sittings),
                not your UTME score alone. Calculate your exact aggregate for an accurate picture.
              </p>
            </div>
            <Link
              href="/admission"
              className="inline-flex items-center gap-1.5 bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold text-xs px-4 py-2.5 rounded-xl transition-colors whitespace-nowrap"
            >
              <Calculator className="h-4 w-4" /> Screening calculator
            </Link>
          </div>
        </>
      )}

      {score === null && (
        <div className="text-center py-10">
          <GraduationCap className="h-10 w-10 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">
            Enter your UTME score above to see which FUOYE departments you qualify for.
          </p>
        </div>
      )}
    </div>
  )
}
