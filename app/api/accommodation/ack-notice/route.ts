import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

function getDb() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

/**
 * Marks an unmatch notice as seen so the banner stops showing.
 * Body: { seekerId: string, sessionId: string }
 *
 * We require the sessionId to match the seeker's session_id, so a random
 * client can't silently dismiss someone else's notice.
 */
export async function POST(req: Request) {
  try {
    const { seekerId, sessionId } = await req.json()
    if (!seekerId || !sessionId) {
      return NextResponse.json({ error: "seekerId and sessionId are required" }, { status: 400 })
    }

    const db = getDb()

    // Verify ownership before writing
    const { data: seeker, error: lookupError } = await db
      .from("roommate_seekers")
      .select("id, session_id")
      .eq("id", seekerId)
      .maybeSingle()

    if (lookupError || !seeker) {
      return NextResponse.json({ error: "Seeker not found" }, { status: 404 })
    }
    if (seeker.session_id !== sessionId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db
      .from("roommate_seekers")
      .update({ notice_seen_at: new Date().toISOString() })
      .eq("id", seekerId)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("[ack-notice]", err)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
