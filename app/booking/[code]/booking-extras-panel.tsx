"use client"

import { useEffect, useState, useRef, useCallback } from "react"
import { ArrowRightLeft, Users, Wallet, AlertTriangle, CheckCircle2, Loader2, X, MessageCircle, Send, UserCircle } from "lucide-react"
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
    personalSlot,
    allSlots,
    tobixBotWhatsapp,
    accommodationId,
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
