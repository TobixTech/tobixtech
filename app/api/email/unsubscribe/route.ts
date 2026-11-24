import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")
  if (!token) return new NextResponse("Missing unsubscribe token", { status: 400 })
  const db = createServiceClient()
  const { error } = await db.from("email_preferences").update({ opted_in: false, cbt_updates: false, community_updates: false, accommodation_updates: false, updated_at: new Date().toISOString() }).eq("unsubscribe_token", token)
  if (error) return new NextResponse("Unable to update email preferences", { status: 500 })
  return new NextResponse("You have been unsubscribed from optional TobixFuoye email updates.", { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
