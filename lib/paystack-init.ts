import { createClient as createServerSupabase } from "@/lib/supabase/server"

interface PaystackInitInput {
  personCode: string
  payerEmail?: string
  payerName?: string
  payerWhatsapp?: string
  source?: string
}

interface PaystackInitResult {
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
 * Initialize a Paystack payment for a booking slot.
 * This is the core logic — can be called from API routes OR directly from the WhatsApp bot.
 */
export async function initializePaystackPayment(input: PaystackInitInput): Promise<PaystackInitResult> {
  const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY
  if (!PAYSTACK_SECRET) {
    return { ok: false, error: "Paystack not configured", status: 500 }
  }

  const personCode = (input.personCode ?? "").toString().toUpperCase().trim()
  if (!personCode) {
    return { ok: false, error: "personCode is required", status: 400 }
  }

  const db = await createServerSupabase()

  // Find the slot
  const { data: ac, error: acErr } = await db
    .from("agreement_codes")
    .select(
      "id, code, group_id, slot_number, share_amount, payment_status, accommodation_name, negotiated_price, occupant_name",
    )
    .eq("code", personCode)
    .maybeSingle()

  if (acErr || !ac) {
    return { ok: false, error: "Code not found", status: 404 }
  }
  if (ac.payment_status === "paid") {
    return { ok: false, error: "Slot already paid", status: 409 }
  }

  const amountNgn = Number(ac.share_amount ?? ac.negotiated_price ?? 0)
  if (amountNgn <= 0) {
    return { ok: false, error: "Missing share amount on this code", status: 422 }
  }

  // Build a deterministic-ish unique reference
  const reference = `TBX-${personCode}-${Date.now().toString(36).toUpperCase()}`
  const emailForPaystack = (input.payerEmail && input.payerEmail.includes("@"))
    ? input.payerEmail
    : `${personCode.toLowerCase()}@booking.tobixfuoye.com.ng`

  const callbackUrl =
    `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://tobixfuoye.com.ng"}/booking/${personCode}?ref=${encodeURIComponent(reference)}`

  // Call Paystack
  const psRes = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: emailForPaystack,
      amount: amountNgn * 100, // kobo
      currency: "NGN",
      reference,
      callback_url: callbackUrl,
      metadata: {
        person_code: personCode,
        group_id: ac.group_id,
        slot_number: ac.slot_number,
        source: input.source ?? "direct",
        payer_whatsapp: input.payerWhatsapp ?? null,
        payer_name: input.payerName ?? ac.occupant_name ?? null,
        custom_fields: [
          { display_name: "Apartment", variable_name: "apartment", value: ac.accommodation_name ?? "" },
          { display_name: "Code", variable_name: "code", value: personCode },
          { display_name: "Type", variable_name: "type", value: "Tobix escrow" },
        ],
      },
    }),
  })

  const psJson = await psRes.json().catch(() => ({}))
  if (!psRes.ok || !psJson?.status || !psJson?.data?.authorization_url) {
    return {
      ok: false,
      error: "Paystack init failed",
      status: 502,
      details: psJson?.message ?? undefined,
    }
  }

  const { authorization_url, access_code } = psJson.data as {
    authorization_url: string
    access_code: string
  }

  // Record the attempt
  await db.from("booking_payments").insert({
    agreement_code_id: ac.id,
    group_id: ac.group_id ?? null,
    person_code: personCode,
    amount: amountNgn,
    currency: "NGN",
    paystack_reference: reference,
    paystack_access_code: access_code,
    authorization_url,
    status: "pending",
    payer_email: emailForPaystack,
    payer_name: input.payerName ?? ac.occupant_name ?? null,
    payer_whatsapp: input.payerWhatsapp ?? null,
    metadata: { source: input.source ?? "direct" },
  })

  return {
    ok: true,
    authorization_url,
    access_code,
    reference,
    amount: amountNgn,
    share_amount: amountNgn,
    person_code: personCode,
  }
}
