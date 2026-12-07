import { createServiceClient } from "@/lib/supabase/service"
import { korapayNairaAmount, verifyKorapayBookingCharge, verifyKorapaySignature } from "@/lib/korapay"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 20
const reply = (status:number, received = false) => Response.json({received},{status,headers:{
  "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
}})
const object = (value:unknown): value is Record<string,unknown> => !!value && typeof value === "object" && !Array.isArray(value)
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const knownKind = /^TBX-KORA-[0-9a-f-]{36}$/

/** Treat Kora's signed notification as a hint; settle only a known booking verified directly with Kora. */
export async function POST(req:Request) {
  if (Number(req.headers.get("content-length")) > 32_768) return reply(413)
  let payload:unknown
  try {
    const raw = await req.text()
    if (raw.length > 32_768) return reply(413)
    payload = JSON.parse(raw)
  } catch { return reply(400) }
  if (!object(payload) || !object(payload.data)) return reply(400)
  const data = payload.data
  if (!verifyKorapaySignature(data,req.headers.get("x-korapay-signature"))) return reply(401)
  if (payload.event !== "charge.success" || data.status !== "success") return reply(200,true)
  // The deprecated name is accepted only as an alias, not an alternative
  // reference that can disagree with the signed merchant reference.
  const reference = typeof data.reference === "string" ? data.reference : data.payment_reference
  if (typeof reference !== "string" ||
      (data.payment_reference !== undefined && data.payment_reference !== reference)) return reply(400)
  if (!knownKind.test(reference)) return reply(200,true)
  const amount = korapayNairaAmount(data.amount)
  if (amount === null || data.currency !== "NGN" ||
      (data.amount_expected !== undefined && korapayNairaAmount(data.amount_expected) !== amount)) return reply(400)

  try {
    const db = createServiceClient()
    const row = await db.from("booking_payments").select("id,agreement_code_id,status,provider,paystack_reference,amount,currency")
      .eq("provider","korapay").eq("paystack_reference",reference).maybeSingle()
    if (row.error) return reply(503)
    const payment = row.data
    if (!payment) return reply(200,true) // Charge does not belong to this booking system.
    if (!uuid.test(payment.id) || !uuid.test(payment.agreement_code_id ?? "") ||
        payment.provider !== "korapay" || payment.paystack_reference !== reference ||
        payment.currency !== "NGN" || korapayNairaAmount(payment.amount) !== amount) return reply(409)
    if (!["pending","paid","released"].includes(payment.status)) return reply(409)
    const verified = await verifyKorapayBookingCharge(reference,amount,"NGN")
    if (verified === "mismatch") return reply(409)
    if (verified !== "confirmed") return reply(503) // Retry without consuming the event.
    const settlement = await db.rpc("unibix_reconcile_korapay_booking",{
      p_payment:payment.id,p_reference:reference,p_amount:amount,p_currency:"NGN",
    })
    if (settlement.error) return reply(503)
    if (settlement.data === "paid" || settlement.data === "already") return reply(200,true)
    if (settlement.data === "mismatch" || settlement.data === "conflict") return reply(409)
    return reply(503)
  } catch {
    return reply(503)
  }
}
