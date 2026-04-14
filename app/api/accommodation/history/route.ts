import { createClient } from "@/lib/supabase/server"
import { NextRequest } from "next/server"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const sessionId = searchParams.get("sessionId")
  const accommodationId = searchParams.get("accommodationId")
  // ?list=true returns all sessions for this sessionId (for the user history panel)
  const list = searchParams.get("list") === "true"

  const supabase = await createClient()

  // 7-day cutoff for user-facing queries
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  if (list && sessionId) {
    // Return all chat sessions for this device within the last 7 days
    const { data } = await supabase
      .from("chat_histories")
      .select("id, accommodation_id, accommodation_name, messages, updated_at")
      .eq("session_id", sessionId)
      .gte("updated_at", cutoff)
      .order("updated_at", { ascending: false })
    return Response.json({ sessions: data ?? [] })
  }

  if (!sessionId || !accommodationId) {
    return Response.json({ messages: [] })
  }

  const { data } = await supabase
    .from("chat_histories")
    .select("messages")
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .gte("updated_at", cutoff)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  return Response.json({ messages: data?.messages ?? [] })
}
