import { NextRequest, NextResponse } from "next/server"
import { getAgreementServiceClient, getOrMintCodeForSession } from "@/lib/agreement-code"

import { verifiedBookingUser } from "@/lib/booking-owner"

export const maxDuration = 20

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export async function POST(request: NextRequest) {
  const user = await verifiedBookingUser()
  if (!user) return NextResponse.json({ error: "Sign in with your verified student email first." }, { status: 401 })
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }

  if (!isRecord(body)) return NextResponse.json({ error: "Invalid booking details." }, { status: 400 })

  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : ""
  const accommodationId = typeof body.accommodationId === "string" ? body.accommodationId.trim() : ""
  const shareWithMatchedRoommate = body.shareWithMatchedRoommate === true

  if (!UUID_V4.test(sessionId) || !UUID_V4.test(accommodationId) ||
      typeof body.shareWithMatchedRoommate !== "boolean") {
    return NextResponse.json({ error: "Your student profile or booking session is invalid. Refresh the page and try again." }, { status: 400 })
  }

  const db = getAgreementServiceClient()
  const { data: upload, error: uploadError } = await db.from("chat_histories")
    .select("id, pending_verification_image_url")
    .eq("session_id", sessionId).eq("accommodation_id", accommodationId)
    .eq("auth_user_id", user.id).eq("booking_flow", "manual").maybeSingle()
  if (uploadError) return NextResponse.json({ error: "We could not check your booking session." }, { status: 503 })
  if (!upload) return NextResponse.json({ error: "Open a booking session linked to your verified student account first." }, { status: 403 })
  const [{ data: profile, error: profileError }, { data: listing, error: listingError }] = await Promise.all([
    db.from("user_profiles")
      .select("id, name, email, whatsapp")
      .eq("auth_user_id", user.id)
      .eq("email", user.email)
      .order("last_seen_at", { ascending: false }).limit(1)
      .maybeSingle(),
    db.from("accommodations")
      .select("id, name, max_price, is_available, rooms_available, max_roommates, occupancy_mode")
      .eq("id", accommodationId)
      .eq("is_available", true)
      .maybeSingle(),
  ])
  if (profileError || listingError) {
    console.error("[accommodation/manual-booking] profile or listing lookup failed", profileError ?? listingError)
    return NextResponse.json({ error: "We could not verify your profile or this listing. Please try again." }, { status: 500 })
  }
  if (!profile) return NextResponse.json({ error: "Connect your saved student profile before booking." }, { status: 401 })
  if (!listing || Number(listing.rooms_available ?? 0) < 1) {
    return NextResponse.json({ error: "This accommodation is no longer available." }, { status: 409 })
  }
  const occupantName = typeof profile.name === "string" ? profile.name.trim() : ""
  const listedRent = Number(listing.max_price)
  if (!occupantName || !Number.isSafeInteger(listedRent) || listedRent <= 0) {
    return NextResponse.json({ error: "Your profile needs a name and this listing needs a valid advertised price before booking." }, { status: 400 })
  }

  const listingMode = listing.occupancy_mode ?? "both"
  if (shareWithMatchedRoommate) {
    return NextResponse.json({ error: "Shared booking is unavailable until Roommate Finder can verify that this match belongs to your account." }, { status: 409 })
  }
  if (!shareWithMatchedRoommate && listingMode === "shared") {
    return NextResponse.json({ error: "This listing requires a confirmed roommate match. Open Roommate Finder to find or confirm a match first." }, { status: 409 })
  }

  const { data: existingCode, error: existingCodeError } = await db
    .from("agreement_codes")
    .select("negotiated_price, group_id")
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .eq("auth_user_id", user.id)
    .neq("status", "expired")
    .neq("payment_status", "expired")
    .maybeSingle()
  if (existingCodeError) {
    console.error("[accommodation/manual-booking] existing code lookup failed", existingCodeError)
    return NextResponse.json({ error: "We could not check your booking code. Please try again." }, { status: 500 })
  }

  if (!existingCode && process.env.UNIBIX_CENTRE_ENABLED==="1") {
    const {policy}=await import("@/lib/revenue/core")
    if((await policy())?.rentals)return NextResponse.json({error:"Check availability with Tobix and complete the inspection before requesting approval."},{status:409})
  }
  const bookingOptions = { authUserId: user.id, profileName: occupantName }

  if (existingCode) {
    if (Number(existingCode.negotiated_price) !== listedRent) {
      return NextResponse.json({ error: "A booking code already exists for this session at a different rent amount." }, { status: 409 })
    }
    if (existingCode.group_id) {
      const { data: group, error: groupError } = await db
        .from("booking_groups")
        .select("max_occupants")
        .eq("id", existingCode.group_id)
        .maybeSingle()
      if (groupError) {
        console.error("[accommodation/manual-booking] existing booking group lookup failed", groupError)
        return NextResponse.json({ error: "We could not verify your booking group." }, { status: 500 })
      }
      if (Number(group?.max_occupants ?? 1) !== (shareWithMatchedRoommate ? 2 : 1)) {
        return NextResponse.json({ error: "A booking code already exists with a different roommate selection. Start a new booking to change it." }, { status: 409 })
      }
    }
    const existingStatus = await getOrMintCodeForSession(db, sessionId, accommodationId, bookingOptions)
    if (existingStatus.status === "ready") {
      if (existingStatus.totalPrice !== listedRent || existingStatus.maxOccupants !== (shareWithMatchedRoommate ? 2 : 1)) {
        return NextResponse.json({ error: "The existing booking code does not match the selected rent or roommate option. Review your existing booking before continuing." }, { status: 409 })
      }
      const { error: contactUpdateError } = await db
        .from("agreement_codes")
        .update({ occupant_email: profile.email, occupant_name: occupantName })
        .eq("session_id", sessionId)
        .eq("accommodation_id", accommodationId)
        .eq("code", existingStatus.code)
        .eq("auth_user_id", user.id)
      if (contactUpdateError) {
        console.error("[accommodation/manual-booking] failed to save existing booking contact details", contactUpdateError)
        return NextResponse.json({ error: "We could not refresh your booking contact details. Please retry before paying." }, { status: 500 })
      }
      return NextResponse.json({ booking: existingStatus, profile: { name: occupantName, email: profile.email, whatsapp: profile.whatsapp } })
    }
    if (existingStatus.status === "expired") return NextResponse.json({ error: "This booking session has expired. Start a new booking." }, { status: 409 })
    return NextResponse.json({ error: "We could not load your existing booking code. Please try again." }, { status: 500 })
  }

  if (!upload?.pending_verification_image_url) {
    return NextResponse.json({ error: "Upload your booking verification selfie before requesting a code." }, { status: 400 })
  }

  const messages = [
    { role: "user", id: crypto.randomUUID(), parts: [{ type: "text", text: `My name is ${occupantName}` }] },
    { role: "user", id: crypto.randomUUID(), parts: [{ type: "text", text: shareWithMatchedRoommate ? "I will stay with one roommate." : "I will stay alone." }] },
    { role: "assistant", id: crypto.randomUUID(), parts: [{ type: "text", text: `Final listed annual rent: NGN ${listedRent.toLocaleString("en-NG")}. The student selected the advertised maximum price.` }] },
  ]
  const { error: chatUpdateError } = await db
    .from("chat_histories")
    .update({
      accommodation_name: listing.name,
      messages,
      agreed_price: listedRent,
      updated_at: new Date().toISOString(),
    })
    .eq("id", upload.id).eq("auth_user_id", user.id).eq("booking_flow", "manual")
  if (chatUpdateError) {
    console.error("[accommodation/manual-booking] failed to save booking details", chatUpdateError)
    return NextResponse.json({ error: "We could not save your booking details. Please try again." }, { status: 500 })
  }

  const codeStatus = await getOrMintCodeForSession(db, sessionId, accommodationId, bookingOptions)
  if (codeStatus.status === "error") {
    return NextResponse.json({ error: "Your booking code could not be created. Please try again." }, { status: 500 })
  }
  if (codeStatus.status === "pending") {
    return NextResponse.json({ error: `Complete the booking requirements first: ${codeStatus.missing.join(", ")}.` }, { status: 409 })
  }
  if (codeStatus.status === "expired") {
    return NextResponse.json({ error: "This booking session has expired. Start a new booking." }, { status: 409 })
  }
  if (codeStatus.totalPrice !== listedRent) {
    return NextResponse.json({ error: "The listed price changed during booking. Refresh the listing and review the new amount." }, { status: 409 })
  }
  if (codeStatus.maxOccupants !== (shareWithMatchedRoommate ? 2 : 1)) {
    return NextResponse.json({ error: "The booking code occupant count does not match your roommate selection. Please restart the booking." }, { status: 409 })
  }

  const { error: agreementUpdateError } = await db
    .from("agreement_codes")
    .update({ occupant_email: profile.email, occupant_name: occupantName })
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .eq("code", codeStatus.code)
    .eq("auth_user_id", user.id)
  if (agreementUpdateError) {
    console.error("[accommodation/manual-booking] failed to save booking contact details", agreementUpdateError)
    return NextResponse.json({ error: "Your code was created, but we could not save your contact details. Please retry before paying." }, { status: 500 })
  }

  return NextResponse.json({ booking: codeStatus, profile: { name: occupantName, email: profile.email, whatsapp: profile.whatsapp } })
}
