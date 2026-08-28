import crypto from "node:crypto"

const BASE_URL = "https://api.korapay.com/merchant/api/v1"

export function korapayConfigured() {
  return Boolean(process.env.KORAPAY_SECRET_KEY)
}

export async function initializeKorapayCharge(input: { reference: string; amount: number; email: string; name?: string; notificationUrl: string; metadata: Record<string, unknown> }) {
  const secret = process.env.KORAPAY_SECRET_KEY
  if (!secret) throw new Error("Korapay is not configured")
  const response = await fetch(`${BASE_URL}/charges/initialize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ reference: input.reference, amount: input.amount, currency: "NGN", customer: { email: input.email, name: input.name || "Tobix customer" }, notification_url: input.notificationUrl, metadata: input.metadata }),
    cache: "no-store",
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || !payload.status) throw new Error(payload.message || `Korapay initialization failed (${response.status})`)
  return payload.data
}

export function verifyKorapaySignature(rawBody: string, signature: string | null) {
  const secret = process.env.KORAPAY_WEBHOOK_SECRET || process.env.KORAPAY_SECRET_KEY
  if (!secret || !signature) return false
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex")
  const received = signature.trim().toLowerCase()
  if (received.length !== expected.length) return false
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(received))
}
