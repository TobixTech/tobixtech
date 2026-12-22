import { NextRequest, NextResponse } from "next/server"
import { initializePaystackPayment } from "@/lib/paystack-init"

export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const personCode = String(body.personCode || "").trim().toUpperCase()
  const requestedEmail = String(body.payerEmail || "").trim().toLowerCase()
  if (!personCode) return NextResponse.json({ error: "A person code is required" }, { status: 400 })
  const result = await initializePaystackPayment({
    fromApp: new URL(req.url).origin === "https://app.unibix.com.ng",
    personCode,
    payerEmail: requestedEmail || undefined,
    payerName: body.payerName,
    payerWhatsapp: body.payerWhatsapp,
    source: body.source,
  })
  if (!result.ok) return NextResponse.json({ error: result.error, details: result.details }, { status: result.status })
  return NextResponse.json({ ...result, provider: result.reference.startsWith("TBX-KORA-") ? "korapay" : "bank_transfer" })
}
