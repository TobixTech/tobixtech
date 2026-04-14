import { createClient } from "@/lib/supabase/server"
import { NextRequest } from "next/server"

export async function POST(req: NextRequest) {
  try {
    const { application_id, sender, message } = await req.json()

    if (!application_id || !sender || !message?.trim()) {
      return Response.json({ error: "Missing fields" }, { status: 400 })
    }

    if (!["partner", "admin"].includes(sender)) {
      return Response.json({ error: "Invalid sender" }, { status: 400 })
    }

    const supabase = await createClient()

    const { error } = await supabase.from("partner_messages").insert({
      application_id,
      sender,
      message: message.trim(),
    })

    if (error) {
      console.error("[partner/message]", error)
      return Response.json({ error: "Failed to send message" }, { status: 500 })
    }

    return Response.json({ ok: true })
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 })
  }
}
