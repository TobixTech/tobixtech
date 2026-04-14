import { createClient } from "@/lib/supabase/server"
import { NextRequest } from "next/server"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const sessionId = searchParams.get("sessionId")
  const accommodationId = searchParams.get("accommodationId")

  if (!sessionId || !accommodationId) {
    return Response.json({ messages: [] })
  }

  const supabase = await createClient()
  const { data } = await supabase
    .from("chat_histories")
    .select("messages")
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .single()

  return Response.json({ messages: data?.messages ?? [] })
}
