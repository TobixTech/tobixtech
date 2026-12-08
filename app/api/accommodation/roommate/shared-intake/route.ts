import { BOOKING_UUID, verifiedBookingUser } from "@/lib/booking-owner"
import { createServiceClient } from "@/lib/supabase/service"

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function POST(request: Request) {
  if (process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED !== "1") return reply({ error: "Shared booking intake is not available." }, 503)
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("origin") !== new URL(request.url).origin) return reply({ error: "Forbidden." }, 403)
  const user = await verifiedBookingUser()
  if (!user) return reply({ error: "Sign in with your verified student email first." }, 401)
  const { matchId, accommodationId, sessionId, annualRent, confirm } = await request.json().catch(() => null) ?? {}
  if ([matchId, accommodationId, sessionId].some(id => typeof id !== "string" || !BOOKING_UUID.test(id)) ||
      !Number.isSafeInteger(annualRent) || annualRent < 1 || annualRent > 2147483647 || confirm !== true) {
    return reply({ error: "Invalid shared booking intake request." }, 400)
  }
  const { data, error } = await createServiceClient().rpc("submit_verified_shared_booking_intake", {
    p_actor: user.id, p_match: matchId, p_listing: accommodationId, p_session: sessionId, p_rent: annualRent,
  })
  if (error || !data?.state) return reply({ error: "Could not submit your shared booking request." }, 503)
  if (data.state === "submitted") return reply({ state: "submitted", paymentAvailable: false }, 202)
  if (data.state === "not-found") return reply({ error: "No verified match or booking session was found." }, 404)
  if (data.state === "limit") return reply({ error: "You have reached today's request limit." }, 429)
  return reply({ error: "The booking, consent, price, or private photo is no longer ready.", state: data.state }, 409)
}
