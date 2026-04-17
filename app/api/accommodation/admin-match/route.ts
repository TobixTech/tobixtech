import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

/**
 * Admin manually matches two roommate seekers.
 *
 * Behaviour (upgraded):
 *   1. Flag both seekers as matched & pending consent (same as before).
 *   2. Auto-create or merge their `booking_groups` so that once both
 *      users have (or generate) an agreement_code, they pay SPLIT
 *      shares instead of two full individual amounts.
 *   3. Inject match notifications into both AI chats.
 *
 * Merge rules:
 *   • Neither user has a code yet  → create a fresh forming group of 2;
 *     link both seekers to it.
 *   • Only one user has a code     → the codeless seeker inherits that
 *     group as slot 2; group bumps to max_occupants = 2.
 *   • Both users already have codes → merge the smaller group into the
 *     larger group IFF neither side has paid. Otherwise skip the group
 *     merge (payment integrity wins) but still mark them matched.
 */

function getDb() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

type Seeker = {
  id: string
  session_id: string
  accommodation_id: string | null
  accommodation_name: string | null
  full_name: string | null
  faculty: string | null
  level: string | null
  gender: string | null
  tribe: string | null
  religion: string | null
  group_id: string | null
  slot_number: number | null
}

type BookingGroup = {
  id: string
  group_code: string
  accommodation_id: string | null
  accommodation_name: string | null
  total_price: number
  max_occupants: number
  current_occupants: number
  status: string
}

type AgreementCode = {
  id: string
  code: string
  group_id: string | null
  slot_number: number | null
  share_amount: number | null
  payment_status: string | null
  negotiated_price: number | null
  agreed_price: number | null
}

async function fetchSeekerCode(
  db: ReturnType<typeof getDb>,
  seeker: Seeker,
): Promise<AgreementCode | null> {
  if (!seeker.session_id || !seeker.accommodation_id) return null
  const { data } = await db
    .from("agreement_codes")
    .select("id, code, group_id, slot_number, share_amount, payment_status, negotiated_price, agreed_price")
    .eq("session_id", seeker.session_id)
    .eq("accommodation_id", seeker.accommodation_id)
    .maybeSingle()
  return (data as AgreementCode) ?? null
}

async function fetchGroup(
  db: ReturnType<typeof getDb>,
  groupId: string,
): Promise<BookingGroup | null> {
  const { data } = await db
    .from("booking_groups")
    .select(
      "id, group_code, accommodation_id, accommodation_name, total_price, max_occupants, current_occupants, status",
    )
    .eq("id", groupId)
    .maybeSingle()
  return (data as BookingGroup) ?? null
}

/** Expand an existing group to hold one more occupant; recompute share amounts. */
async function widenGroupForOnePartner(
  db: ReturnType<typeof getDb>,
  group: BookingGroup,
  incomingSeeker: Seeker,
  incomingCode: AgreementCode | null,
): Promise<{ ok: boolean; personCode?: string; note?: string }> {
  const newMax = Math.min(4, Math.max(group.max_occupants, group.current_occupants + 1))
  const newShare = group.total_price > 0 ? Math.ceil(group.total_price / newMax) : 0

  // Refuse to widen if any existing slot has been paid — changing share amounts mid-flight
  // would desync what users already paid. We still flag them matched, just skip the split.
  const { data: paidRows } = await db
    .from("agreement_codes")
    .select("id")
    .eq("group_id", group.id)
    .eq("payment_status", "paid")
    .limit(1)
  if (paidRows && paidRows.length > 0) {
    return { ok: false, note: "group_has_paid_slot" }
  }

  // Update all existing slots to the new share amount
  await db
    .from("agreement_codes")
    .update({ share_amount: newShare })
    .eq("group_id", group.id)
    .is("legacy_code", null)

  // If the incoming seeker already has a code in their own (solo) group, move it
  if (incomingCode) {
    const oldGroupId = incomingCode.group_id
    const nextSlot = group.current_occupants + 1
    const newPersonCode = `${group.group_code}-${nextSlot}`

    await db
      .from("agreement_codes")
      .update({
        legacy_code: incomingCode.code,
        code: newPersonCode,
        group_id: group.id,
        slot_number: nextSlot,
        share_amount: newShare,
        payment_status: "unpaid",
      })
      .eq("id", incomingCode.id)

    // Retire the old solo group (mark cancelled)
    if (oldGroupId && oldGroupId !== group.id) {
      await db
        .from("booking_groups")
        .update({ status: "cancelled", updated_at: new Date().toISOString() })
        .eq("id", oldGroupId)
    }

    // Also fix chat_histories.agreement_code reference for this session
    await db
      .from("chat_histories")
      .update({ agreement_code: newPersonCode, updated_at: new Date().toISOString() })
      .eq("session_id", incomingSeeker.session_id)
      .eq("accommodation_id", incomingSeeker.accommodation_id)

    await db
      .from("booking_groups")
      .update({
        max_occupants: newMax,
        current_occupants: nextSlot,
        status: nextSlot >= newMax ? "complete" : "forming",
        updated_at: new Date().toISOString(),
      })
      .eq("id", group.id)

    // Link seeker row to the group
    await db
      .from("roommate_seekers")
      .update({ group_id: group.id, slot_number: nextSlot })
      .eq("id", incomingSeeker.id)

    return { ok: true, personCode: newPersonCode }
  }

  // Incoming seeker has no code yet — just reserve a slot for them
  const nextSlot = group.current_occupants + 1
  await db
    .from("booking_groups")
    .update({
      max_occupants: newMax,
      current_occupants: nextSlot,
      status: nextSlot >= newMax ? "complete" : "forming",
      updated_at: new Date().toISOString(),
    })
    .eq("id", group.id)

  await db
    .from("roommate_seekers")
    .update({ group_id: group.id, slot_number: nextSlot })
    .eq("id", incomingSeeker.id)

  return { ok: true }
}

/**
 * Core orchestration: decide which of the three merge cases applies
 * and run the appropriate path.
 */
async function orchestrateGroupMerge(
  db: ReturnType<typeof getDb>,
  seekerA: Seeker,
  seekerB: Seeker,
): Promise<{
  mergeResult: "created" | "joined_existing" | "skipped_paid" | "skipped_cross_apartment" | "noop"
  personCodeA?: string
  personCodeB?: string
  groupId?: string
}> {
  // Safety: only merge groups within the same accommodation
  if (!seekerA.accommodation_id || !seekerB.accommodation_id) return { mergeResult: "noop" }
  if (seekerA.accommodation_id !== seekerB.accommodation_id) {
    return { mergeResult: "skipped_cross_apartment" }
  }

  const [codeA, codeB] = await Promise.all([
    fetchSeekerCode(db, seekerA),
    fetchSeekerCode(db, seekerB),
  ])

  // Case: neither has a code → create a forming group of 2 and link both seekers.
  if (!codeA && !codeB) {
    // We need *something* to seed total_price. Best-effort: pull accommodation price midpoint.
    const { data: accom } = await db
      .from("accommodations")
      .select("name, min_price, max_price")
      .eq("id", seekerA.accommodation_id)
      .single()
    const seedTotal = Math.round((Number(accom?.min_price ?? 0) + Number(accom?.max_price ?? 0)) / 2)

    // Generate a placeholder group_code using the helper we just added
    const { data: genRow } = await db.rpc("generate_tbx_code")
    const groupCode: string = (genRow as unknown as string) ?? `TBX${Math.random().toString(36).slice(2, 5).toUpperCase()}`

    const { data: newGroup, error: groupErr } = await db
      .from("booking_groups")
      .insert({
        group_code: groupCode,
        accommodation_id: seekerA.accommodation_id,
        accommodation_name: accom?.name ?? seekerA.accommodation_name ?? "Unknown",
        total_price: seedTotal,
        max_occupants: 2,
        current_occupants: 0,
        status: "forming",
      })
      .select("id")
      .single()

    if (groupErr || !newGroup) return { mergeResult: "noop" }

    await db
      .from("roommate_seekers")
      .update({ group_id: newGroup.id, slot_number: 1 })
      .eq("id", seekerA.id)
    await db
      .from("roommate_seekers")
      .update({ group_id: newGroup.id, slot_number: 2 })
      .eq("id", seekerB.id)

    return { mergeResult: "created", groupId: newGroup.id }
  }

  // Case: only one has a code → other inherits that group
  if (codeA && !codeB) {
    if (!codeA.group_id) return { mergeResult: "noop" }
    const group = await fetchGroup(db, codeA.group_id)
    if (!group) return { mergeResult: "noop" }
    const res = await widenGroupForOnePartner(db, group, seekerB, null)
    return { mergeResult: res.ok ? "joined_existing" : "skipped_paid", groupId: group.id }
  }
  if (codeB && !codeA) {
    if (!codeB.group_id) return { mergeResult: "noop" }
    const group = await fetchGroup(db, codeB.group_id)
    if (!group) return { mergeResult: "noop" }
    const res = await widenGroupForOnePartner(db, group, seekerA, null)
    return { mergeResult: res.ok ? "joined_existing" : "skipped_paid", groupId: group.id }
  }

  // Case: both have codes → merge smaller into larger
  if (codeA && codeB) {
    if (codeA.group_id === codeB.group_id) {
      return { mergeResult: "noop", groupId: codeA.group_id ?? undefined }
    }
    if (!codeA.group_id || !codeB.group_id) return { mergeResult: "noop" }

    const [groupA, groupB] = await Promise.all([
      fetchGroup(db, codeA.group_id),
      fetchGroup(db, codeB.group_id),
    ])
    if (!groupA || !groupB) return { mergeResult: "noop" }

    // Refuse if either side has any paid slot
    const { data: paidAny } = await db
      .from("agreement_codes")
      .select("id")
      .in("group_id", [groupA.id, groupB.id])
      .eq("payment_status", "paid")
      .limit(1)
    if (paidAny && paidAny.length > 0) {
      return { mergeResult: "skipped_paid" }
    }

    // Keep groupA as the survivor; move B into A
    const res = await widenGroupForOnePartner(db, groupA, seekerB, codeB)
    return { mergeResult: res.ok ? "joined_existing" : "skipped_paid", groupId: groupA.id, personCodeB: res.personCode }
  }

  return { mergeResult: "noop" }
}

export async function POST(req: Request) {
  const { seekerAId, seekerBId } = await req.json()

  if (!seekerAId || !seekerBId) {
    return NextResponse.json({ error: "Missing seekerAId or seekerBId" }, { status: 400 })
  }

  const db = getDb()

  // Fetch both seeker rows in full
  const [{ data: seekerA, error: errA }, { data: seekerB, error: errB }] = await Promise.all([
    db.from("roommate_seekers").select("*").eq("id", seekerAId).single(),
    db.from("roommate_seekers").select("*").eq("id", seekerBId).single(),
  ])

  if (!seekerA || !seekerB) {
    return NextResponse.json(
      { error: "One or both seekers not found", errA: errA?.message, errB: errB?.message },
      { status: 404 },
    )
  }

  // Hard block: roommates must be at the same accommodation, otherwise they
  // literally cannot share a room. This prevents nonsensical matches like
  // Peace Hostel + Sunshine Apartment that then bloat the booking_groups
  // table and confuse both the AI and the students.
  if (
    !seekerA.accommodation_id ||
    !seekerB.accommodation_id ||
    seekerA.accommodation_id !== seekerB.accommodation_id
  ) {
    return NextResponse.json(
      {
        error: "Seekers are registered for different accommodations and cannot be matched as roommates.",
        seekerAAccommodation: seekerA.accommodation_name,
        seekerBAccommodation: seekerB.accommodation_name,
      },
      { status: 400 },
    )
  }

  // 1. Flag both seekers as matched (consent still pending)
  await Promise.all([
    db.from("roommate_seekers").update({
      status: "matched",
      matched_with: seekerBId,
      admin_matched: true,
      user_consent: "pending",
      partner_consent: "pending",
      match_proposed_by: "admin",
      updated_at: new Date().toISOString(),
    }).eq("id", seekerAId),
    db.from("roommate_seekers").update({
      status: "matched",
      matched_with: seekerAId,
      admin_matched: true,
      user_consent: "pending",
      partner_consent: "pending",
      match_proposed_by: "admin",
      updated_at: new Date().toISOString(),
    }).eq("id", seekerBId),
  ])

  // 2. Audit trail
  await db.from("roommate_match_notifications").insert([
    {
      seeker_id: seekerAId,
      partner_id: seekerBId,
      session_id: seekerA.session_id,
      accommodation_id: seekerA.accommodation_id,
      notification_type: "match_found",
    },
    {
      seeker_id: seekerBId,
      partner_id: seekerAId,
      session_id: seekerB.session_id,
      accommodation_id: seekerB.accommodation_id,
      notification_type: "match_proposal",
    },
  ])

  // 3. Auto-create / merge booking groups so share codes work
  const mergeOutcome = await orchestrateGroupMerge(db, seekerA as Seeker, seekerB as Seeker)

  // 4. Inject chat notifications for each user
  const matchFoundPayload = JSON.stringify({
    partner_faculty: seekerB.faculty ?? "Not stated",
    partner_level: seekerB.level ?? "Not stated",
    partner_gender: seekerB.gender ?? "Not stated",
    partner_tribe: seekerB.tribe ?? "Not stated",
    partner_religion: seekerB.religion ?? "Not stated",
    seeker_id: String(seekerAId),
    partner_id: String(seekerBId),
    accommodation_id: String(seekerA.accommodation_id),
    matched_by: "admin",
    merge_result: mergeOutcome.mergeResult,
  })

  const matchProposalPayload = JSON.stringify({
    partner_faculty: seekerA.faculty ?? "Not stated",
    partner_level: seekerA.level ?? "Not stated",
    partner_gender: seekerA.gender ?? "Not stated",
    partner_tribe: seekerA.tribe ?? "Not stated",
    partner_religion: seekerA.religion ?? "Not stated",
    seeker_id: String(seekerBId),
    partner_id: String(seekerAId),
    accommodation_id: String(seekerB.accommodation_id),
    matched_by: "admin",
    merge_result: mergeOutcome.mergeResult,
  })

  const matchFoundMsg = {
    role: "assistant",
    id: crypto.randomUUID(),
    parts: [{ type: "text", text: `[MATCH_FOUND: ${matchFoundPayload}]` }],
  }
  const matchProposalMsg = {
    role: "assistant",
    id: crypto.randomUUID(),
    parts: [{ type: "text", text: `[MATCH_PROPOSAL: ${matchProposalPayload}]` }],
  }

  async function injectChat(sessionId: string, accommodationId: string, fallbackName: string | null, msgObj: object) {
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
      await db.from("chat_histories").update({
        messages: [...msgs, msgObj],
        updated_at: new Date().toISOString(),
      }).eq("id", chat.id)
      return "updated" as const
    }
    const { data: accomRow } = await db.from("accommodations").select("name").eq("id", accommodationId).single()
    await db.from("chat_histories").insert({
      session_id: sessionId,
      accommodation_id: accommodationId,
      accommodation_name: accomRow?.name ?? fallbackName ?? "Unknown",
      messages: [msgObj],
    })
    return "created" as const
  }

  const [chatAResult, chatBResult] = await Promise.all([
    injectChat(seekerA.session_id, seekerA.accommodation_id, seekerA.accommodation_name, matchFoundMsg),
    injectChat(seekerB.session_id, seekerB.accommodation_id, seekerB.accommodation_name, matchProposalMsg),
  ])

  return NextResponse.json({
    success: true,
    seekerA: seekerA.full_name,
    seekerB: seekerB.full_name,
    mergeResult: mergeOutcome.mergeResult,
    groupId: mergeOutcome.groupId ?? null,
    chatAResult,
    chatBResult,
  })
}
