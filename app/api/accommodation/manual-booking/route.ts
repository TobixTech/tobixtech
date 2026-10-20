import { NextRequest, NextResponse } from "next/server"
import { getAgreementServiceClient, getOrMintCodeForSession } from "@/lib/agreement-code"

export const maxDuration = 20

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const DEVICE_ID = /^tbx-[a-z0-9-]+$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }

  if (!isRecord(body)) return NextResponse.json({ error: "Invalid booking details." }, { status: 400 })

  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : ""
  const roommateSessionId = typeof body.roommateSessionId === "string" ? body.roommateSessionId.trim() : ""
  const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : ""
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
  const accommodationId = typeof body.accommodationId === "string" ? body.accommodationId.trim() : ""
  const shareWithMatchedRoommate = body.shareWithMatchedRoommate === true

  if (!UUID_V4.test(sessionId) || !UUID_V4.test(roommateSessionId) || !DEVICE_ID.test(deviceId) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !UUID_V4.test(accommodationId) ||
      typeof body.shareWithMatchedRoommate !== "boolean") {
    return NextResponse.json({ error: "Your student profile or booking session is invalid. Refresh the page and try again." }, { status: 400 })
  }

  const db = getAgreementServiceClient()
  const [{ data: profile, error: profileError }, { data: listing, error: listingError }] = await Promise.all([
    db.from("user_profiles")
      .select("id, name, email, whatsapp")
      .eq("device_fingerprint", deviceId)
      .eq("email", email)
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
  const listingMaxOccupants = Math.max(1, Math.min(4, Number(listing.max_roommates ?? 1)))
  if (shareWithMatchedRoommate && (listingMode === "solo" || listingMaxOccupants < 2)) {
    return NextResponse.json({ error: "This listing is configured for one occupant only." }, { status: 409 })
  }
  if (!shareWithMatchedRoommate && listingMode === "shared") {
    return NextResponse.json({ error: "This listing requires a confirmed roommate match. Open Roommate Finder to find or confirm a match first." }, { status: 409 })
  }

  const { data: existingCode, error: existingCodeError } = await db
    .from("agreement_codes")
    .select("negotiated_price, group_id")
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .neq("status", "expired")
    .neq("payment_status", "expired")
    .maybeSingle()
  if (existingCodeError) {
    console.error("[accommodation/manual-booking] existing code lookup failed", existingCodeError)
    return NextResponse.json({ error: "We could not check your booking code. Please try again." }, { status: 500 })
  }

  let matchedRoommateSessionId: string | undefined
  if (shareWithMatchedRoommate) {
    const { data: seeker, error: seekerError } = await db
      .from("roommate_seekers")
      .select("id, matched_with, user_consent, partner_consent, accommodation_id")
      .eq("session_id", roommateSessionId)
      .in("status", ["matched", "pending_match"])
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    if (seekerError) {
      console.error("[accommodation/manual-booking] roommate lookup failed", seekerError)
      return NextResponse.json({ error: "We could not verify your roommate match. Please try again." }, { status: 500 })
    }
    if (!seeker?.matched_with || seeker.user_consent !== "agreed" || seeker.partner_consent !== "agreed") {
      return NextResponse.json({ error: "Both students must accept the roommate match before splitting a booking." }, { status: 409 })
    }
    if (seeker.accommodation_id && seeker.accommodation_id !== accommodationId) {
      return NextResponse.json({ error: "Your roommate match is linked to a different listing. Please review it in Roommate Finder first." }, { status: 409 })
    }

    const { data: partner, error: partnerError } = await db
      .from("roommate_seekers")
      .select("id, session_id, matched_with, user_consent, accommodation_id, group_id")
      .eq("id", seeker.matched_with)
      .maybeSingle()
    if (partnerError) {
      console.error("[accommodation/manual-booking] roommate partner lookup failed", partnerError)
      return NextResponse.json({ error: "We could not verify your roommate match. Please try again." }, { status: 500 })
    }
    if (!partner || partner.matched_with !== seeker.id || partner.user_consent !== "agreed") {
      return NextResponse.json({ error: "Your roommate match is no longer mutually confirmed." }, { status: 409 })
    }
    if (partner.accommodation_id && partner.accommodation_id !== accommodationId) {
      return NextResponse.json({ error: "Your roommate is linked to a different listing. Please agree on one listing in Roommate Finder first." }, { status: 409 })
    }

    const { data: partnerCode, error: partnerCodeError } = await db
      .from("agreement_codes")
      .select("group_id")
      .eq("session_id", partner.session_id)
      .eq("accommodation_id", accommodationId)
      .neq("status", "expired")
      .neq("payment_status", "expired")
      .maybeSingle()
    if (partnerCodeError) {
      console.error("[accommodation/manual-booking] roommate booking lookup failed", partnerCodeError)
      return NextResponse.json({ error: "We could not check your roommate's booking. Please try again." }, { status: 500 })
    }
    const partnerGroupId = partnerCode?.group_id ?? partner.group_id
    if (partnerGroupId) {
      const { data: partnerGroup, error: partnerGroupError } = await db
        .from("booking_groups")
        .select("max_occupants, current_occupants, total_price")
        .eq("id", partnerGroupId)
        .maybeSingle()
      if (partnerGroupError) {
        console.error("[accommodation/manual-booking] roommate booking group lookup failed", partnerGroupError)
        return NextResponse.json({ error: "We could not verify your roommate's booking group." }, { status: 500 })
      }
      if (partnerGroup && (
        Number(partnerGroup.max_occupants) !== 2 ||
        (Number(partnerGroup.total_price ?? 0) > 0 && Number(partnerGroup.total_price) !== listedRent) ||
        (!existingCode && Number(partnerGroup.current_occupants ?? 0) >= Number(partnerGroup.max_occupants))
      )) {
        return NextResponse.json({ error: "Your roommate already has a booking that cannot be split with this listing and price. Please coordinate before continuing." }, { status: 409 })
      }
    }

    const now = new Date().toISOString()
    const [{ error: seekerUpdateError }, { error: partnerUpdateError }] = await Promise.all([
      db.from("roommate_seekers").update({ accommodation_id: accommodationId, accommodation_name: listing.name, updated_at: now }).eq("id", seeker.id),
      db.from("roommate_seekers").update({ accommodation_id: accommodationId, accommodation_name: listing.name, updated_at: now }).eq("id", partner.id),
    ])
    if (seekerUpdateError || partnerUpdateError) {
      console.error("[accommodation/manual-booking] failed to link roommate match", seekerUpdateError ?? partnerUpdateError)
      return NextResponse.json({ error: "We could not link the confirmed roommate match to this listing." }, { status: 500 })
    }
    matchedRoommateSessionId = roommateSessionId
  }

  const roommateOptions = matchedRoommateSessionId ? { roommateSessionId: matchedRoommateSessionId } : {}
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
    const existingStatus = await getOrMintCodeForSession(db, sessionId, accommodationId, roommateOptions)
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
      if (contactUpdateError) {
        console.error("[accommodation/manual-booking] failed to save existing booking contact details", contactUpdateError)
        return NextResponse.json({ error: "We could not refresh your booking contact details. Please retry before paying." }, { status: 500 })
      }
      return NextResponse.json({ booking: existingStatus, profile: { name: occupantName, email: profile.email, whatsapp: profile.whatsapp } })
    }
    if (existingStatus.status === "expired") return NextResponse.json({ error: "This booking session has expired. Start a new booking." }, { status: 409 })
    return NextResponse.json({ error: "We could not load your existing booking code. Please try again." }, { status: 500 })
  }

  const { data: upload, error: uploadError } = await db
    .from("chat_histories")
    .select("id, pending_verification_image_url")
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .maybeSingle()
  if (uploadError) {
    console.error("[accommodation/manual-booking] verification image lookup failed", uploadError)
    return NextResponse.json({ error: "We could not check your verification photo. Please try again." }, { status: 500 })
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
    .eq("id", upload.id)
  if (chatUpdateError) {
    console.error("[accommodation/manual-booking] failed to save booking details", chatUpdateError)
    return NextResponse.json({ error: "We could not save your booking details. Please try again." }, { status: 500 })
  }

  const codeStatus = await getOrMintCodeForSession(db, sessionId, accommodationId, roommateOptions)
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
  if (agreementUpdateError) {
    console.error("[accommodation/manual-booking] failed to save booking contact details", agreementUpdateError)
    return NextResponse.json({ error: "Your code was created, but we could not save your contact details. Please retry before paying." }, { status: 500 })
  }

  return NextResponse.json({ booking: codeStatus, profile: { name: occupantName, email: profile.email, whatsapp: profile.whatsapp } })
}
