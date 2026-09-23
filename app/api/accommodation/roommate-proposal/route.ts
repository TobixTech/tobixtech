import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

function db() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : ""
    const action = body.action === "accept" || body.action === "decline" ? body.action : "propose"
    if (!sessionId) return NextResponse.json({ error: "Missing session" }, { status: 400 })
    const supabase = db()
    const { data: seeker } = await supabase.from("roommate_seekers").select("id, matched_with, full_name").eq("session_id", sessionId).maybeSingle()
    if (!seeker?.matched_with) return NextResponse.json({ error: "You need an agreed roommate match first" }, { status: 409 })

    const proposal = {
      accommodation_id: typeof body.accommodationId === "string" ? body.accommodationId : null,
      accommodation_name: typeof body.accommodationName === "string" ? body.accommodationName.slice(0, 160) : "Hostel proposal",
      price: Number.isFinite(Number(body.price)) ? Number(body.price) : null,
      message: typeof body.message === "string" ? body.message.slice(0, 500) : "I would like us to consider this accommodation.",
      status: action === "propose" ? "pending" : action,
    }
    const text = `[HOSTEL_PROPOSAL:${JSON.stringify(proposal)}]`
    const { error } = await supabase.from("roommate_messages").insert({ seeker_id: seeker.id, partner_id: seeker.matched_with, sender_id: seeker.id, message: text })
    if (error) return NextResponse.json({ error: "Could not send the hostel proposal" }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: "Invalid proposal" }, { status: 400 })
  }
}
