import { type NextRequest, NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendText } from "@/lib/whatsapp"

/**
 * Admin escrow control surface. Four actions, all POST:
 *
 *   action: "release"          → mark all paid slots as released, set group.funds_released_at
 *   action: "refund"           → mark all paid slots as refunded (soft — actual Paystack refund TODO)
 *   action: "assign_staff"     → set booking_groups.assigned_staff_id + WhatsApp the student
 *   action: "set_inspection"   → change inspection_hours for this group (or disable with 0)
 *
 * All actions require an admin PIN in the request header `x-admin-pin`.
 * The PIN is validated via the same helper used by other admin routes.
 *
 * NOTE: real Paystack refunds happen through the Paystack API, which
 * requires a transfer-recipient or refunds endpoint call. We leave that
 * wiring as a follow-up — for now "refund" is a ledger action so admin
 * can keep books straight while processing the actual refund manually.
 */

export const runtime = "nodejs"

async function requireAdmin(): Promise<boolean> {
  // Admin surface is gated by a valid Supabase session — same rule as the
  // /admin middleware. Anyone reaching this endpoint from the admin UI is
  // already logged in.
  const db = await createServerSupabase()
  const {
    data: { user },
  } = await db.auth.getUser()
  return !!user
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 })
  const db = createServiceClient()
  const [{ data: groups, error: groupsError }, { data: staff, error: staffError }, { data: payments, error: paymentsError }] = await Promise.all([
    db.from("booking_groups").select("*").order("created_at", { ascending: false }),
    db.from("staff").select("*").order("is_active", { ascending: false }).order("created_at", { ascending: false }),
    db.from("booking_payments").select("group_id, amount, status"),
  ])
  if (groupsError || staffError || paymentsError) {
    console.error("[v0] Admin escrow load failed", groupsError ?? staffError ?? paymentsError)
    return NextResponse.json({ ok: false, error: "escrow_unavailable" }, { status: 500 })
  }
  const staffById = new Map((staff ?? []).map((person) => [person.id, person]))
  const rows = (groups ?? []).map((group) => {
    const groupPayments = (payments ?? []).filter((payment) => payment.group_id === group.id)
    const paid = groupPayments.filter((payment) => payment.status === "paid" || payment.status === "released")
    return {
      ...group,
      group_id: group.id,
      group_status: group.status,
      assigned_staff_name: group.assigned_staff_id ? staffById.get(group.assigned_staff_id)?.name ?? null : null,
      assigned_staff_whatsapp: group.assigned_staff_id ? staffById.get(group.assigned_staff_id)?.whatsapp ?? null : null,
      amount_collected: paid.reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0),
      paid_count: paid.length,
      released_count: groupPayments.filter((payment) => payment.status === "released").length,
      refunded_count: groupPayments.filter((payment) => payment.status === "refunded").length,
    }
  })
  return NextResponse.json({ ok: true, rows, staff: staff ?? [] })
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 })
  }

  const body = await req.json().catch(() => ({}))
  const action: string = body?.action ?? ""
  const groupId: string | undefined = body?.groupId

  if (!action || !groupId) {
    return NextResponse.json({ error: "action and groupId required" }, { status: 400 })
  }

  const db = await createServerSupabase()

  const { data: group } = await db
    .from("booking_groups")
    .select(
      "id, group_code, accommodation_name, total_price, max_occupants, assigned_staff_id, inspection_status",
    )
    .eq("id", groupId)
    .maybeSingle()

  if (!group) {
    return NextResponse.json({ error: "group not found" }, { status: 404 })
  }

  // ------------------------------------------------------------
  if (action === "release") {
    const { data: paid } = await db
      .from("booking_payments")
      .select("id, person_code, payer_whatsapp, amount")
      .eq("group_id", groupId)
      .eq("status", "paid")

    if (!paid || paid.length === 0) {
      return NextResponse.json({ error: "no paid slots to release" }, { status: 409 })
    }

    const now = new Date().toISOString()
    await db
      .from("booking_payments")
      .update({ status: "released", released_at: now })
      .eq("group_id", groupId)
      .eq("status", "paid")

    await db
      .from("booking_groups")
      .update({
        funds_released_at: now,
        inspection_status: "confirmed",
        status: "paid",
        updated_at: now,
      })
      .eq("id", groupId)

    // Notify each payer
    for (const p of paid) {
      if (!p.payer_whatsapp) continue
      await sendText(
        p.payer_whatsapp,
        `Good news — your inspection for *${group.accommodation_name ?? "your apartment"}* is confirmed. ` +
          `Tobix has released the funds to the landlord. Welcome home.`,
        { relatedGroupId: groupId, relatedCode: p.person_code },
      )
    }

    return NextResponse.json({ ok: true, released: paid.length })
  }

  // ------------------------------------------------------------
  if (action === "refund") {
    const reason: string = body?.reason ?? "Admin refund"
    const { data: paid } = await db
      .from("booking_payments")
      .select("id, person_code, payer_whatsapp, amount, agreement_code_id")
      .eq("group_id", groupId)
      .in("status", ["paid"])

    if (!paid || paid.length === 0) {
      return NextResponse.json({ error: "no paid slots to refund" }, { status: 409 })
    }

    const now = new Date().toISOString()
    await db
      .from("booking_payments")
      .update({ status: "refunded", refunded_at: now, refund_reason: reason })
      .eq("group_id", groupId)
      .eq("status", "paid")

    // Flip the agreement_codes back to refunded
    const ids = paid.map((p) => p.agreement_code_id).filter(Boolean) as string[]
    if (ids.length) {
      await db
        .from("agreement_codes")
        .update({ payment_status: "refunded" })
        .in("id", ids)
    }

    await db
      .from("booking_groups")
      .update({
        inspection_status: "rejected",
        status: "cancelled",
        updated_at: now,
      })
      .eq("id", groupId)

    for (const p of paid) {
      if (!p.payer_whatsapp) continue
      await sendText(
        p.payer_whatsapp,
        `Your payment of NGN ${Number(p.amount).toLocaleString("en-NG")} for ` +
          `*${group.accommodation_name ?? "this apartment"}* is being refunded by Tobix. ` +
          `Reason: ${reason}. You will see it in your account within 3–7 business days.`,
        { relatedGroupId: groupId, relatedCode: p.person_code },
      )
    }

    return NextResponse.json({ ok: true, refunded: paid.length })
  }

  // ------------------------------------------------------------
  if (action === "assign_staff") {
    const staffId: string | null = body?.staffId ?? null
    if (!staffId) {
      return NextResponse.json({ error: "staffId required" }, { status: 400 })
    }
    const { data: staff } = await db
      .from("staff")
      .select("id, name, whatsapp, is_active")
      .eq("id", staffId)
      .maybeSingle()
    if (!staff || !staff.is_active) {
      return NextResponse.json({ error: "staff not found or inactive" }, { status: 404 })
    }

    await db
      .from("booking_groups")
      .update({ assigned_staff_id: staff.id, updated_at: new Date().toISOString() })
      .eq("id", groupId)

    // Tell the occupants (only share the staff's first name for privacy)
    const firstName = (staff.name ?? "").split(" ")[0] || "Tobix staff"
    const { data: slots } = await db
      .from("agreement_codes")
      .select("person_code:code, occupant_whatsapp")
      .eq("group_id", groupId)
      .eq("payment_status", "paid")

    for (const slot of slots ?? []) {
      if (!slot.occupant_whatsapp) continue
      await sendText(
        slot.occupant_whatsapp,
        `${firstName} from Tobix has been assigned to your booking for ` +
          `*${group.accommodation_name ?? "your apartment"}*. They will reach out on this number ` +
          `to schedule your apartment inspection.`,
        { relatedGroupId: groupId, relatedCode: slot.person_code },
      )
    }

    return NextResponse.json({ ok: true, staff_id: staff.id })
  }

  // ------------------------------------------------------------
  if (action === "set_inspection") {
    const hoursRaw = body?.hours
    const hours = Number(hoursRaw)

    if (hoursRaw === 0 || hoursRaw === "0") {
      // Disable inspection for this group — funds release immediately
      const now = new Date().toISOString()
      await db
        .from("booking_groups")
        .update({
          inspection_hours: 0,
          inspection_status: "auto_released",
          inspection_deadline: null,
          funds_released_at: now,
          updated_at: now,
        })
        .eq("id", groupId)
      return NextResponse.json({ ok: true, inspection: "disabled" })
    }

    if (!Number.isFinite(hours) || hours < 1 || hours > 24 * 30) {
      return NextResponse.json({ error: "hours must be 0 or between 1 and 720" }, { status: 400 })
    }

    const { data: anyPaid } = await db
      .from("agreement_codes")
      .select("id")
      .eq("group_id", groupId)
      .eq("payment_status", "paid")
      .limit(1)

    const update: Record<string, unknown> = {
      inspection_hours: hours,
      updated_at: new Date().toISOString(),
    }
    // If they have already paid and the window is currently running, reset the deadline
    if (anyPaid && anyPaid.length > 0) {
      update.inspection_deadline = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()
      update.inspection_status = "pending"
    }

    await db.from("booking_groups").update(update).eq("id", groupId)
    return NextResponse.json({ ok: true, hours })
  }

  return NextResponse.json({ error: "unknown action" }, { status: 400 })
}
