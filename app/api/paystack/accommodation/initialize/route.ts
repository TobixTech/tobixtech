import { type NextRequest, NextResponse } from "next/server"
import { initializePaystackPayment } from "@/lib/paystack-init"

/**
 * Start a Paystack checkout for one booking slot.
 *
 * Input: { personCode: "TBX-EWFDB", payerEmail?, payerName?, payerWhatsapp?, source? }
 * Output: { authorization_url, reference, amount, share_amount, person_code }
 *
 * This is used by:
 *   • The public /booking/[code] page ("Pay now" button)
 *   • Admin manual re-issue
 *
 * The WhatsApp bot calls initializePaystackPayment() directly to avoid
 * serverless self-referential fetch issues.
 */
export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  
  const result = await initializePaystackPayment({
    fromApp: new URL(req.url).origin === "https://app.unibix.com.ng",
    personCode: body?.personCode ?? "",
    payerEmail: body?.payerEmail,
    payerName: body?.payerName,
    payerWhatsapp: body?.payerWhatsapp,
    source: body?.source ?? "web",
  })

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, details: result.details },
      { status: result.status },
    )
  }

  return NextResponse.json({
    authorization_url: result.authorization_url,
    access_code: result.access_code,
    reference: result.reference,
    amount: result.amount,
    share_amount: result.share_amount,
    person_code: result.person_code,
  })
}
