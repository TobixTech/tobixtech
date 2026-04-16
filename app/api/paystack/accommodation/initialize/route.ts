import { type NextRequest, NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

/**
 * Start a Paystack checkout for one booking slot.
 *
 * Input: { personCode: "TBX4K9-1", payerEmail?, payerName?, payerWhatsapp?, source? }
 * Output: { authorization_url, reference, amount, share_amount, group_code }
 *
 * This is used by:
 *   • The WhatsApp bot (auto-called from /lib/whatsapp-bot.ts)
 *   • The public /booking/[code] page ("Pay now" button, to be wired)
 *   • Admin manual re-issue
 *
 * Money in kobo. Funds land in the Tobix Paystack account and remain
 * there until the admin releases them (escrow).
 */
export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY
  if (!PAYSTACK_SECRET) {
    return NextResponse.json({ error: "Paystack not configured" }, { status: 500 })
  }

  const body = await req.json().catch(() => ({}))
  const personCode: string | undefined = (body?.personCode ?? "").toString().toUpperCase().trim()
  const payerEmail: string | undefined = body?.payerEmail
  const payerName: string | undefined = body?.payerName
  const payerWhatsapp: string | undefined = body?.payerWhatsapp
  const source: string = body?.source ?? "web"

  if (!personCode) {
    return NextResponse.json({ error: "personCode is required" }, { status: 400 })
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
    return NextResponse.json({ error: "Code not found" }, { status: 404 })
  }
  if (ac.payment_status === "paid") {
    return NextResponse.json({ error: "Slot already paid" }, { status: 409 })
  }

  const amountNgn = Number(ac.share_amount ?? ac.negotiated_price ?? 0)
  if (amountNgn <= 0) {
    return NextResponse.json({ error: "Missing share amount on this code" }, { status: 422 })
  }

  // Build a deterministic-ish unique reference
  const reference = `TBX-${personCode}-${Date.now().toString(36).toUpperCase()}`
  const emailForPaystack = (payerEmail && payerEmail.includes("@"))
    ? payerEmail
    : `${personCode.toLowerCase()}@booking.tobixtech.name.ng`

  const callbackUrl =
    `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://tobixtech.name.ng"}/booking/${personCode}?ref=${encodeURIComponent(reference)}`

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
        source,
        payer_whatsapp: payerWhatsapp ?? null,
        payer_name: payerName ?? ac.occupant_name ?? null,
        custom_fields: [
          { display_name: "Apartment",  variable_name: "apartment",  value: ac.accommodation_name ?? "" },
          { display_name: "Code",       variable_name: "code",       value: personCode },
          { display_name: "Type",       variable_name: "type",       value: "Tobix escrow" },
        ],
      },
    }),
  })

  const psJson = await psRes.json().catch(() => ({}))
  if (!psRes.ok || !psJson?.status || !psJson?.data?.authorization_url) {
    return NextResponse.json(
      { error: "Paystack init failed", details: psJson?.message ?? null },
      { status: 502 },
    )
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
    payer_name: payerName ?? ac.occupant_name ?? null,
    payer_whatsapp: payerWhatsapp ?? null,
    metadata: { source },
  })

  return NextResponse.json({
    authorization_url,
    access_code,
    reference,
    amount: amountNgn,
    share_amount: amountNgn,
    person_code: personCode,
  })
}
