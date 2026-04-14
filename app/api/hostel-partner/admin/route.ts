import { createClient } from "@/lib/supabase/server"
import { NextRequest } from "next/server"

// GET /api/hostel-partner/admin — list all applications
export async function GET() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("hostel_applications")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) {
    console.error("[hostel-partner/admin GET]", error)
    return Response.json({ error: "Failed to fetch applications" }, { status: 500 })
  }

  return Response.json({ applications: data ?? [] })
}

// PATCH /api/hostel-partner/admin — update status or admin notes
export async function PATCH(req: NextRequest) {
  try {
    const { id, status, admin_notes } = await req.json()

    if (!id) {
      return Response.json({ error: "Missing id" }, { status: 400 })
    }

    if (status && !["pending", "approved", "rejected"].includes(status)) {
      return Response.json({ error: "Invalid status" }, { status: 400 })
    }

    const supabase = await createClient()

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (status) updates.status = status
    if (admin_notes !== undefined) updates.admin_notes = admin_notes

    const { error } = await supabase
      .from("hostel_applications")
      .update(updates)
      .eq("id", id)

    if (error) {
      console.error("[hostel-partner/admin PATCH]", error)
      return Response.json({ error: "Failed to update application" }, { status: 500 })
    }

    return Response.json({ ok: true })
  } catch (err) {
    console.error("[hostel-partner/admin PATCH parse]", err)
    return Response.json({ error: "Invalid request" }, { status: 400 })
  }
}
