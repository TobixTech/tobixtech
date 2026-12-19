"use client"

import { useEffect, useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { EmailGateModal } from "@/components/email-gate-modal"
import { ArrowRightLeft, Users, Wallet, AlertTriangle, CheckCircle2, Loader2, X, MessageCircle, Send, UserCircle, Sparkles, GraduationCap, Clock, Heart, Volume2, Moon, Sun } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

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
  occupant_name?: string | null
  occupant_whatsapp?: string | null
}

type RoommateSeeker = {
  id: string
  full_name: string
  whatsapp?: string
  gender?: string
  level?: string
  faculty?: string
  photo_url?: string
  bio?: string
  status: string
}

type RoommateMessage = {
  id: string
  sender_id: string
  message: string
  created_at: string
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
  groupId: string
  groupCode: string
  groupMaxOccupants: number
  groupCurrentOccupants: number
  groupTotalPrice: number
  listingMaxRoommates: number
  occupancyMode: "solo" | "shared" | "both"
  bookingToolsAccess: "allowed" | "sign-in" | "unavailable"
  personalSlot: Slot | null
  allSlots: Slot[]
  tobixBotWhatsapp: string
  accommodationId: string
}) {
  const {
    groupId,
    groupCode,
    groupMaxOccupants,
    groupCurrentOccupants,
    listingMaxRoommates,
    occupancyMode,
    bookingToolsAccess,
    personalSlot,
    allSlots,
    tobixBotWhatsapp,
    accommodationId,
  } = props
  const router = useRouter()
  const [signInOpen, setSignInOpen] = useState(false)
  const canManageBooking = bookingToolsAccess === "allowed"

  // ── Switch occupancy ─────────────────────────────────────────────
  const [target, setTarget] = useState<number>(groupMaxOccupants)
  const [switching, setSwitching] = useState(false)
  const [switchMsg, setSwitchMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null)
  const [showMatchingModal, setShowMatchingModal] = useState(false)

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
  const canSuggestRoommates = occupancyMode !== "solo" && groupCurrentOccupants < listingMaxRoommates

  async function handleSwitch() {
    if (target === groupMaxOccupants) return
    // If switching TO shared (target >= 2), show the matching profile modal first
    if (target >= 2 && groupMaxOccupants === 1) {
      setShowMatchingModal(true)
      return
    }
    await executeSwitch()
  }

  async function executeSwitch() {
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
    if (!canManageBooking || !canSuggestRoommates) return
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
  }, [canManageBooking, canSuggestRoommates, groupCode])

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
      {!canManageBooking && (switchAllowed || canSuggestRoommates) && (
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-white">Manage your booking</h3>
          <p className="mt-2 text-sm text-slate-300">
            {bookingToolsAccess === "sign-in"
              ? "Verify the email on your paid booking to change occupancy or find a roommate."
              : "These options require a paid booking linked to this account. Contact support if you have an older booking code."}
          </p>
          {bookingToolsAccess === "sign-in" ? (
            <button type="button" onClick={() => setSignInOpen(true)} className="mt-3 text-sm font-semibold text-cyan-300">
              Verify booking email
            </button>
          ) : (
            <a href="/contact" className="mt-3 inline-block text-sm font-semibold text-cyan-300">Contact support</a>
          )}
          {signInOpen && <EmailGateModal context="booking" onComplete={() => { setSignInOpen(false); router.refresh() }} />}
        </div>
      )}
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
      {canManageBooking && switchAllowed && (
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

          {/* Roommate Matching Modal */}
          {showMatchingModal && personalSlot && (
            <RoommateMatchingModal
              groupId={groupId}
              groupCode={groupCode}
              accommodationId={accommodationId}
              personalSlot={personalSlot}
              targetOccupancy={target}
              onClose={() => setShowMatchingModal(false)}
              onComplete={async () => {
                setShowMatchingModal(false)
                await executeSwitch()
              }}
            />
          )}
        </div>
      )}

      {/* Merge suggestions — only when sharing makes sense */}
      {canManageBooking && canSuggestRoommates && (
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

      {/* Occupant Chat — when there are multiple paid occupants */}
      {groupMaxOccupants >= 2 && allSlots.filter(s => s.payment_status === "paid" && s.occupant_name).length >= 2 && personalSlot && (
        <OccupantChatPanel
          groupId={groupId}
          groupCode={groupCode}
          currentSlot={personalSlot}
          allSlots={allSlots.filter(s => s.payment_status === "paid")}
        />
      )}

      {/* Roommate Profile Completion — when searching for roommates but profile incomplete */}
      {groupMaxOccupants >= 2 && groupCurrentOccupants < groupMaxOccupants && personalSlot && (
        <RoommateProfilePanel
          groupId={groupId}
          accommodationId={accommodationId}
          personalSlot={personalSlot}
        />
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
    case "booking_access_required":
      return "Sign in with the account linked to your paid booking to use this option."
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

// ── Roommate Matching Modal ─────────────────────────────────────────────────
// Comprehensive form that collects all details AI would typically gather
// through conversation, enabling better roommate matching
function RoommateMatchingModal({ 
  groupId, 
  groupCode, 
  accommodationId, 
  personalSlot, 
  targetOccupancy,
  onClose, 
  onComplete 
}: {
  groupId: string
  groupCode: string
  accommodationId: string
  personalSlot: Slot
  targetOccupancy: number
  onClose: () => void
  onComplete: () => void
}) {
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  // Form state - comprehensive details for AI matching
  const [form, setForm] = useState({
    // Basic info
    fullName: personalSlot.occupant_name ?? "",
    whatsapp: personalSlot.occupant_whatsapp ?? "",
    email: "",
    gender: "",
    
    // Academic info
    level: "",
    faculty: "",
    department: "",
    
    // Lifestyle preferences (for AI matching)
    sleepSchedule: "", // early_bird, night_owl, flexible
    noisePreference: "", // quiet, moderate, lively
    cleanlinessLevel: "", // very_clean, moderate, relaxed
    studyHabits: "", // library, room, both
    guestPolicy: "", // no_guests, occasional, frequent
    
    // Roommate preferences
    preferredGender: "", // same, any
    preferredLevel: "", // same_level, any_level, higher_level
    dealbreakers: [] as string[],
    
    // Additional info
    bio: "",
    hobbies: "",
    moveInDate: "",
  })

  const updateForm = (field: string, value: string | string[]) => {
    setForm(f => ({ ...f, [field]: value }))
  }

  const toggleDealbreaker = (item: string) => {
    setForm(f => ({
      ...f,
      dealbreakers: f.dealbreakers.includes(item)
        ? f.dealbreakers.filter(d => d !== item)
        : [...f.dealbreakers, item]
    }))
  }

  const handleSubmit = async () => {
    if (!form.fullName || !form.gender || !form.level) {
      alert("Please fill in all required fields (name, gender, level)")
      return
    }
    
    setSaving(true)
    try {
      // Update agreement_codes with the name/whatsapp
      await supabase
        .from("agreement_codes")
        .update({
          occupant_name: form.fullName,
          occupant_whatsapp: form.whatsapp || null,
          occupant_email: form.email || null,
        })
        .eq("id", personalSlot.id)

      // Create or update roommate_seekers profile with all the matching data
      const { data: existing } = await supabase
        .from("roommate_seekers")
        .select("id")
        .eq("group_id", groupId)
        .maybeSingle()

      const profileData = {
        session_id: `booking-${groupId}`,
        group_id: groupId,
        slot_number: personalSlot.slot_number,
        accommodation_id: accommodationId,
        full_name: form.fullName,
        whatsapp: form.whatsapp,
        gender: form.gender,
        level: form.level,
        faculty: form.faculty,
        bio: form.bio,
        status: "seeking",
        // Store extended matching data in a preferences JSON column
        preferences: {
          department: form.department,
          sleepSchedule: form.sleepSchedule,
          noisePreference: form.noisePreference,
          cleanlinessLevel: form.cleanlinessLevel,
          studyHabits: form.studyHabits,
          guestPolicy: form.guestPolicy,
          preferredGender: form.preferredGender,
          preferredLevel: form.preferredLevel,
          dealbreakers: form.dealbreakers,
          hobbies: form.hobbies,
          moveInDate: form.moveInDate,
        },
      }

      if (existing) {
        await supabase
          .from("roommate_seekers")
          .update(profileData)
          .eq("id", existing.id)
      } else {
        await supabase.from("roommate_seekers").insert(profileData)
      }

      onComplete()
    } catch {
      alert("Something went wrong. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-slate-900 border-b border-slate-800 px-6 py-4">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/30">
              <Sparkles size={20} className="text-cyan-300" />
            </div>
            <div>
              <h2 className="font-semibold text-white">Details for AI Matching</h2>
              <p className="text-xs text-slate-400">Help us find your perfect roommate</p>
            </div>
          </div>
          {/* Progress */}
          <div className="flex gap-1 mt-4">
            {[1, 2, 3].map(s => (
              <div
                key={s}
                className={`flex-1 h-1 rounded-full transition-colors ${
                  s <= step ? "bg-cyan-500" : "bg-slate-700"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="p-6 space-y-5">
          {step === 1 && (
            <>
              <div className="text-center mb-6">
                <h3 className="font-medium text-white mb-1">Basic Information</h3>
                <p className="text-xs text-slate-400">Tell us about yourself so potential roommates can know you better</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={e => updateForm("fullName", e.target.value)}
                    placeholder="Your full name"
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">WhatsApp</label>
                    <input
                      type="tel"
                      value={form.whatsapp}
                      onChange={e => updateForm("whatsapp", e.target.value)}
                      placeholder="08012345678"
                      className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Email</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={e => updateForm("email", e.target.value)}
                      placeholder="you@email.com"
                      className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Gender *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {["Male", "Female"].map(g => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => updateForm("gender", g)}
                        className={`px-4 py-3 rounded-xl text-sm font-medium border transition-all ${
                          form.gender === g
                            ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-100"
                            : "bg-slate-950/60 border-slate-700 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Level *</label>
                    <select
                      value={form.level}
                      onChange={e => updateForm("level", e.target.value)}
                      className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition-colors"
                    >
                      <option value="">Select level</option>
                      <option value="100L">100 Level</option>
                      <option value="200L">200 Level</option>
                      <option value="300L">300 Level</option>
                      <option value="400L">400 Level</option>
                      <option value="500L">500 Level</option>
                      <option value="Postgrad">Postgraduate</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Faculty</label>
                    <input
                      type="text"
                      value={form.faculty}
                      onChange={e => updateForm("faculty", e.target.value)}
                      placeholder="e.g. Engineering"
                      className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Department</label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={e => updateForm("department", e.target.value)}
                    placeholder="e.g. Computer Science"
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="text-center mb-6">
                <h3 className="font-medium text-white mb-1">Lifestyle & Habits</h3>
                <p className="text-xs text-slate-400">This helps our AI match you with compatible roommates</p>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2">
                    <Clock size={14} className="text-cyan-400" /> Sleep Schedule
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "early_bird", label: "Early Bird", icon: Sun },
                      { value: "night_owl", label: "Night Owl", icon: Moon },
                      { value: "flexible", label: "Flexible", icon: Clock },
                    ].map(opt => {
                      const Icon = opt.icon
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updateForm("sleepSchedule", opt.value)}
                          className={`px-3 py-3 rounded-xl text-xs font-medium border transition-all flex flex-col items-center gap-1.5 ${
                            form.sleepSchedule === opt.value
                              ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-100"
                              : "bg-slate-950/60 border-slate-700 text-slate-300 hover:border-slate-600"
                          }`}
                        >
                          <Icon size={16} />
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2">
                    <Volume2 size={14} className="text-cyan-400" /> Noise Preference
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "quiet", label: "Quiet Space" },
                      { value: "moderate", label: "Moderate" },
                      { value: "lively", label: "Lively" },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateForm("noisePreference", opt.value)}
                        className={`px-3 py-3 rounded-xl text-xs font-medium border transition-all ${
                          form.noisePreference === opt.value
                            ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-100"
                            : "bg-slate-950/60 border-slate-700 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2">
                    <CheckCircle2 size={14} className="text-cyan-400" /> Cleanliness Level
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "very_clean", label: "Very Clean" },
                      { value: "moderate", label: "Moderate" },
                      { value: "relaxed", label: "Relaxed" },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateForm("cleanlinessLevel", opt.value)}
                        className={`px-3 py-3 rounded-xl text-xs font-medium border transition-all ${
                          form.cleanlinessLevel === opt.value
                            ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-100"
                            : "bg-slate-950/60 border-slate-700 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2">
                    <GraduationCap size={14} className="text-cyan-400" /> Study Habits
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "library", label: "Library" },
                      { value: "room", label: "In Room" },
                      { value: "both", label: "Both" },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateForm("studyHabits", opt.value)}
                        className={`px-3 py-3 rounded-xl text-xs font-medium border transition-all ${
                          form.studyHabits === opt.value
                            ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-100"
                            : "bg-slate-950/60 border-slate-700 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2">
                    <Users size={14} className="text-cyan-400" /> Guest Policy
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "no_guests", label: "No Guests" },
                      { value: "occasional", label: "Occasional" },
                      { value: "frequent", label: "Welcome" },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateForm("guestPolicy", opt.value)}
                        className={`px-3 py-3 rounded-xl text-xs font-medium border transition-all ${
                          form.guestPolicy === opt.value
                            ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-100"
                            : "bg-slate-950/60 border-slate-700 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="text-center mb-6">
                <h3 className="font-medium text-white mb-1">Roommate Preferences</h3>
                <p className="text-xs text-slate-400">Tell us what you&apos;re looking for in a roommate</p>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2">
                    <Heart size={14} className="text-violet-400" /> Preferred Roommate Gender
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: "same", label: "Same Gender Only" },
                      { value: "any", label: "Any Gender" },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateForm("preferredGender", opt.value)}
                        className={`px-4 py-3 rounded-xl text-sm font-medium border transition-all ${
                          form.preferredGender === opt.value
                            ? "bg-violet-500/20 border-violet-500/50 text-violet-100"
                            : "bg-slate-950/60 border-slate-700 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2">
                    <GraduationCap size={14} className="text-violet-400" /> Preferred Level
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "same_level", label: "Same Level" },
                      { value: "higher_level", label: "Higher Level" },
                      { value: "any_level", label: "Any Level" },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateForm("preferredLevel", opt.value)}
                        className={`px-3 py-3 rounded-xl text-xs font-medium border transition-all ${
                          form.preferredLevel === opt.value
                            ? "bg-violet-500/20 border-violet-500/50 text-violet-100"
                            : "bg-slate-950/60 border-slate-700 text-slate-300 hover:border-slate-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2">
                    <AlertTriangle size={14} className="text-amber-400" /> Dealbreakers (select any that apply)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {["Smoking", "Loud music", "Late night guests", "Pets", "Messy habits", "No cooking"].map(item => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleDealbreaker(item)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all ${
                          form.dealbreakers.includes(item)
                            ? "bg-amber-500/20 border-amber-500/50 text-amber-100"
                            : "bg-slate-950/60 border-slate-700 text-slate-400 hover:border-slate-600"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Hobbies & Interests</label>
                  <input
                    type="text"
                    value={form.hobbies}
                    onChange={e => updateForm("hobbies", e.target.value)}
                    placeholder="e.g. Football, Music, Reading, Gaming..."
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Short Bio</label>
                  <textarea
                    value={form.bio}
                    onChange={e => updateForm("bio", e.target.value)}
                    placeholder="Tell potential roommates a bit about yourself..."
                    rows={3}
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Expected Move-in Date</label>
                  <input
                    type="date"
                    value={form.moveInDate}
                    onChange={e => updateForm("moveInDate", e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-slate-900 border-t border-slate-800 px-6 py-4 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              onClick={() => setStep(s => s - 1)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white transition-colors"
            >
              Back
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white transition-colors"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              onClick={() => setStep(s => s + 1)}
              disabled={step === 1 && (!form.fullName || !form.gender || !form.level)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-cyan-500/30 hover:bg-cyan-500/40 disabled:opacity-40 disabled:cursor-not-allowed border border-cyan-500/50 text-cyan-50 text-sm font-semibold transition-colors"
            >
              Continue
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500/40 to-violet-500/40 hover:from-cyan-500/50 hover:to-violet-500/50 disabled:opacity-40 border border-cyan-500/50 text-white text-sm font-semibold transition-all flex items-center justify-center gap-2"
            >
              {saving ? (
                <><Loader2 size={16} className="animate-spin" /> Saving...</>
              ) : (
                <><Sparkles size={16} /> Complete & Find Roommates</>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Occupant Chat Panel ─────────────────────────────────────────────────────
function OccupantChatPanel({ groupId, groupCode, currentSlot, allSlots }: {
  groupId: string
  groupCode: string
  currentSlot: Slot
  allSlots: Slot[]
}) {
  const [messages, setMessages] = useState<RoommateMessage[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  // Get other occupants (not the current user)
  const otherOccupants = allSlots.filter(s => s.id !== currentSlot.id && s.occupant_name)

  const loadMessages = useCallback(async () => {
    const { data } = await supabase
      .from("roommate_messages")
      .select("*")
      .or(`seeker_id.eq.${currentSlot.id},partner_id.eq.${currentSlot.id}`)
      .order("created_at", { ascending: true })
      .limit(100)
    
    if (data) setMessages(data)
    setLoading(false)
  }, [supabase, currentSlot.id])

  useEffect(() => {
    loadMessages()

    // Subscribe to new messages
    const channel = supabase
      .channel(`booking-chat-${groupId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "roommate_messages",
          filter: `seeker_id=eq.${currentSlot.id}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as RoommateMessage])
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "roommate_messages",
          filter: `partner_id=eq.${currentSlot.id}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as RoommateMessage])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, groupId, currentSlot.id, loadMessages])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const sendMessage = async () => {
    if (!newMessage.trim() || sending || otherOccupants.length === 0) return
    setSending(true)

    // Send to first other occupant (in a multi-occupant scenario, we'd need a different approach)
    const partnerId = otherOccupants[0].id

    await supabase.from("roommate_messages").insert({
      seeker_id: currentSlot.id,
      partner_id: partnerId,
      sender_id: currentSlot.id,
      message: newMessage.trim(),
    })

    // Send email notification to the recipient (fire and forget)
    fetch("/api/notifications/roommate-message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        senderId: currentSlot.id,
        recipientId: partnerId,
        message: newMessage.trim(),
        bookingCode: groupCode,
      }),
    }).catch(() => {}) // Ignore errors - email is best-effort

    setNewMessage("")
    setSending(false)
  }

  if (otherOccupants.length === 0) return null

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5">
      <div className="flex items-center gap-2 mb-3">
        <MessageCircle size={16} className="text-cyan-300" />
        <h3 className="text-sm font-semibold text-white">Chat with roommates</h3>
      </div>
      <p className="text-xs text-slate-400 mb-4">
        Message your fellow occupants to coordinate move-in, share details, or just say hi.
      </p>

      {/* Other occupants */}
      <div className="flex gap-2 mb-3">
        {otherOccupants.map((o) => (
          <div key={o.id} className="flex items-center gap-2 px-2 py-1 rounded-lg bg-slate-800/60">
            <UserCircle size={14} className="text-slate-400" />
            <span className="text-xs text-slate-300">{o.occupant_name ?? "Roommate"}</span>
          </div>
        ))}
      </div>

      {/* Messages */}
      <div className="h-48 overflow-y-auto border border-slate-800 rounded-xl bg-slate-950/60 p-3 space-y-2 mb-3">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 size={16} className="animate-spin text-slate-500" />
          </div>
        ) : messages.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-8">
            No messages yet. Say hello to your roommate!
          </p>
        ) : (
          messages.map((m) => {
            const isMe = m.sender_id === currentSlot.id
            return (
              <div
                key={m.id}
                className={`flex ${isMe ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${
                    isMe
                      ? "bg-cyan-500/20 text-cyan-100 border border-cyan-500/30"
                      : "bg-slate-800 text-slate-200 border border-slate-700"
                  }`}
                >
                  {m.message}
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Type a message..."
          className="flex-1 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
        />
        <button
          onClick={sendMessage}
          disabled={!newMessage.trim() || sending}
          className="px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-40 border border-cyan-500/40 text-cyan-100"
        >
          {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
        </button>
      </div>
    </div>
  )
}

// ── Roommate Profile Panel ──────────────────────────────────────────────────
function RoommateProfilePanel({ groupId, accommodationId, personalSlot }: {
  groupId: string
  accommodationId: string
  personalSlot: Slot
}) {
  const [seeker, setSeeker] = useState<RoommateSeeker | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    gender: "",
    level: "",
    faculty: "",
    bio: "",
  })
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      // Check if user already has a roommate seeker profile for this booking
      const { data } = await supabase
        .from("roommate_seekers")
        .select("*")
        .eq("group_id", groupId)
        .maybeSingle()
      
      if (data) {
        setSeeker(data)
        setForm({
          gender: data.gender ?? "",
          level: data.level ?? "",
          faculty: data.faculty ?? "",
          bio: data.bio ?? "",
        })
      }
      setLoading(false)
    }
    load()
  }, [supabase, groupId])

  const handleSave = async () => {
    if (!form.gender || !form.level) return
    setSaving(true)

    if (seeker) {
      // Update existing
      await supabase
        .from("roommate_seekers")
        .update({
          gender: form.gender,
          level: form.level,
          faculty: form.faculty,
          bio: form.bio,
          status: "seeking",
        })
        .eq("id", seeker.id)
    } else {
      // Create new
      await supabase.from("roommate_seekers").insert({
        session_id: `booking-${groupId}`,
        group_id: groupId,
        slot_number: personalSlot.slot_number,
        accommodation_id: accommodationId,
        full_name: personalSlot.occupant_name ?? "Student",
        whatsapp: personalSlot.occupant_whatsapp ?? "",
        gender: form.gender,
        level: form.level,
        faculty: form.faculty,
        bio: form.bio,
        status: "seeking",
      })
    }

    // Reload
    const { data } = await supabase
      .from("roommate_seekers")
      .select("*")
      .eq("group_id", groupId)
      .maybeSingle()
    
    if (data) setSeeker(data)
    setSaving(false)
    setShowForm(false)
  }

  if (loading) return null

  const profileComplete = seeker && seeker.gender && seeker.level

  return (
    <div className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-5">
      <div className="flex items-center gap-2 mb-3">
        <Users size={16} className="text-violet-300" />
        <h3 className="text-sm font-semibold text-white">Roommate Search Profile</h3>
      </div>

      {profileComplete && !showForm ? (
        <div>
          <p className="text-xs text-violet-200/80 mb-3">
            You&apos;re listed in roommate search. Other students looking for roommates on this
            apartment can find and message you.
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-400 mb-3">
            <span>{seeker.gender}</span>
            <span>{seeker.level}</span>
            {seeker.faculty && <span>{seeker.faculty}</span>}
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="text-xs text-violet-300 underline underline-offset-2"
          >
            Edit profile
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-violet-200/80">
            Complete your profile so other students can find you as a potential roommate.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
                className="w-full bg-slate-900/60 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500/50"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Level</label>
              <select
                value={form.level}
                onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
                className="w-full bg-slate-900/60 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500/50"
              >
                <option value="">Select</option>
                <option value="100L">100 Level</option>
                <option value="200L">200 Level</option>
                <option value="300L">300 Level</option>
                <option value="400L">400 Level</option>
                <option value="500L">500 Level</option>
                <option value="Postgrad">Postgraduate</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Faculty (optional)</label>
            <input
              type="text"
              value={form.faculty}
              onChange={(e) => setForm((f) => ({ ...f, faculty: e.target.value }))}
              placeholder="e.g. Engineering"
              className="w-full bg-slate-900/60 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500/50"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Short bio (optional)</label>
            <textarea
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Tell potential roommates about yourself..."
              rows={2}
              className="w-full bg-slate-900/60 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500/50 resize-none"
            />
          </div>
          <div className="flex gap-2">
            {profileComplete && (
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={!form.gender || !form.level || saving}
              className="flex-1 px-4 py-2 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 disabled:opacity-40 border border-violet-500/40 text-violet-100 text-xs font-medium"
            >
              {saving ? (
                <Loader2 size={12} className="animate-spin mx-auto" />
              ) : profileComplete ? (
                "Save changes"
              ) : (
                "List me for roommate search"
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
