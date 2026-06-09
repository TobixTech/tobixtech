import { createServiceClient } from "@/lib/supabase/service"

export interface PaystackInitParams {
  personCode: string
  payerEmail?: string
  payerName?: string
  payerWhatsapp?: string
  source?: string
}

export type PaystackInitResult = {
  ok: true
  authorization_url: string
  access_code: string
  reference: string
  amount: number
  share_amount: number
  person_code: string
} | {
  ok: false
  error: string
  status: number
  details?: string
}

/**
 * Initialize a Paystack payment for an accommodation booking slot.
 * This is the core logic shared by both the API route and the WhatsApp bot.
 */
export async function initializePaystackPayment(
  params: PaystackInitParams
): Promise<PaystackInitResult> {
  const { personCode, payerEmail, payerName, payerWhatsapp, source = "web" } = params
  const code = String(personCode ?? "").trim().toUpperCase()

  if (!code) {
    return { ok: false, error: "person_code_required", status: 400 }
  }

  const db = createServiceClient()

  // Look up the agreement_code
  const { data: ac, error: acErr } = await db
    .from("agreement_codes")
    .select(`
      id,
      code,
      share_amount,
      payment_status,
      group_id,
      occupant_name,
      verified_by_name,
      booking_groups!inner (
        id,
        group_code,
        accommodation_id,
        status,
        accommodations!inner (
          name
        )
      )
    `)
    .eq("code", code)
    .maybeSingle()

  if (acErr || !ac) {
    return { ok: false, error: "code_not_found", status: 404, details: acErr?.message }
  }

  if (ac.payment_status === "paid") {
    return { ok: false, error: "already_paid", status: 400 }
  }

  const shareAmount = ac.share_amount ?? 0
  if (shareAmount <= 0) {
    return { ok: false, error: "invalid_amount", status: 400 }
  }

  // Determine email for Paystack (required field)
  const email = payerEmail || `${code.toLowerCase().replace(/[^a-z0-9]/g, "")}@tobixfuoye.com.ng`
  const amountKobo = shareAmount * 100
  // Reference embeds the person code so it's human-readable in Paystack's
  // dashboard and matches the format of historical rows (TBX-<code>-<ts>).
  const reference = `TBX-${code}-${Date.now().toString(36).toUpperCase()}`

  // Create Paystack transaction
  const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: amountKobo,
      reference,
      callback_url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://tobixfuoye.com.ng"}/booking/${(ac.booking_groups as any)?.group_code ?? code}?ref=${reference}`,
      metadata: {
        person_code: code,
        agreement_code_id: ac.id,
        group_id: ac.group_id,
        payer_name: payerName || ac.occupant_name || ac.verified_by_name || "",
        payer_whatsapp: payerWhatsapp || "",
        source,
        accommodation_name: (ac.booking_groups as any)?.accommodations?.name ?? "",
      },
    }),
  })

  const paystackData = await paystackRes.json()

  if (!paystackRes.ok || !paystackData.status) {
    return {
      ok: false,
      error: "paystack_error",
      status: 502,
      details: paystackData.message ?? "Failed to initialize payment",
    }
  }

  // Record the pending payment.
  //
  // IMPORTANT: column names must match the booking_payments schema exactly,
  // otherwise the insert fails and the verify-on-return route can't find the
  // reference (the student then sees "Could not confirm payment" even after a
  // successful charge). The table stores `amount` in NAIRA (not kobo) and
  // requires a non-null `person_code`.
  const { error: bpErr } = await db.from("booking_payments").insert({
    person_code: code,
    paystack_reference: reference,
    paystack_access_code: paystackData.data.access_code ?? null,
    authorization_url: paystackData.data.authorization_url ?? null,
    agreement_code_id: ac.id,
    group_id: ac.group_id,
    amount: shareAmount,
    status: "pending",
    payer_email: email,
    payer_name: payerName || ac.occupant_name || ac.verified_by_name || null,
    payer_whatsapp: payerWhatsapp || null,
    metadata: { source },
  })

  if (bpErr) {
    // Surface the failure instead of silently continuing — a missing pending
    // row is exactly what breaks verify-on-return.
    return {
      ok: false,
      error: "payment_record_failed",
      status: 500,
      details: bpErr.message,
    }
  }

  // Save the email to agreement_codes for future notifications
  if (payerEmail) {
    await db
      .from("agreement_codes")
      .update({ occupant_email: payerEmail })
      .eq("id", ac.id)
  }

  return {
    ok: true,
    authorization_url: paystackData.data.authorization_url,
    access_code: paystackData.data.access_code,
    reference,
    amount: amountKobo,
    share_amount: shareAmount,
    person_code: code,
  }
}
