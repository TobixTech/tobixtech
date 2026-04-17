import { type NextRequest, NextResponse } from "next/server"
import { parseInbound, verifyMetaSignature } from "@/lib/whatsapp"
import { routeInbound } from "@/lib/whatsapp-bot"

/**
 * WhatsApp Business Cloud API webhook.
 *
 * GET  — Meta verification handshake. Returns the `hub.challenge` as plain
 *        text when `hub.verify_token` matches env WHATSAPP_VERIFY_TOKEN.
 *
 * POST — Inbound messages and status callbacks. HMAC-SHA256 signed via
 *        the `x-hub-signature-256` header; we verify in production and
 *        bypass in sandbox mode so devs can test with curl/Postman.
 */

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const mode = url.searchParams.get("hub.mode")
  const token = url.searchParams.get("hub.verify_token")
  const challenge = url.searchParams.get("hub.challenge")

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN ?? ""

  if (mode === "subscribe" && token && verifyToken && token === verifyToken) {
    return new NextResponse(challenge ?? "", { status: 200 })
  }
  return new NextResponse("forbidden", { status: 403 })
}

export async function POST(req: NextRequest) {
  // Read the raw body FIRST so we can verify the signature (any JSON re-serialisation
  // would invalidate the HMAC).
  const rawBody = await req.text()
  const signature = req.headers.get("x-hub-signature-256")

  const sigOk = await verifyMetaSignature(rawBody, signature)
  if (!sigOk) {
    return NextResponse.json({ error: "bad signature" }, { status: 401 })
  }

  let payload: Record<string, unknown> = {}
  try {
    payload = JSON.parse(rawBody)
  } catch {
    // Meta sometimes sends empty pings — acknowledge and move on
    return NextResponse.json({ ok: true })
  }

  const msg = parseInbound(payload)
  if (!msg) {
    // Status update, delivery receipt, or non-message event — ack and stop
    return NextResponse.json({ ok: true })
  }

  // Acknowledge Meta immediately, then process. If processing is slow Meta
  // will retry, so we intentionally await here (serverless-safe) but keep
  // the bot work short-lived.
  try {
    await routeInbound({ from: msg.from, text: msg.text, waMessageId: msg.waMessageId })
  } catch (err) {
    console.error("[whatsapp/webhook] routeInbound failed:", err)
  }

  return NextResponse.json({ ok: true })
}
