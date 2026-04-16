import { createClient } from "@/lib/supabase/server"
import { NextRequest } from "next/server"

// GET /api/hostel-partner/profile?token=xxx
// Returns all hostel applications linked to a partner_token, with their messages
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")

  if (!token) {
    return Response.json({ error: "Missing token" }, { status: 400 })
  }

  const supabase = await createClient()

  const { data: applications, error } = await supabase
    .from("hostel_applications")
    .select("*")
    .eq("partner_token", token)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("[hostel-partner/profile GET]", error)
    return Response.json({ error: "Failed to fetch profile" }, { status: 500 })
  }

  if (!applications || applications.length === 0) {
    return Response.json({ error: "No profile found for this token" }, { status: 404 })
  }

  // Fetch messages for all application IDs
  const ids = applications.map((a) => a.id)
  const { data: messages } = await supabase
    .from("partner_messages")
    .select("*")
    .in("application_id", ids)
    .order("created_at", { ascending: true })

  // Group messages by application_id
  const msgMap: Record<string, object[]> = {}
  for (const m of messages ?? []) {
    const mid = (m as { application_id: string }).application_id
    if (!msgMap[mid]) msgMap[mid] = []
    msgMap[mid].push(m)
  }

  return Response.json({
    partner: {
      name: applications[0].applicant_name,
      email: applications[0].applicant_email,
      phone: applications[0].applicant_phone,
      lister_type: applications[0].lister_type ?? "owner",
      token,
    },
    applications: applications.map((a) => ({
      ...a,
      messages: msgMap[a.id] ?? [],
    })),
  })
}
