import crypto from "node:crypto"

const BASE_URL = "https://api.korapay.com/merchant/api/v1"

type KorapayChargeInput = {
  reference: string
  amount: number
  email: string
  name?: string
  notificationUrl?: string
  redirectUrl?: string
  metadata?: Record<string, unknown>
}

type KorapayChargeData = {
  reference: string
  checkout_url: string
  authorization_url?: string
  access_code?: string
  amount?: number
  currency: string
}

export function korapayConfigured() {
  return Boolean(process.env.KORAPAY_SECRET_KEY)
}

export async function initializeKorapayCharge(
  input: KorapayChargeInput,
): Promise<KorapayChargeData> {
  const secret = process.env.KORAPAY_SECRET_KEY

  if (!secret) {
    throw new Error("Korapay is not configured")
  }

  const reference = String(input.reference ?? "").trim()
  const email = String(input.email ?? "").trim().toLowerCase()
  const amount = Number(input.amount)

  if (!reference) {
    throw new Error("Korapay reference is required")
  }

  if (reference.length < 8) {
    throw new Error("Korapay reference must be at least 8 characters")
  }

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Korapay amount must be a positive integer")
  }

  if (!email) {
    throw new Error("Korapay customer email is required")
  }

  // Basic email validation.
  // This prevents malformed fallback/customer emails from reaching Korapay.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Korapay customer email is invalid")
  }

  // Sanitize metadata according to Korapay's current requirements.
  const metadata: Record<string, string | number | boolean> = {}

  if (input.metadata) {
    const entries = Object.entries(input.metadata).slice(0, 5)

    for (const [key, value] of entries) {
      const cleanKey = key.replace(/[^A-Za-z0-9-]/g, "").slice(0, 20)

      if (!cleanKey) continue

      if (
        typeof value !== "string" &&
        typeof value !== "number" &&
        typeof value !== "boolean"
      ) {
        continue
      }

      metadata[cleanKey] = value
    }
  }

  const body: Record<string, unknown> = {
    reference,
    amount,
    currency: "NGN",
    customer: {
      email,
    },
  }

  // Korapay allows customer.name to be optional.
  if (input.name?.trim()) {
    body.customer = {
      email,
      name: input.name.trim().slice(0, 100),
    }
  }

  if (input.notificationUrl?.trim()) {
    body.notification_url = input.notificationUrl.trim()
  }

  if (input.redirectUrl?.trim()) {
    body.redirect_url = input.redirectUrl.trim()
  }

  if (Object.keys(metadata).length > 0) {
    body.metadata = metadata
  }

  let response: Response

  try {
    response = await fetch(`${BASE_URL}/charges/initialize`, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    })
  } catch {
    throw new Error("KoraPay initialization unavailable")
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok || payload?.status !== true || !payload.data) {
    throw new Error("KoraPay initialization failed")
  }
  const data = payload.data
  const checkoutUrl = data.checkout_url || data.authorization_url || data.authorization?.redirect_url
  if (!checkoutUrl || typeof checkoutUrl !== "string") {
    throw new Error("Korapay did not return a checkout URL")
  }

  return {
    reference: String(data.reference || reference),
    checkout_url: checkoutUrl,
    authorization_url:
      typeof data.authorization_url === "string"
        ? data.authorization_url
        : undefined,
    access_code:
      typeof data.access_code === "string"
        ? data.access_code
        : undefined,
    amount:
      typeof data.amount === "number"
        ? data.amount
        : undefined,
    currency:
      typeof data.currency === "string"
        ? data.currency
        : "NGN",
  }
}

/**
 * Verify Korapay webhook signature.
 *
 * Keep KORAPAY_WEBHOOK_SECRET if you have one configured.
 * Otherwise falls back to KORAPAY_SECRET_KEY for backwards compatibility.
 */
export function verifyKorapaySignature(
  rawBody: string,
  signature: string | null,
) {
  const secret =
    process.env.KORAPAY_WEBHOOK_SECRET ||
    process.env.KORAPAY_SECRET_KEY

  if (!secret || !signature) return false

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex")

  const received = signature.trim().toLowerCase()

  if (received.length !== expected.length) {
    return false
  }

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "utf8"),
      Buffer.from(received, "utf8"),
    )
  } catch {
    return false
  }
}

/** The provider explicitly reports that this charge does not exist. Other errors are uncertain. */
export class KorapayChargeMissing extends Error {
  constructor(){super("Korapay charge not found");this.name="KorapayChargeMissing"}
}

/** Read-only authoritative provider result. Never returns payment instrument or customer fields. */
export async function queryKorapayCharge(reference: string) {
  const secret = process.env.KORAPAY_SECRET_KEY
  if (!secret) throw new Error("Korapay is not configured")

  const response = await fetch(`${BASE_URL}/charges/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}`, Accept: "application/json" },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    if ((response.status === 400 || response.status === 404) &&
        result?.status === false && typeof result.message === "string" &&
        /^charge not found[.!]?$/i.test(result.message.trim())) throw new KorapayChargeMissing()
    throw new Error("Korapay charge lookup failed")
  }
  if (result?.status !== true || !result.data || typeof result.data !== "object") {
    throw new Error("Korapay charge lookup returned an invalid response")
  }

  return {
    reference: result.data.reference,
    status: result.data.status,
    amount: result.data.amount,
    amountPaid: result.data.amount_paid,
    fee: result.data.fee,
    currency: result.data.currency,
  }
}
