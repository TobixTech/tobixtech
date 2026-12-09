import { createClient } from "@/lib/supabase/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const json = (value: unknown, status = 200) => Response.json(value, {
  status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
})

/** Checks Kora credentials without initiating, modifying, or reading a transaction. */
export async function GET(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return json({ error: "Forbidden" }, 403)

  try {
    const client = await createClient()
    const { data: { user }, error } = await client.auth.getUser()
    if (error || !user || user.is_anonymous || !user.email_confirmed_at || !hasTrustedAdminRole(user)) {
      return json({ error: "Forbidden" }, 403)
    }
  } catch {
    return json({ error: "Unavailable" }, 503)
  }

  const appCheckoutEnabled = process.env.UNIBIX_ACCOMMODATION_PAYMENTS_ENABLED === "1"
  const sharedCheckoutEnabled = process.env.UNIBIX_SHARED_BOOKING_ISSUANCE_ENABLED === "1"
  const secret = process.env.KORAPAY_SECRET_KEY?.trim()
  let connected = false

  if (secret) {
    try {
      const response = await fetch("https://api.korapay.com/merchant/api/v1/balances", {
        method: "GET",
        headers: { Authorization: `Bearer ${secret}`, Accept: "application/json" },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5_000),
      })
      connected = response.ok
      // Keep the status only. Do not read, return, or log any balance fields.
      await response.body?.cancel().catch(() => {})
    } catch {
      connected = false
    }
  }

  return json({ connected, appCheckoutEnabled, sharedCheckoutEnabled }, connected ? 200 : 503)
}
