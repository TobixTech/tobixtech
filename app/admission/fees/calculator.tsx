"use client"

/**
 * FUOYE First-Year Cost Estimator (client)
 * ─────────────────────────────────────────
 * Builds a realistic estimate of what a new FUOYE student should budget
 * for their first year. Base figures (acceptance, school fees) are fed
 * from site_settings via the server; the student toggles the lifestyle
 * costs that apply to them (accommodation tier, feeding, transport,
 * books/PDFs, data). Everything updates live.
 *
 * This is an ESTIMATE, not an invoice — the copy makes that explicit and
 * the official portal figure always wins.
 */

import { useMemo, useState } from "react"
import { Banknote, Home, Utensils, Bus, BookOpen, Wifi, RotateCcw, GraduationCap } from "lucide-react"
import { FEE_BANDS, getFeeBand } from "@/lib/fuoye-data"

type StudentType = "new" | "returning"

const ACCOMMODATION_TIERS = [
  { id: "shared", label: "Shared room (split)", amount: 35_000 },
  { id: "single", label: "Single room", amount: 70_000 },
  { id: "selfcon", label: "Self-contain", amount: 130_000 },
  { id: "none", label: "Staying at home / none", amount: 0 },
] as const

const FEEDING_TIERS = [
  { id: "low", label: "Budget (₦25k/mo)", amount: 25_000 },
  { id: "mid", label: "Moderate (₦40k/mo)", amount: 40_000 },
  { id: "high", label: "Comfortable (₦60k/mo)", amount: 60_000 },
] as const

const MONTHS_PER_SESSION = 9

function naira(n: number) {
  return "₦" + Math.round(n).toLocaleString("en-NG")
}

export function FeesCalculator({
  schoolFeeNew,
  schoolFeeReturning,
  acceptanceFee,
}: {
  schoolFeeNew: number
  schoolFeeReturning: number
  acceptanceFee: number
}) {
  const [type, setType] = useState<StudentType>("new")
  const [facultyId, setFacultyId] = useState<string>(FEE_BANDS[0].id)
  const [accommodation, setAccommodation] = useState<(typeof ACCOMMODATION_TIERS)[number]["id"]>("single")
  const [feeding, setFeeding] = useState<(typeof FEEDING_TIERS)[number]["id"]>("mid")
  const [includeTransport, setIncludeTransport] = useState(true)
  const [includeBooks, setIncludeBooks] = useState(true)
  const [includeData, setIncludeData] = useState(true)

  // School fees now come from the selected faculty band (these vary widely
  // at FUOYE — Arts/Sciences are far cheaper than Engineering/Medicine).
  // The flat schoolFeeNew/schoolFeeReturning props are kept only as a
  // fallback floor so an admin-set minimum is never undercut.
  const band = getFeeBand(facultyId)
  const bandFee = type === "new" ? band.fresh : band.returning
  const fallbackFee = type === "new" ? schoolFeeNew : schoolFeeReturning
  const schoolFee = Math.max(bandFee, fallbackFee || 0)
  const acceptance = type === "new" ? acceptanceFee : 0

  const accAmount = ACCOMMODATION_TIERS.find((a) => a.id === accommodation)!.amount
  const feedMonthly = FEEDING_TIERS.find((f) => f.id === feeding)!.amount
  const feedingTotal = feedMonthly * MONTHS_PER_SESSION
  const transport = includeTransport ? 5_000 * MONTHS_PER_SESSION : 0
  const books = includeBooks ? 25_000 : 0
  const data = includeData ? 7_000 * MONTHS_PER_SESSION : 0

  const lineItems = useMemo(
    () => [
      { label: type === "new" ? "Acceptance fee" : "Acceptance fee (returning: none)", amount: acceptance, always: true },
      { label: `School fees (${band.label})`, amount: schoolFee, always: true },
      { label: "Accommodation (per session)", amount: accAmount, always: true },
      { label: `Feeding (${MONTHS_PER_SESSION} months)`, amount: feedingTotal, always: true },
      { label: "Transport", amount: transport, always: includeTransport },
      { label: "Books / handouts", amount: books, always: includeBooks },
      { label: "Data / internet", amount: data, always: includeData },
    ],
    [type, acceptance, schoolFee, band, accAmount, feedingTotal, transport, books, data, includeTransport, includeBooks, includeData],
  )

  const total = lineItems.reduce((sum, li) => sum + li.amount, 0)

  const reset = () => {
    setType("new")
    setFacultyId(FEE_BANDS[0].id)
    setAccommodation("single")
    setFeeding("mid")
    setIncludeTransport(true)
    setIncludeBooks(true)
    setIncludeData(true)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Inputs */}
      <div className="lg:col-span-3 space-y-5">
        {/* Student type */}
        <div className="bg-[#0f1929] border border-white/10 rounded-2xl p-5">
          <p className="text-white text-sm font-semibold mb-3">I am a…</p>
          <div className="grid grid-cols-2 gap-2">
            {(["new", "returning"] as StudentType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`px-3 py-2.5 rounded-xl border text-xs font-semibold capitalize transition-colors ${
                  type === t
                    ? "bg-cyan-400/15 border-cyan-400 text-cyan-300"
                    : "bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600"
                }`}
              >
                {t === "new" ? "New student" : "Returning student"}
              </button>
            ))}
          </div>
        </div>

        {/* Faculty / programme — drives the school-fee figure */}
        <div className="bg-[#0f1929] border border-white/10 rounded-2xl p-5">
          <p className="text-white text-sm font-semibold mb-1 flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-cyan-400" /> Faculty / programme
          </p>
          <p className="text-slate-500 text-[11px] mb-3 leading-relaxed">
            FUOYE school fees vary a lot by programme. Pick the closest match — the estimate updates.
          </p>
          <div className="space-y-2">
            {FEE_BANDS.map((b) => {
              const amount = type === "new" ? b.fresh : b.returning
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setFacultyId(b.id)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-left transition-colors ${
                    facultyId === b.id
                      ? "bg-cyan-400/15 border-cyan-400 text-cyan-300"
                      : "bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600"
                  }`}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold">{b.label}</span>
                    <span className="text-[11px] font-bold tabular-nums whitespace-nowrap">
                      {naira(amount)}
                    </span>
                  </span>
                  <span className="block text-[10px] opacity-60 mt-0.5 leading-snug">{b.examples}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Accommodation */}
        <div className="bg-[#0f1929] border border-white/10 rounded-2xl p-5">
          <p className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
            <Home className="h-4 w-4 text-cyan-400" /> Accommodation
          </p>
          <div className="grid sm:grid-cols-2 gap-2">
            {ACCOMMODATION_TIERS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAccommodation(a.id)}
                className={`px-3 py-2.5 rounded-xl border text-xs font-medium text-left transition-colors ${
                  accommodation === a.id
                    ? "bg-cyan-400/15 border-cyan-400 text-cyan-300"
                    : "bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600"
                }`}
              >
                <span className="block">{a.label}</span>
                <span className="text-[11px] opacity-70">{a.amount ? naira(a.amount) : "Free"}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Feeding */}
        <div className="bg-[#0f1929] border border-white/10 rounded-2xl p-5">
          <p className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
            <Utensils className="h-4 w-4 text-cyan-400" /> Feeding
          </p>
          <div className="grid grid-cols-3 gap-2">
            {FEEDING_TIERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFeeding(f.id)}
                className={`px-2 py-2.5 rounded-xl border text-[11px] font-medium transition-colors ${
                  feeding === f.id
                    ? "bg-cyan-400/15 border-cyan-400 text-cyan-300"
                    : "bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Extras */}
        <div className="bg-[#0f1929] border border-white/10 rounded-2xl p-5">
          <p className="text-white text-sm font-semibold mb-3">Other costs</p>
          <div className="space-y-2">
            {[
              { state: includeTransport, set: setIncludeTransport, icon: Bus, label: "Transport (keke / bus)" },
              { state: includeBooks, set: setIncludeBooks, icon: BookOpen, label: "Books / handouts" },
              { state: includeData, set: setIncludeData, icon: Wifi, label: "Data / internet" },
            ].map(({ state, set, icon: Icon, label }) => (
              <button
                key={label}
                type="button"
                onClick={() => set(!state)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                  state
                    ? "bg-cyan-400/10 border-cyan-400/40 text-white"
                    : "bg-slate-900 border-slate-700 text-slate-500 hover:border-slate-600"
                }`}
              >
                <Icon className={`h-4 w-4 ${state ? "text-cyan-400" : "text-slate-600"}`} />
                <span className="flex-1 text-left">{label}</span>
                <span
                  className={`w-9 h-5 rounded-full flex items-center transition-colors ${
                    state ? "bg-cyan-400 justify-end" : "bg-slate-700 justify-start"
                  } px-0.5`}
                >
                  <span className="w-4 h-4 rounded-full bg-white" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="lg:col-span-2">
        <div className="bg-[#0f1929] border border-cyan-400/20 rounded-2xl p-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between mb-4">
            <p className="text-white text-sm font-bold flex items-center gap-2">
              <Banknote className="h-4 w-4 text-cyan-400" /> Estimate
            </p>
            <button
              type="button"
              onClick={reset}
              className="text-slate-500 hover:text-cyan-400 transition-colors"
              aria-label="Reset calculator"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          <dl className="space-y-2.5 mb-4">
            {lineItems
              .filter((li) => li.always)
              .map((li) => (
                <div key={li.label} className="flex items-center justify-between gap-3 text-sm">
                  <dt className="text-gray-400 leading-snug">{li.label}</dt>
                  <dd className="text-white font-medium tabular-nums whitespace-nowrap">
                    {naira(li.amount)}
                  </dd>
                </div>
              ))}
          </dl>

          <div className="border-t border-white/10 pt-4">
            <div className="flex items-end justify-between gap-3">
              <span className="text-gray-400 text-xs uppercase tracking-wider">Total / session</span>
              <span className="text-2xl font-bold text-cyan-400 tabular-nums">{naira(total)}</span>
            </div>
            <p className="text-slate-500 text-[11px] mt-2 leading-relaxed">
              Roughly {naira(total / MONTHS_PER_SESSION)} per month across a {MONTHS_PER_SESSION}-month
              session. School fees &amp; acceptance are one-off; the rest recur.
            </p>
          </div>

          <p className="text-slate-500 text-[11px] mt-4 leading-relaxed border-t border-white/10 pt-3">
            Estimate only. Confirm official fees on your FUOYE portal invoice — they may vary by
            faculty.
          </p>
        </div>
      </div>
    </div>
  )
}
