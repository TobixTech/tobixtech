import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { createClient } from "@/lib/supabase/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"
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
 * - recipients: "all" | "paid" | "unpaid" | string[] (booking codes)
 */

export async function POST(req: NextRequest) {
  const auth=await createClient()
  const {data:{user},error:authError}=await auth.auth.getUser()
  if(authError||!hasTrustedAdminRole(user))return NextResponse.json({error:"Forbidden"},{status:403})

  const body = await req.json().catch(() => ({}))
  const { type, subject, htmlContent, message, title, recipients, emails, body: customBody } = body as {
    type?: "broadcast" | "booking_update" | "custom"
    subject?: string
    htmlContent?: string
    message?: string
    title?: string
    recipients?: "all" | "paid" | "unpaid" | string[]
    emails?: string[]
    body?: string
  }

  if (!type || !subject || subject.length > 180) {
    return NextResponse.json({ error: "type and subject required" }, { status: 400 })
  }

  const db = createServiceClient()

  // Build recipient list based on selection
  let recipientList: { email: string; name: string; bookingCode?: string }[] = []

  if(type==="custom"){
    const allowed=(emails||[]).filter(x=>typeof x==="string"&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)).map(x=>x.toLowerCase()).slice(0,10)
    if(!allowed.length||!customBody||customBody.length>10000)return NextResponse.json({error:"Invalid message or recipients"},{status:400})
    const {data:prefs,error:prefError}=await db.from("email_preferences").select("email,unsubscribe_token").eq("opted_in",true).eq("consent_source","student_opt_in").in("email",allowed)
    if(prefError)return NextResponse.json({error:"Unable to verify subscription preferences"},{status:503})
    const subscribed=new Set((prefs||[]).map(p=>p.email.toLowerCase()))
    const recipients=allowed.filter(x=>subscribed.has(x))
    if(!recipients.length)return NextResponse.json({error:"Recipient has not opted in to updates"},{status:400})
    const safe=customBody.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c)).replace(/\n/g,"<br/>")
    const unsub=new Map((prefs||[]).map(x=>[x.email.toLowerCase(),x.unsubscribe_token]))
    const result=await sendAdminBroadcast(recipients.map(email=>({email,name:"Student",unsubscribeToken:unsub.get(email)})),subject,safe)
    return NextResponse.json({ok:result.failed===0,...result,totalRecipients:recipients.length})
  }
  if (Array.isArray(recipients)) {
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
    // Broadcast to both registered profiles and booking occupants. Keep the
    // payment filters limited to booking recipients, then deduplicate below.
    if (recipients === "all" || !recipients) {
      const { data: profiles } = await db
        .from("user_profiles")
        .select("email, name")
        .not("email", "is", null)
      recipientList.push(
        ...(profiles ?? [])
          .filter((p) => p.email)
          .map((p) => ({ email: p.email!, name: p.name ?? "Student" }))
      )
    }

    let query = db
      .from("agreement_codes")
      .select("code, occupant_email, occupant_name, payment_status")
      .not("occupant_email", "is", null)

    if (recipients === "paid") query = query.eq("payment_status", "paid")
    if (recipients === "unpaid") query = query.eq("payment_status", "unpaid")

    const { data: codes } = await query
    recipientList.push(
      ...(codes ?? [])
        .filter((c) => c.occupant_email)
        .map((c) => ({
          email: c.occupant_email!,
          name: c.occupant_name ?? "Student",
          bookingCode: c.code,
        }))
    )

    const seen = new Set<string>()
    recipientList = recipientList.filter((r) => {
      const email = r.email.trim().toLowerCase()
      if (seen.has(email)) return false
      seen.add(email)
      return true
    })
  }

  const valid=recipientList.filter(r=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email))
  const {data:subscriberRows,error:subscriberError}=await db.from("email_preferences").select("email,unsubscribe_token").eq("opted_in",true).eq("consent_source","student_opt_in").in("email",valid.map(x=>x.email.toLowerCase()))
  if(subscriberError)return NextResponse.json({error:"Cannot verify consent"},{status:503})
  const subscribed=new Set((subscriberRows||[]).map(x=>x.email.toLowerCase()))
  const tokens=new Map((subscriberRows||[]).map(x=>[x.email.toLowerCase(),x.unsubscribe_token]))
  recipientList=valid.filter(x=>subscribed.has(x.email.toLowerCase())).slice(0,200)
  if (recipientList.length === 0) {
    return NextResponse.json({ ok: false, error: "No recipients with email addresses found" }, { status: 400 })
  }

  // Send emails based on type
  if (type === "broadcast") {
    if (!htmlContent) {
      return NextResponse.json({ error: "htmlContent required for broadcast" }, { status: 400 })
    }

    const result = await sendAdminBroadcast(
      recipientList.map((r) => ({ email: r.email, name: r.name, unsubscribeToken:tokens.get(r.email.toLowerCase()) })),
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
