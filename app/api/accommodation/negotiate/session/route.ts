import { BOOKING_UUID, verifiedBookingUser } from "@/lib/booking-owner"
import { createServiceClient } from "@/lib/supabase/service"

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function GET(request: Request) {
  const user = await verifiedBookingUser()
  if (!user) return reply({ error: "Sign in with your verified student email first." }, 401)
  const db = createServiceClient()
  const search = new URL(request.url).searchParams
  const sessionId = search.get("sessionId")
  const listingId = search.get("accommodationId")
  if (sessionId || listingId) {
    if (!sessionId || !BOOKING_UUID.test(sessionId) || !listingId || !BOOKING_UUID.test(listingId)) {
      return reply({ error: "Invalid booking session." }, 400)
    }
    const { data, error } = await db.from("chat_histories").select("messages")
      .eq("session_id", sessionId).eq("accommodation_id", listingId)
      .eq("auth_user_id", user.id).eq("booking_flow", "negotiated").maybeSingle()
    return error ? reply({ error: "Could not load this booking chat." }, 503) :
      data ? reply(data) : reply({ error: "Could not find this booking chat." }, 404)
  }
  const { data, error } = await db.from("chat_histories")
    .select("id, accommodation_id, accommodation_name, updated_at")
    .eq("auth_user_id", user.id).eq("booking_flow", "negotiated")
    .gte("updated_at", new Date(Date.now() - 7 * 86400000).toISOString())
    .order("updated_at", { ascending: false }).limit(50)
  return error ? reply({ error: "Could not load your booking chats." }, 503) : reply({ sessions: data ?? [] })
}

export async function POST(request: Request) {
  const user = await verifiedBookingUser()
  if (!user) return reply({ error: "Sign in with your verified student email first." }, 401)
  const body = await request.json().catch(() => null)
  const listingId = body?.accommodationId
  if (typeof listingId !== "string" || !BOOKING_UUID.test(listingId)) return reply({ error: "Invalid listing." }, 400)
  const db = createServiceClient()
  const { data: existing, error } = await db.from("chat_histories")
    .select("session_id, messages").eq("auth_user_id", user.id)
    .eq("accommodation_id", listingId).eq("booking_flow", "negotiated")
    .order("updated_at", { ascending: false }).limit(1).maybeSingle()
  if (error) return reply({ error: "Could not check your booking chat." }, 503)
  if (existing) return reply({ sessionId: existing.session_id, messages: existing.messages })
  const { data: listing, error: lookupError } = await db.from("accommodations")
    .select("id, name, occupancy_mode").eq("id", listingId).eq("is_available", true).maybeSingle()
  if (lookupError) return reply({ error: "Could not check this listing." }, 503)
  if (!listing || listing.occupancy_mode === "shared") {
    return reply({ error: "This listing is not currently available for solo negotiation." }, 409)
  }
  const sessionId = crypto.randomUUID()
  const { error: insertError } = await db.from("chat_histories").insert({
    session_id: sessionId, auth_user_id: user.id, booking_flow: "negotiated",
    accommodation_id: listing.id, accommodation_name: listing.name,
  })
  return insertError ? reply({ error: "Could not prepare your booking chat." }, 503) :
    reply({ sessionId, messages: [] }, 201)
}
