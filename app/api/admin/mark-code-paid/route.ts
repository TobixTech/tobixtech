import { type NextRequest, NextResponse } from "next/server"
import { verifyAdminSession } from "@/lib/admin-auth"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * Admin-only endpoint to manually mark a single agreement_code slot as paid.
 *
 * Used when:
 *  - A roommate paid in cash / bank transfer (no Paystack webhook will fire)
 *  - Paystack webhook failed and we need to reconcile by hand
 *  - A deal was confirmed offline and you want the booking to look "paid" to the system
 *
 * Mirrors the Paystack webhook's post-payment logic:
 *  1. Flip agreement_codes.payment_status = 'paid' (+ paid_at)
 *  2. Upsert a booking_payments audit row (payment_method = 'admin_manual')
 *  3. If every slot in the group is now paid:
 *       - flip booking_groups.status = 'paid'
 *       - start inspection window (pending + deadline), using group override or default_hours
 *       - decrement accommodations.rooms_available by 1
 *       - flip accommodations.is_available = false when it reaches 0
 */

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

async function getSettingInt(key: string, fallback: number): Promise<number> {
  const db = createServiceClient()
  const { data } = await db.from("site_settings").select("value").eq("key", key).maybeSingle()
  const n = Number(data?.value)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

async function getSettingBool(key: string, fallback: boolean): Promise<boolean> {
  const db = createServiceClient()
  const { data } = await db.from("site_settings").select("value").eq("key", key).maybeSingle()
  if (!data) return fallback
  return data.value === "true"
}

export async function POST(req: NextRequest) {
  if (!(await verifyAdminSession()).valid) return NextResponse.json({ error: "forbidden" }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const codeId = typeof body?.codeId === "string" ? body.codeId : null
  const note = typeof body?.note === "string" ? body.note.slice(0, 240) : null
  if (!codeId) return NextResponse.json({ error: "codeId required" }, { status: 400 })

  const db = createServiceClient()

  // 1. Load the slot
  const { data: code, error: codeErr } = await db
    .from("agreement_codes")
    .select("id, code, group_id, accommodation_id, share_amount, payment_status, occupant_name, occupant_whatsapp")
    .eq("id", codeId)
    .maybeSingle()
  if (codeErr || !code) return NextResponse.json({ error: "code not found" }, { status: 404 })

  // Verified shared bookings can settle only through verified provider reconciliation.
  if (code.group_id) {
    const { data: issuance, error } = await db
      .from("verified_shared_booking_issuances")
      .select("group_id")
      .eq("group_id", code.group_id)
      .maybeSingle()
    if (error) return NextResponse.json({ error: "Could not verify booking settlement mode" }, { status: 503 })
    if (issuance) return NextResponse.json({ error: "Verified shared bookings require provider reconciliation" }, { status: 409 })
  }
  if (code.payment_status === "paid") {
    return NextResponse.json({ ok: true, alreadyPaid: true, code: code.code })
  }

  const paidAt = new Date().toISOString()

  // 2. Flip the slot to paid
  const { error: upErr } = await db
    .from("agreement_codes")
    .update({ payment_status: "paid", paid_at: paidAt })
    .eq("id", codeId)
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 })

  // 3. Write an audit row to booking_payments (best-effort). Column names
  //    must match the schema: person_code (required), paystack_reference,
  //    amount in naira, and channel for the payment method.
  try {
    await db.from("booking_payments").insert({
      person_code: code.code,
      agreement_code_id: codeId,
      group_id: code.group_id,
      amount: code.share_amount ?? 0,
      currency: "NGN",
      status: "paid",
      channel: "admin_manual",
      paystack_reference: `admin-manual-${codeId}-${Date.now()}`,
      paid_at: paidAt,
      metadata: { note: note ?? "Manually marked paid by admin" },
    })
  } catch {
    /* audit is best-effort; not blocking */
  }

  // 4. Group rollup — if every slot is paid, flip group + decrement rooms + start inspection
  let groupFullyPaid = false
  let accommodationIdToDecrement: string | null = null

  if (code.group_id) {
    const { data: group } = await db
      .from("booking_groups")
      .select("id, max_occupants, inspection_hours, accommodation_id")
      .eq("id", code.group_id)
      .maybeSingle()

    const { count: paidCount } = await db
      .from("agreement_codes")
      .select("id", { count: "exact", head: true })
      .eq("group_id", code.group_id)
      .eq("payment_status", "paid")

    if (group && paidCount !== null && paidCount >= group.max_occupants) {
      groupFullyPaid = true
      accommodationIdToDecrement = group.accommodation_id ?? null

      const inspectionEnabled = await getSettingBool("inspection_enabled", true)
      const defaultHours = await getSettingInt("inspection_hours_default", 72)
      const hours = group.inspection_hours ?? defaultHours

      const groupUpdate: Record<string, unknown> = { status: "paid", updated_at: paidAt }
      if (inspectionEnabled) {
        groupUpdate.inspection_status = "pending"
        groupUpdate.inspection_deadline = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
      } else {
        groupUpdate.inspection_status = "auto_released"
        groupUpdate.funds_released_at = paidAt
      }
      await db.from("booking_groups").update(groupUpdate).eq("id", code.group_id)
    }
  } else {
    // Solo code (no group) — treat this single payment as "fully paid"
    groupFullyPaid = true
    accommodationIdToDecrement = code.accommodation_id ?? null
  }

  // 5. Decrement rooms_available when group is fully paid
  let newRoomsAvailable: number | null = null
  if (groupFullyPaid && accommodationIdToDecrement) {
    const { data: listing } = await db
      .from("accommodations")
      .select("rooms_available")
      .eq("id", accommodationIdToDecrement)
      .maybeSingle()
    if (listing) {
      newRoomsAvailable = Math.max(0, (listing.rooms_available ?? 1) - 1)
      await db
        .from("accommodations")
        .update({
          rooms_available: newRoomsAvailable,
          ...(newRoomsAvailable === 0 ? { is_available: false } : {}),
        })
        .eq("id", accommodationIdToDecrement)
    }
  }

  return NextResponse.json({
    ok: true,
    code: code.code,
    groupFullyPaid,
    newRoomsAvailable,
  })
}
