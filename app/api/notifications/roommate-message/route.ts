import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendOccupantMessage } from "@/lib/email"

/**
 * POST /api/notifications/roommate-message
 * 
 * Sends an email notification when a roommate sends a message.
 * Called by the client after inserting a message.
 * 
 * Body:
 * - senderId: string (agreement_codes.id or roommate_seekers.id)
 * - recipientId: string  
 * - message: string
 * - bookingCode: string (optional)
 */

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const { senderId, recipientId, message, bookingCode } = body as {
    senderId?: string
    recipientId?: string
    message?: string
    bookingCode?: string
  }

  if (!senderId || !recipientId || !message) {
    return NextResponse.json({ ok: false, error: "Missing required fields" }, { status: 400 })
  }

  const db = createServiceClient()

  // Try to find recipient in agreement_codes first (for booking chat)
  let recipientEmail: string | null = null
  let recipientName = "Student"
  let senderName = "Your roommate"

  // Check agreement_codes
  const { data: recipientCode } = await db
    .from("agreement_codes")
    .select("occupant_email, occupant_name")
    .eq("id", recipientId)
    .maybeSingle()

  if (recipientCode) {
    recipientEmail = recipientCode.occupant_email
    recipientName = recipientCode.occupant_name ?? "Student"
  }

  // Check sender name
  const { data: senderCode } = await db
    .from("agreement_codes")
    .select("occupant_name")
    .eq("id", senderId)
    .maybeSingle()

  if (senderCode?.occupant_name) {
    senderName = senderCode.occupant_name
  }

  // If not found in agreement_codes, try roommate_seekers
  if (!recipientEmail) {
    const { data: recipientSeeker } = await db
      .from("roommate_seekers")
      .select("whatsapp, full_name")
      .eq("id", recipientId)
      .maybeSingle()

    // Roommate seekers might have email in a linked agreement_code
    if (recipientSeeker) {
      recipientName = recipientSeeker.full_name ?? "Student"
      
      // Try to find linked agreement_code
      const { data: linkedCode } = await db
        .from("agreement_codes")
        .select("occupant_email")
        .eq("id", recipientSeeker.full_name) // This won't work, need to link properly
        .maybeSingle()
      
      // For now, we can't send email to roommate seekers without email
    }

    const { data: senderSeeker } = await db
      .from("roommate_seekers")
      .select("full_name")
      .eq("id", senderId)
      .maybeSingle()

    if (senderSeeker?.full_name) {
      senderName = senderSeeker.full_name
    }
  }

  // Don't fail if no email - just skip
  if (!recipientEmail) {
    return NextResponse.json({ ok: true, skipped: true, reason: "no_email" })
  }

  // Send email notification
  const result = await sendOccupantMessage(recipientEmail, {
    recipientName,
    senderName,
    messagePreview: message,
    bookingCode: bookingCode ?? "",
    chatUrl: bookingCode 
      ? `https://tobixfuoye.com.ng/booking/${bookingCode}`
      : "https://tobixfuoye.com.ng/accommodation/roommate",
  })

  return NextResponse.json({ ok: result.ok, emailSent: result.ok })
}
