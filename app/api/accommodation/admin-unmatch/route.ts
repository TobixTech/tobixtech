import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

/**
 * Admin unmatches a previously matched pair of roommate seekers.
 *
 * - Resets both sides back to `status = seeking`.
 * - Clears matched_with, consent flags, admin_matched, etc.
 * - Optionally records a human-readable reason (surfaced in the user's chat).
 * - Injects a friendly assistant message into both users' AI chat histories
 *   so when they next open the chat they immediately see the explanation
 *   instead of being silently re-listed as seekers.
 * - If the pair had a co-owned booking_group with no paid slots,
 *   the group and its agreement_codes are dissolved so users can
 *   re-negotiate cleanly. If any slot has been paid, the group is
 *   left intact (payment integrity wins) and the reason is annotated.
 */

function getDb() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

type Seeker = {
  id: string
  session_id: string | null
  accommodation_id: string | null
  accommodation_name: string | null
  full_name: string | null
  matched_with: string | null
  group_id: string | null
  slot_number: number | null
}

export async function POST(req: Request) {
  const { seekerId, reason: rawReason } = await req.json().catch(() => ({}))
  if (!seekerId) {
    return NextResponse.json({ error: "Missing seekerId" }, { status: 400 })
  }

  const reason = typeof rawReason === "string" ? rawReason.trim().slice(0, 500) : ""
  const db = getDb()

  // Pull the seeker we're unmatching, then pull their current partner (if any)
  const { data: seekerA, error: errA } = await db
    .from("roommate_seekers")
    .select("id, session_id, accommodation_id, accommodation_name, full_name, matched_with, group_id, slot_number")
    .eq("id", seekerId)
    .single<Seeker>()

  if (errA || !seekerA) {
    return NextResponse.json({ error: "Seeker not found", details: errA?.message }, { status: 404 })
  }

  let seekerB: Seeker | null = null
  if (seekerA.matched_with) {
    const { data } = await db
      .from("roommate_seekers")
      .select("id, session_id, accommodation_id, accommodation_name, full_name, matched_with, group_id, slot_number")
      .eq("id", seekerA.matched_with)
      .maybeSingle<Seeker>()
    seekerB = data ?? null
  }

  // 1. Reset both sides. Using a shared update blob so they always come back
  //    to a clean "seeking" state with no stale match consent flags.
  const resetBlob = {
    status: "seeking" as const,
    matched_with: null,
    admin_matched: false,
    user_consent: null,
    partner_consent: null,
    match_confirmed_by_user: false,
    match_confirmed_by_partner: false,
    match_proposed_by: null,
    consent_notified_at: null,
    unmatch_reason: reason || null,
    unmatched_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  await db.from("roommate_seekers").update(resetBlob).eq("id", seekerA.id)
  if (seekerB) {
    await db.from("roommate_seekers").update(resetBlob).eq("id", seekerB.id)
  }

  // 2. Dissolve the co-owned booking_group if (a) both sides shared a group
  //    and (b) neither slot has been paid. If anything is paid, leave
  //    the group alone — we don't want to blow up a live payment chain.
  let groupAction: "none" | "dissolved" | "kept_due_to_payment" = "none"
  if (seekerA.group_id && seekerB && seekerA.group_id === seekerB.group_id) {
    const sharedGroupId = seekerA.group_id
    const { data: paidRows } = await db
      .from("agreement_codes")
      .select("id")
      .eq("group_id", sharedGroupId)
      .eq("payment_status", "paid")
      .limit(1)

    if (paidRows && paidRows.length > 0) {
      groupAction = "kept_due_to_payment"
    } else {
      // Unlink both seekers from the group
      await db
        .from("roommate_seekers")
        .update({ group_id: null, slot_number: null })
        .in("id", [seekerA.id, seekerB.id])

      // Delete unpaid agreement_codes in the group
      await db.from("agreement_codes").delete().eq("group_id", sharedGroupId)

      // Delete the group itself
      await db.from("booking_groups").delete().eq("id", sharedGroupId)
      groupAction = "dissolved"
    }
  }

  // 3. Inject friendly notification into each user's AI chat
  async function inject(sessionId: string | null, accommodationId: string | null, firstName: string | null, partnerName: string | null, partnerAccom: string | null) {
    if (!sessionId || !accommodationId) return
    const intro = firstName ? `Hi ${firstName}!` : "Hi!"
    const base =
      reason && reason.length > 0
        ? `${intro} Our admin has unmatched you from your previous roommate suggestion${partnerName ? ` (${partnerName})` : ""}. Reason: ${reason}`
        : `${intro} Our admin has unmatched you from your previous roommate suggestion${partnerName ? ` (${partnerName})` : ""}.`
    const tail = partnerAccom
      ? ` They were registered for ${partnerAccom}. You're still active in our roommate finder for your apartment — if a compatible student joins, we'll reach out again.`
      : ` You're still active in our roommate finder — if a compatible student joins, we'll reach out again.`

    const msg = {
      role: "assistant",
      id: crypto.randomUUID(),
      parts: [{ type: "text", text: base + tail }],
    }

    const { data: chat } = await db
      .from("chat_histories")
      .select("id, messages")
      .eq("session_id", sessionId)
      .eq("accommodation_id", accommodationId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (chat) {
      const msgs = Array.isArray(chat.messages) ? chat.messages : []
      await db
        .from("chat_histories")
        .update({ messages: [...msgs, msg], updated_at: new Date().toISOString() })
        .eq("id", chat.id)
    } else {
      const { data: accom } = await db
        .from("accommodations")
        .select("name")
        .eq("id", accommodationId)
        .single()
      await db.from("chat_histories").insert({
        session_id: sessionId,
        accommodation_id: accommodationId,
        accommodation_name: accom?.name ?? "Unknown",
        messages: [msg],
      })
    }
  }

  await Promise.all([
    inject(
      seekerA.session_id,
      seekerA.accommodation_id,
      seekerA.full_name?.split(" ")[0] ?? null,
      seekerB?.full_name ?? null,
      seekerB?.accommodation_name ?? null,
    ),
    seekerB
      ? inject(
          seekerB.session_id,
          seekerB.accommodation_id,
          seekerB.full_name?.split(" ")[0] ?? null,
          seekerA.full_name ?? null,
          seekerA.accommodation_name ?? null,
        )
      : Promise.resolve(),
  ])

  return NextResponse.json({
    success: true,
    unmatched: [seekerA.full_name, seekerB?.full_name ?? null].filter(Boolean),
    groupAction,
    reason: reason || null,
  })
}
