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

  console.log("[korapay] Initializing charge", {
    reference,
    amount,
    currency: "NGN",
    email,
    hasName: Boolean(input.name?.trim()),
    hasNotificationUrl: Boolean(input.notificationUrl?.trim()),
    hasRedirectUrl: Boolean(input.redirectUrl?.trim()),
    metadataKeys: Object.keys(metadata),
  })

  let response: Response

  try {
    response = await fetch(`${BASE_URL}/charges/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    })
  } catch (error) {
    console.error("[korapay] Network error:", error)

    throw new Error(
      error instanceof Error
        ? `Korapay network error: ${error.message}`
        : "Korapay network error",
    )
  }

  const rawBody = await response.text()

  let payload: any = {}

  try {
    payload = rawBody ? JSON.parse(rawBody) : {}
  } catch {
    console.error("[korapay] Invalid JSON response:", {
      status: response.status,
      body: rawBody.slice(0, 2000),
    })

    throw new Error(
      `Korapay returned an invalid response (${response.status})`,
    )
  }

  if (!response.ok || payload?.status !== true) {
    const korapayMessage =
      payload?.message ||
      payload?.error?.message ||
      payload?.error ||
      rawBody ||
      `Korapay initialization failed (${response.status})`

    console.error("[korapay] Initialization rejected:", {
      status: response.status,
      message: korapayMessage,
      response: payload,
    })

    throw new Error(String(korapayMessage))
  }

  const data = payload?.data

  if (!data) {
    console.error("[korapay] Missing data in successful response:", payload)
    throw new Error("Korapay returned a successful response without charge data")
  }

  const checkoutUrl =
    data.checkout_url ||
    data.authorization_url ||
    data?.authorization?.redirect_url

  if (!checkoutUrl || typeof checkoutUrl !== "string") {
    console.error("[korapay] Missing checkout URL:", {
      status: response.status,
      data,
    })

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
  if (!response.ok) throw new Error("Korapay charge lookup failed")

  const result = await response.json()
  if (result?.status !== true || !result.data || typeof result.data !== "object") {
    throw new Error("Korapay charge lookup returned an invalid response")
  }

  return {
    reference: result.data.reference,
    status: result.data.status,
    amount: result.data.amount,
    amountPaid: result.data.amount_paid,
    currency: result.data.currency,
  }
}
