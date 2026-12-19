import { BOOKING_UUID, verifiedBookingUser } from "@/lib/booking-owner"
import { createServiceClient } from "@/lib/supabase/service"

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function POST(request: Request) {
  const user = await verifiedBookingUser()
  if (!user) return reply({ error: "Sign in with your verified student email first." }, 401)
  const body = await request.json().catch(() => null)
  const { matchId, accommodationId, action, annualRent } = body ?? {}
  if (typeof matchId !== "string" || !BOOKING_UUID.test(matchId) ||
      typeof accommodationId !== "string" || !BOOKING_UUID.test(accommodationId) ||
      !["status", "agree", "withdraw"].includes(action) ||
      (action === "agree" && (!Number.isSafeInteger(annualRent) || annualRent < 1 || annualRent > 2147483647))) {
    return reply({ error: "Invalid roommate listing consent request." }, 400)
  }

  const db = createServiceClient()
  const { data, error } = await db.rpc("verified_roommate_listing_consent", {
    p_actor: user.id, p_match: matchId, p_listing: accommodationId,
    p_op: action, p_rent: action === "agree" ? annualRent : null,
  })
  if (error || !data || typeof data !== "object") return reply({ error: "Could not access roommate listing consent." }, 503)
  if (data.code === "not_found") return reply({ error: "You do not have an active verified match for this request." }, 404)
  if (data.code === "unavailable") return reply({ error: "This listing is no longer open to shared booking." }, 409)
  if (data.code === "price_changed") return reply({ error: "The advertised rent changed. Review the new amount before agreeing." }, 409)
  if (data.code) return reply({ error: "Invalid roommate listing consent request." }, 400)
  return reply(data)
}
