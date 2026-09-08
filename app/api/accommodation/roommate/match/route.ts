import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const sessionId = String(body.session_id ?? "").trim()
    const partnerId = String(body.partner_id ?? "").trim()
    if (!sessionId || !partnerId) {
      return NextResponse.json({ error: "A session and roommate are required." }, { status: 400 })
    }

    const db = createServiceClient()
    const { data: current, error: currentError } = await db
      .from("roommate_seekers")
      .select("id, status, matched_with")
      .eq("session_id", sessionId)
      .in("status", ["seeking", "pending_match"])
      .maybeSingle()

    if (currentError || !current) {
      return NextResponse.json({ error: "Your roommate profile could not be found. Please reload and try again." }, { status: 404 })
    }

    if (current.status === "pending_match" && current.matched_with === partnerId) {
      return NextResponse.json({ ok: true, status: "pending_match" })
    }

    const { data: partner } = await db
      .from("roommate_seekers")
      .select("id, status")
      .eq("id", partnerId)
      .eq("status", "seeking")
      .maybeSingle()

    if (!partner) return NextResponse.json({ error: "That roommate is no longer available." }, { status: 409 })

    const { error } = await db
      .from("roommate_seekers")
      .update({ matched_with: partnerId, status: "pending_match", updated_at: new Date().toISOString() })
      .eq("id", current.id)

    if (error) return NextResponse.json({ error: "We could not send the match request. Please try again." }, { status: 500 })
    return NextResponse.json({ ok: true, status: "pending_match" })
  } catch {
    return NextResponse.json({ error: "We could not send the match request. Please try again." }, { status: 500 })
  }
}
