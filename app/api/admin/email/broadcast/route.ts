import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendAdminBroadcast, sendBookingUpdate } from "@/lib/email"

/**
 * POST /api/admin/email/broadcast
 * 
 * Admin endpoint to send emails to users.
 * 
 * Body:
 * - type: "broadcast" | "booking_update"
 * - subject: string
 * - htmlContent: string (for broadcast)
 * - message: string (for booking_update)
 * - title: string (for booking_update)
 * - recipients: "all" | "paid" | "unpaid" | "all_profiles" | string[] (booking codes)
 *   - "all" / "paid" / "unpaid" = filter agreement_codes by payment status
 *   - "all_profiles" = ALL user_profiles with email (for general broadcasts)
 */

export async function POST(req: NextRequest) {
  // Simple admin auth via header
  const adminPassword = req.headers.get("x-admin-password")
  if (adminPassword !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json().catch(() => ({}))
  const { type, subject, htmlContent, message, title, recipients } = body as {
    type?: "broadcast" | "booking_update"
    subject?: string
    htmlContent?: string
    message?: string
    title?: string
    recipients?: "all" | "paid" | "unpaid" | "all_profiles" | string[]
  }

  if (!type || !subject) {
    return NextResponse.json({ error: "type and subject required" }, { status: 400 })
  }

  const db = createServiceClient()

  // Build recipient list based on selection
  let recipientList: { email: string; name: string; bookingCode?: string }[] = []

  if (recipients === "all_profiles") {
    // Get ALL user_profiles with email - for general broadcasts
    const { data: profiles } = await db
      .from("user_profiles")
      .select("email, name")
      .not("email", "is", null)

    recipientList = (profiles ?? [])
      .filter((p) => p.email)
      .map((p) => ({
        email: p.email!,
        name: p.name ?? "Student",
      }))
  } else if (Array.isArray(recipients)) {
    // Specific booking codes
    const { data: codes } = await db
      .from("agreement_codes")
      .select("code, occupant_email, occupant_name")
      .in("code", recipients)
      .not("occupant_email", "is", null)

    recipientList = (codes ?? [])
      .filter((c) => c.occupant_email)
      .map((c) => ({
        email: c.occupant_email!,
        name: c.occupant_name ?? "Student",
        bookingCode: c.code,
      }))
  } else {
    // Filter by payment status from agreement_codes
    let query = db
      .from("agreement_codes")
      .select("code, occupant_email, occupant_name, payment_status")
      .not("occupant_email", "is", null)

    if (recipients === "paid") {
      query = query.eq("payment_status", "paid")
    } else if (recipients === "unpaid") {
      query = query.eq("payment_status", "unpaid")
    }
    // "all" = no filter

    const { data: codes } = await query

    recipientList = (codes ?? [])
      .filter((c) => c.occupant_email)
      .map((c) => ({
        email: c.occupant_email!,
        name: c.occupant_name ?? "Student",
        bookingCode: c.code,
      }))
  }

  // Deduplicate by email
  const seen = new Set<string>()
  recipientList = recipientList.filter((r) => {
    const lower = r.email.toLowerCase()
    if (seen.has(lower)) return false
    seen.add(lower)
    return true
  })

  if (recipientList.length === 0) {
    return NextResponse.json({ ok: false, error: "No recipients with email addresses found" }, { status: 400 })
  }

  // Send emails based on type
  if (type === "broadcast") {
    if (!htmlContent) {
      return NextResponse.json({ error: "htmlContent required for broadcast" }, { status: 400 })
    }

    const result = await sendAdminBroadcast(
      recipientList.map((r) => ({ email: r.email, name: r.name })),
      subject,
      htmlContent
    )

    return NextResponse.json({
      ok: true,
      sent: result.sent,
      failed: result.failed,
      totalRecipients: recipientList.length,
    })
  }

  if (type === "booking_update") {
    if (!message || !title) {
      return NextResponse.json({ error: "message and title required for booking_update" }, { status: 400 })
    }

    let sent = 0
    let failed = 0

    for (const r of recipientList) {
      const { sendBookingUpdate: sendUpdate } = await import("@/lib/email")
      const result = await sendUpdate(r.email, {
        name: r.name,
        title,
        message,
        bookingCode: r.bookingCode ?? "",
        bookingUrl: r.bookingCode ? `https://tobixfuoye.com.ng/booking/${r.bookingCode}` : "https://tobixfuoye.com.ng",
      })
      if (result.ok) sent++
      else failed++
    }

    return NextResponse.json({
      ok: true,
      sent,
      failed,
      totalRecipients: recipientList.length,
    })
  }

  return NextResponse.json({ error: "Invalid type" }, { status: 400 })
}
