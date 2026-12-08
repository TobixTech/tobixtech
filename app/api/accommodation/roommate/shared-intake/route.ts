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

export async function GET(request: Request) {
  if (process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED !== "1") return reply({ error: "Shared booking intake is not available." }, 503)
  const user = await verifiedBookingUser()
  if (!user) return reply({ error: "Sign in with your verified student email first." }, 401)
  const query = new URL(request.url).searchParams
  const matchId = query.get("matchId")
  const listingId = query.get("accommodationId")
  if (!matchId || !BOOKING_UUID.test(matchId) || !listingId || !BOOKING_UUID.test(listingId)) {
    return reply({ error: "Invalid shared booking request." }, 400)
  }
  const db = createServiceClient()
  const { data: intake, error: intakeError } = await db.from("verified_shared_booking_intake").select("submitted_at")
    .eq("match_id", matchId).eq("accommodation_id", listingId).eq("owner_auth_user_id", user.id).maybeSingle()
  if (intakeError) return reply({ error: "Could not load your shared booking." }, 503)
  if (!intake) return reply({ error: "Shared booking request not found." }, 404)
  const { data: issuance, error } = await db.from("verified_shared_booking_issuances")
    .select("requester_agreement,recipient_agreement,group_id")
    .eq("match_id", matchId).eq("accommodation_id", listingId).maybeSingle()
  if (error) return reply({ error: "Could not load your shared booking." }, 503)
  if (!issuance) return reply({ state: "submitted", paymentAvailable: false })
  const { data: slot, error: slotError } = await db.from("agreement_codes")
    .select("id,code,share_amount,payment_status,status,is_verified")
    .in("id", [issuance.requester_agreement, issuance.recipient_agreement])
    .eq("auth_user_id", user.id).eq("group_id", issuance.group_id).maybeSingle()
  if (slotError) return reply({ error: "Could not load your booking slot." }, 503)
  if (!slot) return reply({ error: "Shared booking slot not found." }, 404)
  const { data: group, error: groupError } = await db.from("booking_groups")
    .select("status,expires_at").eq("id", issuance.group_id).maybeSingle()
  if (groupError || !group) return reply({ error: "Could not verify your reservation." }, 503)
  const paymentAvailable = process.env.UNIBIX_SHARED_BOOKING_ISSUANCE_ENABLED === "1" &&
    slot.is_verified === true && slot.status === "active" && slot.payment_status === "unpaid" &&
    group.status === "complete" && Number.isFinite(Date.parse(group.expires_at)) && Date.parse(group.expires_at) > Date.now()
  return reply({ state: "issued", slotId: slot.id, shareRent: slot.share_amount, paymentStatus: slot.payment_status,
    bookingPath: `/booking/${encodeURIComponent(slot.code)}`, paymentAvailable })
}
