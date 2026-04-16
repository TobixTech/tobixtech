import { createClient } from "@/lib/supabase/server"
import { NextRequest } from "next/server"

/**
 * Verify an agreement code (used by the landlord-side flow / future WhatsApp bot).
 *
 * Accepts EITHER:
 *   - person code:   "TBX4K9-1"  (shared listings)
 *   - solo / legacy: "TBX4K9"    (solo listings — also serves as group code)
 *
 * On a person code: marks ONLY that slot as paid + records verifier name.
 * On a group code (solo): marks the single slot as paid (legacy behavior).
 *
 * Decrements rooms_available on the accommodation only when ALL slots in the
 * group are paid (so a half-paid shared room does not vanish from listings).
 */
export async function POST(req: NextRequest) {
  try {
    const { code, name } = await req.json()

    if (!code?.trim()) {
      return Response.json({ error: "Agreement code is required" }, { status: 400 })
    }
    if (!name?.trim()) {
      return Response.json({ error: "Your name is required to verify" }, { status: 400 })
    }

    const supabase = await createClient()
    const normalized = code.trim().toUpperCase()

    // Look up the agreement code by exact match first (handles both formats)
    const { data: agreementCode, error } = await supabase
      .from("agreement_codes")
      .select("*")
      .eq("code", normalized)
      .maybeSingle()

    if (error || !agreementCode) {
      return Response.json({ error: "Invalid agreement code" }, { status: 404 })
    }

    if (agreementCode.payment_status === "paid" || agreementCode.status === "used") {
      return Response.json({ error: "This agreement code has already been used" }, { status: 409 })
    }

    // Mark THIS person/slot as paid
    await supabase
      .from("agreement_codes")
      .update({
        status: "used",
        payment_status: "paid",
        paid_at: new Date().toISOString(),
        verified_by_name: name.trim(),
        occupant_name: agreementCode.occupant_name ?? name.trim(),
      })
      .eq("id", agreementCode.id)

    // If part of a booking group, check if every slot is now paid
    let groupFullyPaid = false
    if (agreementCode.group_id) {
      const [{ count: totalCodes }, { count: paidCodes }, { data: group }] = await Promise.all([
        supabase
          .from("agreement_codes")
          .select("id", { count: "exact", head: true })
          .eq("group_id", agreementCode.group_id),
        supabase
          .from("agreement_codes")
          .select("id", { count: "exact", head: true })
          .eq("group_id", agreementCode.group_id)
          .eq("payment_status", "paid"),
        supabase
          .from("booking_groups")
          .select("max_occupants")
          .eq("id", agreementCode.group_id)
          .single(),
      ])

      const expected = group?.max_occupants ?? totalCodes ?? 1
      groupFullyPaid = (paidCodes ?? 0) >= expected

      await supabase
        .from("booking_groups")
        .update({
          status: groupFullyPaid ? "paid" : "complete",
          updated_at: new Date().toISOString(),
        })
        .eq("id", agreementCode.group_id)
    } else {
      // Legacy code with no group — treat as a solo full payment
      groupFullyPaid = true
    }

    // Only decrement rooms_available when the group is fully paid
    if (groupFullyPaid && agreementCode.accommodation_id) {
      const { data: listing } = await supabase
        .from("accommodations")
        .select("rooms_available, name")
        .eq("id", agreementCode.accommodation_id)
        .single()

      if (listing) {
        const newRooms = Math.max(0, (listing.rooms_available ?? 1) - 1)
        await supabase
          .from("accommodations")
          .update({
            rooms_available: newRooms,
            ...(newRooms === 0 ? { is_available: false } : {}),
          })
          .eq("id", agreementCode.accommodation_id)

        return Response.json({
          ok: true,
          accommodation_name: listing.name,
          negotiated_price: agreementCode.negotiated_price,
          share_amount: agreementCode.share_amount,
          slot_number: agreementCode.slot_number,
          group_fully_paid: true,
          verified_by_name: name.trim(),
          rooms_remaining: newRooms,
          is_full: newRooms === 0,
        })
      }
    }

    return Response.json({
      ok: true,
      accommodation_name: agreementCode.accommodation_name,
      verified_by_name: name.trim(),
      negotiated_price: agreementCode.negotiated_price,
      share_amount: agreementCode.share_amount,
      slot_number: agreementCode.slot_number,
      group_fully_paid: groupFullyPaid,
    })
  } catch (err) {
    console.error("[verify-code]", err)
    return Response.json({ error: "Server error" }, { status: 500 })
  }
}
