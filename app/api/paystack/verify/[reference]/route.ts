import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendText } from "@/lib/whatsapp"
import { postPaymentSticker } from "@/lib/chat-phase"

/**
 * Paystack verify-on-return.
 *
 * This endpoint is called by the browser when the student lands back on
 * /booking/<code> after a Paystack checkout — Paystack appends
 * ?reference=TBX-XYZ to the callback URL, and the booking-status client
 * calls this route to confirm the payment and flip the DB state.
 *
 * We do this IN ADDITION to the background webhook because:
 *   • Webhooks can be delayed (or fail signature verification during
 *     test-mode setup), and we want instant feedback to the paying
 *     student when they get redirected back.
 *   • It's idempotent — if the webhook already ran, we return the same
 *     "paid" state and do no extra writes.
 *
 * The DB-mutation logic mirrors /api/paystack/webhook/route.ts exactly
 * so whichever side wins the race (webhook or verify), the end state is
 * the same. This endpoint is safe to be public (it only exposes the
 * status of a Paystack ref the caller already knows + triggers the same
 * idempotent update).
 */

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

async function getSettingInt(key: string, fallback: number): Promise<number> {
  try {
    const db = createServiceClient()
    const { data } = await db.from("site_settings").select("value").eq("key", key).maybeSingle()
    const n = Number(data?.value)
    return Number.isFinite(n) && n > 0 ? n : fallback
  } catch {
    return fallback
  }
}

async function getSettingBool(key: string, fallback: boolean): Promise<boolean> {
  try {
    const db = createServiceClient()
    const { data } = await db.from("site_settings").select("value").eq("key", key).maybeSingle()
    if (!data) return fallback
    return data.value === "true"
  } catch {
    return fallback
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ reference: string }> },
) {
  const { reference } = await params
  const ref = (reference ?? "").trim()
  if (!ref) {
    return NextResponse.json({ error: "reference required" }, { status: 400 })
  }

  const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY
  if (!PAYSTACK_SECRET) {
    return NextResponse.json({ error: "Paystack not configured" }, { status: 500 })
  }

  // Service-role client — same RLS reasoning as the webhook: agreement_codes
  // updates are gated on auth.role()='authenticated', and a verify call from
  // an anonymous browser tab can't satisfy that without bypassing RLS.
  const db = createServiceClient()

  // Fast-path — if our own booking_payments row is already marked paid or
  // released we skip the Paystack call entirely and return that state.
  // Also check the agreement_codes table in case the webhook updated it
  // but the booking_payments wasn't updated properly.
  const { data: bpExisting } = await db
    .from("booking_payments")
    .select("id, status, person_code, agreement_code_id, group_id, amount, payer_whatsapp")
    .eq("paystack_reference", ref)
    .maybeSingle()

  if (!bpExisting) {
    return NextResponse.json(
      { error: "Unknown reference", status: "unknown" },
      { status: 404 },
    )
  }

  // Check if agreement_code is already paid (webhook may have processed it)
  if (bpExisting.agreement_code_id) {
    const { data: acCheck } = await db
      .from("agreement_codes")
      .select("payment_status")
      .eq("id", bpExisting.agreement_code_id)
      .maybeSingle()
    
    if (acCheck?.payment_status === "paid") {
      // Agreement code is paid, ensure booking_payments is also updated
      if (bpExisting.status !== "paid" && bpExisting.status !== "released") {
        await db
          .from("booking_payments")
          .update({ status: "paid", paid_at: new Date().toISOString() })
          .eq("id", bpExisting.id)
      }
      return NextResponse.json({
        ok: true,
        status: "paid",
        person_code: bpExisting.person_code,
        amount: bpExisting.amount,
        source: "cache",
      })
    }
  }

  if (bpExisting.status === "paid" || bpExisting.status === "released") {
    return NextResponse.json({
      ok: true,
      status: bpExisting.status,
      person_code: bpExisting.person_code,
      amount: bpExisting.amount,
      source: "cache",
    })
  }

  // Call Paystack verify
  const psRes = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(ref)}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
      cache: "no-store",
    },
  )
  const psJson = await psRes.json().catch(() => ({}))
  if (!psRes.ok || !psJson?.status) {
    return NextResponse.json(
      { error: "Paystack verify failed", details: psJson?.message ?? null, status: "pending" },
      { status: 502 },
    )
  }

  const data = psJson.data ?? {}
  const paystackStatus: string = data?.status ?? "pending"
  const paidAmountKobo: number = Number(data?.amount ?? 0)
  const channel: string = data?.channel ?? ""

  // Anything other than "success" — record and bail without mutating the code
  if (paystackStatus !== "success") {
    // Only mark failed for terminal statuses so the user can retry "pending"s
    const terminal = paystackStatus === "failed" || paystackStatus === "abandoned"
    if (terminal) {
      await db
        .from("booking_payments")
        .update({
          status: "failed",
          metadata: { ...(data ?? {}), reason: paystackStatus },
        })
        .eq("id", bpExisting.id)
    }
    return NextResponse.json({
      ok: true,
      status: terminal ? "failed" : "pending",
      paystack_status: paystackStatus,
      person_code: bpExisting.person_code,
    })
  }

  // Underpayment guard (matches webhook)
  const expectedKobo = Number(bpExisting.amount) * 100
  if (paidAmountKobo < expectedKobo) {
    await db
      .from("booking_payments")
      .update({ status: "failed", metadata: { ...(data ?? {}), reason: "underpaid" } })
      .eq("id", bpExisting.id)
    return NextResponse.json({
      ok: true,
      status: "failed",
      paystack_status: "underpaid",
      person_code: bpExisting.person_code,
    })
  }

  // ---------------------------------------------------------------
  // Success path — mirror the webhook's DB updates exactly.
  // ---------------------------------------------------------------
  const bp = bpExisting

  await db
    .from("booking_payments")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      channel,
      metadata: data,
    })
    .eq("id", bp.id)

  if (bp.agreement_code_id) {
    await db
      .from("agreement_codes")
      .update({ payment_status: "paid", paid_at: new Date().toISOString() })
      .eq("id", bp.agreement_code_id)
  }

  // Drop a "payment received" sticker into the student↔lister chat so the
  // agent instantly sees the student has paid (escrow). Best-effort.
  if (bp.person_code) {
    try {
      await postPaymentSticker({ personCode: bp.person_code, amount: Number(bp.amount) })
    } catch (err) {
      console.error("[verify] postPaymentSticker failed:", err)
    }
  }

  // Group-level rollup — when every slot is paid, flip the group to "paid",
  // start the inspection window, and decrement rooms_available on the listing.
  let groupFullyPaid = false
  let accommodationIdToDecrement: string | null = null

  if (bp.group_id) {
    const { data: group } = await db
      .from("booking_groups")
      .select("id, max_occupants, inspection_hours, accommodation_id, status")
      .eq("id", bp.group_id)
      .maybeSingle()

    const { count: paidCount } = await db
      .from("agreement_codes")
      .select("id", { count: "exact", head: true })
      .eq("group_id", bp.group_id)
      .eq("payment_status", "paid")

    if (group && paidCount !== null && paidCount >= group.max_occupants) {
      // Only decrement + flip if we didn't already
      if (group.status !== "paid") {
        groupFullyPaid = true
        accommodationIdToDecrement = group.accommodation_id ?? null

        const inspectionEnabled = await getSettingBool("inspection_enabled", true)
        const defaultHours = await getSettingInt("inspection_hours_default", 72)
        const hours = group.inspection_hours ?? defaultHours

        const updates: Record<string, unknown> = {
          status: "paid",
          updated_at: new Date().toISOString(),
        }
        if (inspectionEnabled) {
          const deadline = new Date(Date.now() + hours * 60 * 60 * 1000)
          updates.inspection_status = "pending"
          updates.inspection_deadline = deadline.toISOString()
        } else {
          updates.inspection_status = "auto_released"
          updates.funds_released_at = new Date().toISOString()
        }
        await db.from("booking_groups").update(updates).eq("id", bp.group_id)
      }
    }
  }

  if (groupFullyPaid && accommodationIdToDecrement) {
    const { data: listing } = await db
      .from("accommodations")
      .select("rooms_available")
      .eq("id", accommodationIdToDecrement)
      .maybeSingle()
    if (listing) {
      const newRooms = Math.max(0, (listing.rooms_available ?? 1) - 1)
      await db
        .from("accommodations")
        .update({
          rooms_available: newRooms,
          ...(newRooms === 0 ? { is_available: false } : {}),
        })
        .eq("id", accommodationIdToDecrement)
    }
  }

  // Courtesy WhatsApp confirmation (webhook also does this; sendText is
  // rate-limited at the WhatsApp layer so dup sends are OK)
  if (bp.payer_whatsapp) {
    try {
      await sendText(
        bp.payer_whatsapp,
        `Payment received. Your code *${bp.person_code}* is now fully paid (NGN ${Number(
          bp.amount,
        ).toLocaleString("en-NG")}) and held by Tobix escrow. A staff member will reach out shortly to schedule your apartment inspection.`,
        { relatedGroupId: bp.group_id, relatedCode: bp.person_code },
      )
    } catch {
      /* non-fatal */
    }
  }

  return NextResponse.json({
    ok: true,
    status: "paid",
    paystack_status: "success",
    person_code: bp.person_code,
    amount: bp.amount,
    source: "verify",
  })
}
