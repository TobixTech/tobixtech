import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { verifiedBookingUser, BOOKING_UUID } from "@/lib/booking-owner"

const reply = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function POST(request: Request) {
  const user = await verifiedBookingUser()
  if (!user) return reply({ error: "Sign in with your verified student email first." }, 401)
  const body = await request.json().catch(() => null)
  const listingId = body?.accommodationId
  const previous = body?.sessionId
  if (typeof listingId !== "string" || !BOOKING_UUID.test(listingId) ||
      (previous != null && (typeof previous !== "string" || !BOOKING_UUID.test(previous)))) {
    return reply({ error: "Invalid booking session." }, 400)
  }
  const db = createServiceClient()
  if (previous) {
    const { data, error } = await db.from("chat_histories")
      .select("session_id, pending_verification_image_url")
      .eq("session_id", previous).eq("accommodation_id", listingId)
      .eq("auth_user_id", user.id).eq("booking_flow", "manual").maybeSingle()
    if (error) return reply({ error: "Could not check your booking session." }, 503)
    if (data) return reply({ sessionId: data.session_id, photoUrl: data.pending_verification_image_url })
  }
  const { data: listing, error: lookupError } = await db.from("accommodations")
    .select("id, name").eq("id", listingId).eq("is_available", true).maybeSingle()
  if (lookupError) return reply({ error: "Could not check this listing." }, 503)
  if (!listing) return reply({ error: "This accommodation is no longer available." }, 409)
  const sessionId = crypto.randomUUID()
  // Never insert or adopt the session ID supplied by the browser.
  const { error } = await db.from("chat_histories").insert({
    session_id: sessionId, accommodation_id: listing.id, accommodation_name: listing.name,
    auth_user_id: user.id, booking_flow: "manual",
  })
  if (error) return reply({ error: "Could not prepare your booking session." }, 503)
  return reply({ sessionId, photoUrl: null }, 201)
}
