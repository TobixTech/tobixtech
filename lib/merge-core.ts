/**
 * lib/merge-core.ts
 *
 * Pure helpers for the booking merge & occupancy-switch system.
 *
 * The two transformations we support are:
 *   1. MERGE  — combine two booking_groups on the same listing into one
 *               group. Loser group is absorbed; its agreement_codes get
 *               new slot numbers in the survivor group, share_amount is
 *               re-split, and outstanding_balance is recomputed.
 *   2. SWITCH — change a single group's occupancy (solo <-> shared, or
 *               shared 2 -> shared 3). Recalc share_amount and balance
 *               for every existing slot.
 *
 * In both cases the math is identical: each slot's
 *   share_amount = floor(total_price / new_max_occupants)
 *   outstanding_balance = share_amount - total_paid
 * (positive => owed by student, negative => credit to refund manually)
 */

import type { SupabaseClient } from "@supabase/supabase-js"

export type OccupancyMode = "solo" | "shared" | "both"

export interface AgreementCode {
  id: string
  code: string
  group_id: string | null
  slot_number: number | null
  share_amount: number | null
  total_paid: number
  outstanding_balance: number
  payment_status: string | null
  occupant_name: string | null
  occupant_whatsapp: string | null
  previous_shares: unknown
}

export interface BookingGroup {
  id: string
  group_code: string
  accommodation_id: string | null
  total_price: number
  max_occupants: number
  current_occupants: number
  status: string
  merge_locked: boolean
}

/**
 * Recompute share_amount and outstanding_balance for every slot in a
 * group given the new max_occupants. Returns the updates we need to
 * persist; the caller is responsible for the actual writes (so we can
 * batch in a single transaction if needed).
 */
export function computeSlotUpdates(args: {
  totalPrice: number
  newMaxOccupants: number
  slots: AgreementCode[]
}): Array<{
  id: string
  share_amount: number
  outstanding_balance: number
  previous_shares: unknown[]
}> {
  const { totalPrice, newMaxOccupants, slots } = args
  const safeMax = Math.max(1, Math.min(4, newMaxOccupants))
  const newShare = Math.floor(totalPrice / safeMax)

  return slots.map((s) => {
    const prev = Array.isArray(s.previous_shares) ? (s.previous_shares as unknown[]) : []
    const history = [
      ...prev,
      {
        share_amount: s.share_amount,
        max_occupants_at_time: s.share_amount && s.share_amount > 0
          ? Math.max(1, Math.round(totalPrice / s.share_amount))
          : null,
        changed_at: new Date().toISOString(),
      },
    ]
    return {
      id: s.id,
      share_amount: newShare,
      // total_paid is NOT recomputed — it's the actual money paid to
      // Paystack so far. Outstanding is the gap between that and the
      // new required share.
      outstanding_balance: newShare - (s.total_paid ?? 0),
      previous_shares: history,
    }
  })
}

/**
 * Score how compatible two booking groups are for AI-suggested merges.
 *   - Same accommodation_id is mandatory (caller filters this).
 *   - Combined occupants must fit under listing.max_roommates.
 *   - Both groups' total_price should be reasonably close (within 15%).
 * Returns 0..100; <40 means "don't suggest".
 */
export function scoreMergeCompatibility(args: {
  source: BookingGroup
  target: BookingGroup
  listingMaxOccupants: number
}): { score: number; reasons: string[] } {
  const { source, target, listingMaxOccupants } = args
  const reasons: string[] = []
  let score = 100

  const combinedOccupants = source.current_occupants + target.current_occupants
  if (combinedOccupants > listingMaxOccupants) {
    return { score: 0, reasons: [`combined occupants ${combinedOccupants} exceed listing cap ${listingMaxOccupants}`] }
  }

  if (source.merge_locked || target.merge_locked) {
    return { score: 0, reasons: ["one or both groups are merge-locked by admin"] }
  }
  if (source.status === "cancelled" || target.status === "cancelled") {
    return { score: 0, reasons: ["one or both groups are cancelled"] }
  }

  // Price compatibility: within 15% of each other gets full marks; up to
  // 40% reduces score; beyond that, reject.
  const priceA = source.total_price
  const priceB = target.total_price
  const priceDelta = Math.abs(priceA - priceB) / Math.max(priceA, priceB)
  if (priceDelta > 0.4) {
    return { score: 0, reasons: [`price gap too large: ${(priceDelta * 100).toFixed(0)}%`] }
  } else if (priceDelta > 0.15) {
    score -= Math.round(priceDelta * 100)
    reasons.push(`prices differ by ${(priceDelta * 100).toFixed(0)}% — students must agree on the higher one`)
  } else {
    reasons.push("prices match closely")
  }

  // Status alignment: both forming = ideal; one paid = trickier
  if (source.status === "paid" && target.status === "paid") {
    reasons.push("both groups already paid — admin must rebalance manually")
    score -= 20
  } else if (source.status === "paid" || target.status === "paid") {
    reasons.push("one group is already paid — the other will need to top up to match")
    score -= 10
  } else {
    reasons.push("both groups are still forming — clean merge")
  }

  return { score: Math.max(0, score), reasons }
}

/**
 * Execute a merge. We pick the SURVIVOR (typically the older / paid /
 * higher-price group) and re-home everyone from the LOSER into it.
 *
 * Steps:
 *   1. Validate listing cap is respected (caller should have done it).
 *   2. Reassign loser's agreement_codes to survivor's group_id with new slots.
 *   3. If price differs, take the SURVIVOR's price (loser's students will
 *      have an outstanding_balance > 0 to top up).
 *   4. Recompute share_amount + outstanding_balance for every slot.
 *   5. Update booking_groups: survivor gets new max_occupants/current_occupants;
 *      loser is marked status='merged' with merge_locked=true.
 */
export async function executeMerge(args: {
  db: SupabaseClient
  survivorGroupId: string
  loserGroupId: string
  listingMaxOccupants: number
  performedBy: "ai" | "admin" | "student"
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const { db, survivorGroupId, loserGroupId, listingMaxOccupants, performedBy } = args

  // Load both groups + their slots
  const [{ data: survivor }, { data: loser }] = await Promise.all([
    db.from("booking_groups").select("*").eq("id", survivorGroupId).maybeSingle(),
    db.from("booking_groups").select("*").eq("id", loserGroupId).maybeSingle(),
  ])
  if (!survivor || !loser) return { ok: false, reason: "group_not_found" }
  if (survivor.merge_locked || loser.merge_locked) return { ok: false, reason: "merge_locked" }
  if (survivor.accommodation_id !== loser.accommodation_id) {
    return { ok: false, reason: "different_listings" }
  }

  const [{ data: survivorSlots }, { data: loserSlots }] = await Promise.all([
    db.from("agreement_codes").select("*").eq("group_id", survivorGroupId).order("slot_number", { ascending: true }),
    db.from("agreement_codes").select("*").eq("group_id", loserGroupId).order("slot_number", { ascending: true }),
  ])
  const sSlots = (survivorSlots ?? []) as unknown as AgreementCode[]
  const lSlots = (loserSlots ?? []) as unknown as AgreementCode[]
  const total = sSlots.length + lSlots.length
  if (total > listingMaxOccupants) {
    return { ok: false, reason: `would exceed cap (${total} > ${listingMaxOccupants})` }
  }

  // Survivor price wins (typically the higher one, since students must
  // pay the agreed total). Admin can override later via the Pending
  // Merges panel if both sides agree on a different price.
  const finalTotalPrice = survivor.total_price
  const newMaxOccupants = total

  // Reassign loser's slots to survivor's group, renumbering after the
  // last survivor slot.
  let nextSlot = sSlots.length
  for (const slot of lSlots) {
    nextSlot += 1
    await db
      .from("agreement_codes")
      .update({
        group_id: survivorGroupId,
        slot_number: nextSlot,
        // Their personal code becomes <survivor_group_code>-<slot>.
        code: `${survivor.group_code}-${nextSlot}`,
      })
      .eq("id", slot.id)
  }

  // Recompute shares & balances for all slots now in the survivor group
  const allSlots = [...sSlots, ...lSlots] // loser slots will have updated group_id by now in DB but the in-memory copy is fine for math
  const updates = computeSlotUpdates({
    totalPrice: finalTotalPrice,
    newMaxOccupants,
    slots: allSlots,
  })
  for (const u of updates) {
    await db
      .from("agreement_codes")
      .update({
        share_amount: u.share_amount,
        outstanding_balance: u.outstanding_balance,
        previous_shares: u.previous_shares,
      })
      .eq("id", u.id)
  }

  await db
    .from("booking_groups")
    .update({
      max_occupants: newMaxOccupants,
      current_occupants: newMaxOccupants,
      total_price: finalTotalPrice,
      updated_at: new Date().toISOString(),
    })
    .eq("id", survivorGroupId)

  await db
    .from("booking_groups")
    .update({
      status: "merged",
      merge_locked: true,
      admin_notes: `Merged into ${survivor.group_code} by ${performedBy} on ${new Date().toISOString()}`,
      updated_at: new Date().toISOString(),
    })
    .eq("id", loserGroupId)

  return { ok: true }
}

/**
 * Switch a single group's occupancy. Used when a student says "I want
 * to add a roommate" or "I want to stay alone now".
 */
export async function switchOccupancy(args: {
  db: SupabaseClient
  groupId: string
  newMaxOccupants: number
  listingMaxOccupants: number
}): Promise<{ ok: true; updates: number } | { ok: false; reason: string }> {
  const { db, groupId, newMaxOccupants, listingMaxOccupants } = args

  if (newMaxOccupants < 1 || newMaxOccupants > listingMaxOccupants) {
    return { ok: false, reason: "out_of_range" }
  }

  const { data: group } = await db.from("booking_groups").select("*").eq("id", groupId).maybeSingle()
  if (!group) return { ok: false, reason: "group_not_found" }
  if (group.merge_locked) return { ok: false, reason: "merge_locked" }

  const { data: slots } = await db
    .from("agreement_codes")
    .select("*")
    .eq("group_id", groupId)
    .order("slot_number", { ascending: true })

  const existing = (slots ?? []) as unknown as AgreementCode[]
  if (existing.length > newMaxOccupants) {
    return {
      ok: false,
      reason: `cannot shrink: ${existing.length} occupant(s) currently registered, target is ${newMaxOccupants}`,
    }
  }

  const updates = computeSlotUpdates({
    totalPrice: group.total_price,
    newMaxOccupants,
    slots: existing,
  })
  for (const u of updates) {
    await db
      .from("agreement_codes")
      .update({
        share_amount: u.share_amount,
        outstanding_balance: u.outstanding_balance,
        previous_shares: u.previous_shares,
      })
      .eq("id", u.id)
  }

  // If switching solo (1 occupant) and the only remaining slot has
  // a trailing "-N" digit suffix, drop that suffix so the personal code
  // becomes the bare group code. Group codes contain a dash themselves
  // ("TBX-EWFDB") so only strip the trailing digit segment, not the first one.
  if (newMaxOccupants === 1 && existing.length === 1) {
    const only = existing[0]
    if (/^(.+)-(\d+)$/.test(only.code)) {
      const baseCode = only.code.replace(/-\d+$/, "")
      await db.from("agreement_codes").update({ code: baseCode, slot_number: 1 }).eq("id", only.id)
    }
  }

  await db
    .from("booking_groups")
    .update({
      max_occupants: newMaxOccupants,
      current_occupants: existing.length,
      updated_at: new Date().toISOString(),
    })
    .eq("id", groupId)

  return { ok: true, updates: updates.length }
}
