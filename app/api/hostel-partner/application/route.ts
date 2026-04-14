import { createClient } from "@/lib/supabase/server"
import { NextRequest } from "next/server"

export async function GET(req: NextRequest) {
  const id = new URL(req.url).searchParams.get("id")
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 })

  const supabase = await createClient()

  const [{ data: application, error }, { data: messages }] = await Promise.all([
    supabase.from("hostel_applications").select("*").eq("id", id).maybeSingle(),
    supabase.from("partner_messages").select("*").eq("application_id", id).order("created_at", { ascending: true }),
  ])

  if (error || !application) {
    return Response.json({ error: "Not found" }, { status: 404 })
  }

  return Response.json({ application, messages: messages ?? [] })
}
