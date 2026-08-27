import crypto from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { verifyKorapaySignature } from "@/lib/korapay"

export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  const raw = await req.text()
  if (!verifyKorapaySignature(raw, req.headers.get("x-korapay-signature"))) return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  const payload = JSON.parse(raw) as { event?: string; data?: { reference?: string; status?: string; id?: string; metadata?: Record<string, unknown> } }
  const data = payload.data || {}
  const eventId = String(data.id || data.reference || crypto.randomUUID())
  const db = createServiceClient()
  const { error: eventError } = await db.from("payment_webhook_events").insert({ provider: "korapay", event_id: eventId, reference: data.reference || null, payload, processed_at: new Date().toISOString() })
  if (eventError?.code === "23505") return NextResponse.json({ received: true })
  if (eventError) return NextResponse.json({ error: "Webhook persistence failed" }, { status: 500 })
  if (String(data.status).toLowerCase() === "success" && data.reference) {
    const { data: payment } = await db.from("booking_payments").select("id, agreement_code_id, group_id, amount").eq("provider", "korapay").eq("paystack_reference", data.reference).maybeSingle()
    if (payment) {
      await db.from("booking_payments").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", payment.id)
      if (payment.agreement_code_id) await db.from("agreement_codes").update({ payment_status: "paid", paid_at: new Date().toISOString(), total_paid: payment.amount }).eq("id", payment.agreement_code_id)
    }
  }
  return NextResponse.json({ received: true })
}
