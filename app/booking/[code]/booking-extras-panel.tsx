"use client"

import { useEffect, useState } from "react"
import { ArrowRightLeft, Users, Wallet, AlertTriangle, CheckCircle2, Loader2, X } from "lucide-react"

/**
 * BookingExtrasPanel
 *
 * Sits beneath the existing booking status UI and renders:
 *   1. The personal slot's balance card (paid / owed / credit).
 *   2. A "Switch occupancy" control bound to the listing's occupancy_mode.
 *      - solo listings  -> control hidden
 *      - shared listings -> only roommate count is editable (>=2)
 *      - both listings  -> full freedom 1..max_roommates
 *   3. AI-suggested merges with other forming groups on the same listing
 *      (only when the listing allows sharing).
 */
type Slot = {
  id: string
  code: string
  slot_number: number | null
  share_amount: number | null
  total_paid: number
  outstanding_balance: number
  payment_status: "unpaid" | "paid" | "refunded" | null
}

type Suggestion = {
  target_group_id: string
  target_group_code: string
  target_status: string
  target_total_price: number
  target_occupants: number
  combined_occupants: number
  score: number
  reasons: string[]
}

export function BookingExtrasPanel(props: {
  groupCode: string
  groupMaxOccupants: number
  groupCurrentOccupants: number
  groupTotalPrice: number
  listingMaxRoommates: number
  occupancyMode: "solo" | "shared" | "both"
  personalSlot: Slot | null
  tobixBotWhatsapp: string
}) {
  const {
    groupCode,
    groupMaxOccupants,
    groupCurrentOccupants,
    listingMaxRoommates,
    occupancyMode,
    personalSlot,
    tobixBotWhatsapp,
  } = props

  // ── Switch occupancy ─────────────────────────────────────────────
  const [target, setTarget] = useState<number>(groupMaxOccupants)
  const [switching, setSwitching] = useState(false)
  const [switchMsg, setSwitchMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null)

  // Build the legal occupancy options for THIS listing's mode:
  const occupancyOptions: number[] = (() => {
    if (occupancyMode === "solo" || listingMaxRoommates <= 1) return [1]
    if (occupancyMode === "shared") {
      // Forbid 1 — must share. Min is 2.
      return Array.from({ length: listingMaxRoommates - 1 }, (_, i) => i + 2)
    }
    // both
    return Array.from({ length: listingMaxRoommates }, (_, i) => i + 1)
  })()

  const switchAllowed = occupancyOptions.length > 1

  async function handleSwitch() {
    if (target === groupMaxOccupants) return
    setSwitching(true)
    setSwitchMsg(null)
    try {
      const res = await fetch("/api/booking/switch-occupancy", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: groupCode, newOccupancy: target }),
      })
      const j = await res.json()
      if (!j.ok) {
        setSwitchMsg({ type: "err", text: prettyError(j.error) })
      } else {
        setSwitchMsg({
          type: "ok",
          text: `Booking updated. Refresh to see your new share and balance.`,
        })
        // Soft refresh the page in 1.5s so the booking-status panel re-reads totals
        setTimeout(() => window.location.reload(), 1500)
      }
    } catch {
      setSwitchMsg({ type: "err", text: "Network error — try again." })
    } finally {
      setSwitching(false)
    }
  }

  // ── Merge suggestions ────────────────────────────────────────────
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [loadingSugs, setLoadingSugs] = useState(false)
  const [sugError, setSugError] = useState<string | null>(null)
  const [proposingTo, setProposingTo] = useState<string | null>(null)
  const [proposalSent, setProposalSent] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (occupancyMode === "solo" || groupCurrentOccupants >= listingMaxRoommates) return
    let cancelled = false
    setLoadingSugs(true)
    fetch(`/api/booking/merge-suggestions?code=${encodeURIComponent(groupCode)}`)
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return
        if (j.ok) setSuggestions(j.suggestions ?? [])
        else setSugError(prettyError(j.error))
      })
      .catch(() => {
        if (!cancelled) setSugError("Could not load roommate suggestions.")
      })
      .finally(() => !cancelled && setLoadingSugs(false))
    return () => {
      cancelled = true
    }
  }, [groupCode, occupancyMode, groupCurrentOccupants, listingMaxRoommates])

  async function proposeMerge(target_code: string) {
    setProposingTo(target_code)
    try {
      const res = await fetch("/api/booking/merge-propose", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sourceCode: groupCode, targetCode: target_code, proposedBy: "student" }),
      })
      const j = await res.json()
      if (j.ok) {
        setProposalSent((s) => ({ ...s, [target_code]: true }))
      } else {
        alert(prettyError(j.error))
      }
    } finally {
      setProposingTo(null)
    }
  }

  // ── Render ───────────────────────────────────────────────────────

  // Balance numbers come from the personal slot, when there is one.
  const owed = personalSlot?.outstanding_balance ?? 0
  const paid = personalSlot?.total_paid ?? 0
  const share = personalSlot?.share_amount ?? 0
  const hasCredit = owed < 0
  const hasShortfall = owed > 0
  const isSettled = personalSlot && owed === 0 && paid > 0

  return (
    <section className="max-w-3xl mx-auto px-4 mt-8 space-y-6">
      {/* Balance card — only when we know which slot the visitor is */}
      {personalSlot && (
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Wallet size={16} className="text-cyan-300" />
            <h3 className="text-sm font-semibold text-white">Your balance</h3>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-slate-950/60 border border-slate-800 px-3 py-3">
              <p className="text-slate-500 mb-1">Your share</p>
              <p className="text-base font-semibold text-white">{ngn(share)}</p>
            </div>
            <div className="rounded-xl bg-slate-950/60 border border-slate-800 px-3 py-3">
              <p className="text-slate-500 mb-1">Paid so far</p>
              <p className="text-base font-semibold text-emerald-300">{ngn(paid)}</p>
            </div>
            <div
              className={`rounded-xl px-3 py-3 border ${
                hasShortfall
                  ? "bg-amber-500/10 border-amber-500/30"
                  : hasCredit
                    ? "bg-cyan-500/10 border-cyan-500/30"
                    : "bg-slate-950/60 border-slate-800"
              }`}
            >
              <p className="text-slate-500 mb-1">{hasCredit ? "Credit" : "Outstanding"}</p>
              <p
                className={`text-base font-semibold ${
                  hasShortfall ? "text-amber-300" : hasCredit ? "text-cyan-300" : "text-white"
                }`}
              >
                {ngn(Math.abs(owed))}
              </p>
            </div>
          </div>

          {hasShortfall && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2.5 text-xs text-amber-100">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <p>
                You owe <span className="font-semibold">{ngn(owed)}</span> to complete this booking. Send{" "}
                <span className="font-mono font-semibold">{personalSlot.code}</span> to the Tobix Bot
                on{" "}
                <a
                  href={`https://wa.me/${tobixBotWhatsapp}?text=${encodeURIComponent(`I want to top up my booking ${personalSlot.code}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-medium"
                >
                  WhatsApp
                </a>{" "}
                to top up.
              </p>
            </div>
          )}
          {hasCredit && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-2.5 text-xs text-cyan-100">
              <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
              <p>
                You have a credit of <span className="font-semibold">{ngn(Math.abs(owed))}</span> from
                your earlier payment. Contact the Tobix Bot on{" "}
                <a
                  href={`https://wa.me/${tobixBotWhatsapp}?text=${encodeURIComponent(`Please refund the credit on my booking ${personalSlot.code}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-medium"
                >
                  WhatsApp
                </a>{" "}
                to request a refund.
              </p>
            </div>
          )}
          {isSettled && (
            <p className="mt-3 text-xs text-emerald-300/90">Fully settled — no balance owed.</p>
          )}
        </div>
      )}

      {/* Switch occupancy */}
      {switchAllowed && (
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 mb-3">
            <ArrowRightLeft size={16} className="text-cyan-300" />
            <h3 className="text-sm font-semibold text-white">Change occupancy</h3>
          </div>
          <p className="text-xs text-slate-400 mb-4 leading-relaxed">
            {occupancyMode === "shared"
              ? "This apartment is shared only — pick how many roommates you want in total."
              : "Switch between solo and shared at any time. Your share and balance will recalculate automatically."}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {occupancyOptions.map((n) => (
              <button
                key={n}
                onClick={() => setTarget(n)}
                className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                  target === n
                    ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-100"
                    : "bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                {n === 1 ? "Solo (just me)" : `${n} occupants`}
              </button>
            ))}
            <button
              onClick={handleSwitch}
              disabled={switching || target === groupMaxOccupants}
              className="ml-auto inline-flex items-center gap-2 rounded-xl bg-cyan-500/30 hover:bg-cyan-500/40 disabled:opacity-40 disabled:cursor-not-allowed border border-cyan-500/50 text-cyan-50 text-xs font-semibold px-4 py-2 transition-colors"
            >
              {switching ? <Loader2 size={13} className="animate-spin" /> : <ArrowRightLeft size={13} />}
              Apply change
            </button>
          </div>
          {switchMsg && (
            <p
              className={`mt-3 text-xs ${
                switchMsg.type === "ok" ? "text-emerald-300" : "text-amber-300"
              }`}
            >
              {switchMsg.text}
            </p>
          )}
        </div>
      )}

      {/* Merge suggestions — only when sharing makes sense */}
      {occupancyMode !== "solo" && groupCurrentOccupants < listingMaxRoommates && (
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Users size={16} className="text-cyan-300" />
            <h3 className="text-sm font-semibold text-white">Find a roommate</h3>
          </div>
          <p className="text-xs text-slate-400 mb-4 leading-relaxed">
            Other students booking this same apartment. If you both accept, your codes will merge
            into one shared booking and the price will split evenly.
          </p>
          {loadingSugs ? (
            <p className="text-xs text-slate-500 flex items-center gap-2">
              <Loader2 size={12} className="animate-spin" /> Looking for matches…
            </p>
          ) : sugError ? (
            <p className="text-xs text-amber-300">{sugError}</p>
          ) : suggestions.length === 0 ? (
            <p className="text-xs text-slate-500">
              No matches yet. Share your group code{" "}
              <span className="font-mono font-semibold text-slate-300">{groupCode}</span> with a
              friend and they can pick the same listing.
            </p>
          ) : (
            <ul className="space-y-2">
              {suggestions.map((s) => {
                const sent = proposalSent[s.target_group_code]
                return (
                  <li
                    key={s.target_group_id}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono font-semibold text-slate-200">
                          {s.target_group_code}
                        </p>
                        <p className="text-slate-500 mt-0.5">
                          {s.target_occupants} booked · {ngn(s.target_total_price)} · match {s.score}/100
                        </p>
                      </div>
                      <button
                        disabled={sent || proposingTo === s.target_group_code}
                        onClick={() => proposeMerge(s.target_group_code)}
                        className="rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-40 border border-cyan-500/40 text-cyan-100 font-semibold px-3 py-1.5 shrink-0"
                      >
                        {sent ? "Sent" : proposingTo === s.target_group_code ? "…" : "Propose merge"}
                      </button>
                    </div>
                    {s.reasons.length > 0 && (
                      <ul className="mt-2 space-y-0.5 text-slate-500">
                        {s.reasons.slice(0, 2).map((r, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="mt-1 inline-block w-1 h-1 rounded-full bg-slate-600 shrink-0" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

function ngn(n: number): string {
  return `\u20A6${Number(n).toLocaleString("en-NG")}`
}

function prettyError(code: string | undefined): string {
  switch (code) {
    case "this_listing_is_solo_only":
      return "This apartment is solo only — sharing is not available."
    case "this_listing_requires_sharing":
      return "This apartment is shared only — solo bookings are not allowed."
    case "merge_locked":
      return "This booking is locked and cannot be changed. Contact the Tobix Bot for help."
    case "proposal_already_exists":
      return "You already have a pending proposal with this booking."
    case "different_listings":
      return "You can only merge bookings on the same apartment."
    case "group_not_found":
    case "booking_not_found":
      return "We couldn't find that booking."
    case "rate_limited":
      return "Too many requests. Please wait a few minutes before trying again."
    case "payment_required":
      return "Complete your payment first before making changes to your booking."
    case "proposal_cooldown":
      return "Your last proposal was rejected. Please wait 24 hours before trying again."
    default:
      if (code && code.startsWith("exceeds_listing_cap_")) {
        return `That number exceeds this apartment's cap.`
      }
      return code ?? "Something went wrong."
  }
}
