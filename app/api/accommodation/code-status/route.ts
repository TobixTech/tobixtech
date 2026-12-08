import { getAgreementServiceClient, getOrMintCodeForSession } from "@/lib/agreement-code"
import { BOOKING_UUID, verifiedBookingUser } from "@/lib/booking-owner"

export const maxDuration = 15

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function POST(request: Request) {
  const user = await verifiedBookingUser()
  if (!user) return reply({ status: "error", error: "Sign in with your verified student email first." }, 401)
  const { sessionId, accommodationId } = await request.json().catch(() => null) ?? {}
  if (typeof sessionId !== "string" || !BOOKING_UUID.test(sessionId) ||
      typeof accommodationId !== "string" || !BOOKING_UUID.test(accommodationId)) {
    return reply({ status: "error", error: "Invalid booking session." }, 400)
  }
  try {
    const db = getAgreementServiceClient()
    const { data: owned, error: ownerError } = await db.from("chat_histories").select("id, messages")
      .eq("session_id", sessionId).eq("accommodation_id", accommodationId)
      .eq("auth_user_id", user.id).eq("booking_flow", "negotiated").maybeSingle()
    if (ownerError) return reply({ status: "error", error: "Could not verify your booking session." }, 503)
    if (!owned) return reply({ status: "error", error: "This booking chat is not linked to your verified account." }, 403)
    const messages = Array.isArray(owned.messages) ? owned.messages : []
    const requested = messages.some(message => message?.role === "assistant" && Array.isArray(message.parts) &&
      message.parts.some((part: { type?: string; text?: unknown } | null) =>
        part?.type === "text" && typeof part.text === "string" && /\[GENERATE_CODE(?:_URL)?\]/.test(part.text)))
    if (!requested) return reply({ status: "pending", missing: ["a confirmed agreement in this booking chat"] })
    const { data: profile, error: profileError } = await db.from("user_profiles").select("name")
      .eq("auth_user_id", user.id).eq("email", user.email).order("last_seen_at", { ascending: false }).limit(1).maybeSingle()
    if (profileError) return reply({ status: "error", error: "Could not check your booking profile." }, 503)
    const result = await getOrMintCodeForSession(db, sessionId, accommodationId, {
      authUserId: user.id, bookingFlow: "negotiated", payerEmail: user.email, profileName: profile?.name,
    })
    return reply(result)
  } catch {
    return reply({ status: "error", error: "Could not check your booking code." }, 500)
  }
}
