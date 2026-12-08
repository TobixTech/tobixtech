import crypto from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { verifyKorapaySignature } from "@/lib/korapay"

export const runtime = "nodejs"

type KorapayWebhook = {
  event?: string
  data?: {
    id?: string
    reference?: string
    payment_reference?: string
    status?: string
    transaction_status?: string
    amount?: number | string
    amount_expected?: number | string
    currency?: string
    metadata?: Record<string, unknown>
  }
}

export async function POST(req: NextRequest) {
  const raw = await req.text()

  let payload: KorapayWebhook

  try {
    payload = JSON.parse(raw)
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON" },
      { status: 400 },
    )
  }

  const data = payload?.data

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json(
      { error: "Missing webhook data" },
      { status: 400 },
    )
  }

  const signature = req.headers.get("x-korapay-signature")

  // Kora signs the compact JSON serialization of payload.data, not the envelope.
  if (!verifyKorapaySignature(JSON.stringify(data), signature)) {
    console.error("[korapay-webhook] Invalid signature")
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 401 },
    )
  }

  const db = createServiceClient()

  /*
   * Use the merchant reference where possible.
   *
   * Your generated references look like:
   * TBX-KORA-xxxxxxxx
   */
  const merchantReference =
    String(data.payment_reference || data.reference || "").trim()

  const eventId = String(
    data.id ||
      merchantReference ||
      crypto.randomUUID(),
  )

  // Store webhook event for idempotency / audit
  const { error: eventError } = await db
    .from("payment_webhook_events")
    .insert({
      provider: "korapay",
      event_id: eventId,
      reference: merchantReference || null,
      payload,
      processed_at: new Date().toISOString(),
    })

  // Already processed
  if (eventError?.code === "23505") {
    return NextResponse.json({ received: true })
  }

  if (eventError) {
    console.error(
      "[korapay-webhook] Event persistence failed:",
      eventError,
    )

    return NextResponse.json(
      { error: "Webhook persistence failed" },
      { status: 500 },
    )
  }

  /*
   * Only process successful charge events.
   */
  const event = String(payload.event || "").toLowerCase()
  const status = String(data.status || "").toLowerCase()
  const transactionStatus = String(
    data.transaction_status || "",
  ).toLowerCase()

  const isSuccessful =
    event === "charge.success" &&
    status === "success" &&
    (!transactionStatus ||
      transactionStatus === "success")

  if (!isSuccessful) {
    console.log("[korapay-webhook] Non-success event:", {
      event,
      status,
      transactionStatus,
      reference: merchantReference,
    })

    return NextResponse.json({ received: true })
  }

  if (!merchantReference) {
    console.error(
      "[korapay-webhook] Successful payment has no reference",
    )

    return NextResponse.json({ received: true })
  }

  /*
   * Find the Tobix payment.
   *
   * We normally create:
   * TBX-KORA-xxxxxxxx
   */
  const { data: payment, error: paymentError } = await db
    .from("booking_payments")
    .select(
      "id, agreement_code_id, group_id, amount, currency, status, paystack_reference",
    )
    .eq("provider", "korapay")
    .eq("paystack_reference", merchantReference)
    .maybeSingle()

  if (paymentError) {
    console.error(
      "[korapay-webhook] Payment lookup failed:",
      paymentError,
    )

    return NextResponse.json(
      { error: "Payment lookup failed" },
      { status: 500 },
    )
  }

  if (!payment) {
    console.error(
      "[korapay-webhook] Payment not found:",
      merchantReference,
    )

    // Return 200 so Korapay doesn't endlessly retry a valid webhook
    return NextResponse.json({ received: true })
  }

  /*
   * Safety check:
   * Make sure Korapay confirms the expected amount.
   */
  const webhookAmount = Number(
    data.amount_expected ?? data.amount ?? 0,
  )

  const expectedAmount = Number(payment.amount)

  if (
    Number.isFinite(webhookAmount) &&
    webhookAmount > 0 &&
    webhookAmount !== expectedAmount
  ) {
    console.error(
      "[korapay-webhook] Amount mismatch:",
      {
        reference: merchantReference,
        expected: expectedAmount,
        received: webhookAmount,
      },
    )

    return NextResponse.json(
      { error: "Amount mismatch" },
      { status: 400 },
    )
  }

  /*
   * Already paid.
   */
  if (payment.status === "paid") {
    return NextResponse.json({ received: true })
  }

  const paidAt = new Date().toISOString()

  /*
   * Mark booking payment as paid.
   */
  const { error: paymentUpdateError } = await db
    .from("booking_payments")
    .update({
      status: "paid",
      paid_at: paidAt,
    })
    .eq("id", payment.id)

  if (paymentUpdateError) {
    console.error(
      "[korapay-webhook] Failed to update booking payment:",
      paymentUpdateError,
    )

    return NextResponse.json(
      { error: "Payment update failed" },
      { status: 500 },
    )
  }

  /*
   * Mark agreement code as paid.
   */
  if (payment.agreement_code_id) {
    const { error: agreementUpdateError } = await db
      .from("agreement_codes")
      .update({
        payment_status: "paid",
        paid_at: paidAt,
        total_paid: expectedAmount,
      })
      .eq("id", payment.agreement_code_id)

    if (agreementUpdateError) {
      console.error(
        "[korapay-webhook] Failed to update agreement code:",
        agreementUpdateError,
      )

      return NextResponse.json(
        { error: "Agreement update failed" },
        { status: 500 },
      )
    }
  }

  console.log(
    "[korapay-webhook] Payment marked as PAID:",
    merchantReference,
  )

  return NextResponse.json({ received: true })
}
