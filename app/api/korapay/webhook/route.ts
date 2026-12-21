import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { queryKorapayCharge, verifyKorapaySignature } from "@/lib/korapay"

export const runtime = "nodejs"
const referencePattern = /^TBX-KORA-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

function amountInWholeNaira(value: unknown) {
  if ((typeof value !== "number" && typeof value !== "string") ||
      !/^[0-9]+(?:\.0+)?$/.test(String(value))) return null
  const number = Number(value)
  return Number.isSafeInteger(number) && number > 0 && number <= 2_147_483_647
    ? number
    : null
}

export async function POST(req: NextRequest) {
  const payload = await req.json().catch(() => null)
  const data = payload?.data
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json({ error: "Invalid Kora webhook data" }, { status: 400 })
  }

  // Kora signs the compact JSON serialization of payload.data, not the envelope.
  if (!verifyKorapaySignature(JSON.stringify(data), req.headers.get("x-korapay-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  }

  // Do not accept the envelope or a browser callback alone as proof of settlement.
  if (payload.event !== "charge.success" || data.status !== "success") {
    return NextResponse.json({ received: true })
  }

  const reference = data.payment_reference ?? data.reference
  if (typeof reference === "string" && reference.startsWith("UBP-KORA-")) {
    if(process.env.UNIBIX_FREE_PREVIEW==="1"||process.env.UNIBIX_CENTRE_ENABLED!=="1"){
      return NextResponse.json({received:false},{status:503})
    }
    const { validRef, verify } = await import("@/lib/revenue/payments")
    if (!validRef(reference) || data.currency !== "NGN" || !amountInWholeNaira(data.amount) ||
        (data.reference !== reference && /^(UBP-KORA-|TBX-KORA-)/.test(data.reference))) {
      return NextResponse.json({received:false},{status:409})
    }
    try {
      const confirmed = await verify(reference, undefined, amountInWholeNaira(data.amount)!)
      return NextResponse.json({received:confirmed},{status:confirmed?200:503})
    } catch {
      return NextResponse.json({received:false},{status:503})
    }
  }
  if (typeof reference !== "string" || !referencePattern.test(reference)) {
    // Other Kora integrations on the same merchant account are not bookings here.
    return NextResponse.json({ received: true })
  }
  const callbackAmount = amountInWholeNaira(data.amount)
  // A provider transaction ID can differ, but two distinct merchant references
  // or conflicting signed totals require review before any settlement lookup.
  const conflict = typeof data.reference === "string" && referencePattern.test(data.reference) && data.reference !== reference
  if (conflict || callbackAmount === null || data.currency !== "NGN" ||
      (data.amount_expected !== undefined && amountInWholeNaira(data.amount_expected) !== callbackAmount)) {
    return NextResponse.json({ error: "Invalid Kora callback amount or currency" }, { status: 409 })
  }

  const db = createServiceClient()
  const { data: payment, error: lookupError } = await db
    .from("booking_payments")
    .select("id, amount, currency")
    .eq("provider", "korapay")
    .eq("paystack_reference", reference)
    .maybeSingle()

  if (lookupError) return NextResponse.json({ error: "Payment lookup unavailable" }, { status: 503 })
  if (!payment) {
    // A web checkout can finish creating its DB record after Kora accepts initialization.
    // No deduplication row is written, so a delivery retry can find the payment.
    return NextResponse.json({ error: "Payment record not available yet" }, { status: 503 })
  }
  if (callbackAmount !== amountInWholeNaira(payment.amount) || payment.currency !== data.currency) {
    return NextResponse.json({ error: "Booking amount or currency mismatch" }, { status: 409 })
  }

  let charge
  try {
    charge = await queryKorapayCharge(reference)
  } catch {
    return NextResponse.json({ error: "Kora verification unavailable" }, { status: 503 })
  }
  if (charge.status !== "success") {
    return NextResponse.json({ error: "Kora charge is not settled" }, { status: 503 })
  }
  if (charge.reference !== reference || charge.currency !== payment.currency ||
      amountInWholeNaira(charge.amount) !== callbackAmount ||
      amountInWholeNaira(charge.amountPaid) !== callbackAmount) {
    return NextResponse.json({ error: "Verified Kora charge does not match the booking" }, { status: 409 })
  }

  // The function locks the agreement/payment, settles both, and records the event
  // atomically. A failed settlement never poisons retries with an event row.
  const { data: result, error: reconcileError } = await db.rpc("unibix_reconcile_korapay_booking", {
    p_payment: payment.id,
    p_reference: reference,
    p_amount: callbackAmount,
    p_currency: payment.currency,
  })
  if (reconcileError || result === "unknown") {
    return NextResponse.json({ error: "Payment reconciliation unavailable" }, { status: 503 })
  }
  if (result !== "paid" && result !== "already") {
    return NextResponse.json({ error: "Payment requires reconciliation review" }, { status: 409 })
  }
  return NextResponse.json({ received: true })
}
