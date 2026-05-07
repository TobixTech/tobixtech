import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

// Tiny auth check: admin-only. We rely on the same logged-in admin
// session that the rest of /admin uses (Supabase session cookie).
async function requireAdmin(): Promise<{ ok: boolean; reason?: string }> {
  try {
    const sb = await createServerSupabase()
    const { data } = await sb.auth.getUser()
    const email = data.user?.email
    if (!email) return { ok: false, reason: "no session" }
    // Match the same allow-list pattern other admin routes use:
    // a row in `admin_users` with this email is admin.
    const svc = createServiceClient()
    const { data: row } = await svc
      .from("admin_users")
      .select("id")
      .eq("email", email)
      .maybeSingle()
    if (!row) return { ok: false, reason: "not in admin_users" }
    return { ok: true }
  } catch {
    return { ok: false, reason: "auth error" }
  }
}

// GET /api/accommodation/request/admin
//   Returns all requests, newest first. Admin-only.
//   Optional ?status= filter (open|contacted|fulfilled|closed).
export async function GET(req: Request) {
  const auth = await requireAdmin()
  if (!auth.ok) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const url = new URL(req.url)
  const status = url.searchParams.get("status")

  const svc = createServiceClient()
  let q = svc
    .from("accommodation_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500)

  if (status && ["open", "contacted", "fulfilled", "closed"].includes(status)) {
    q = q.eq("status", status)
  }

  const { data, error } = await q
  if (error) {
    console.error("[admin/requests] select failed:", error.message)
    return NextResponse.json({ error: "Could not load requests." }, { status: 500 })
  }
  return NextResponse.json({ requests: data ?? [] })
}

// PATCH /api/accommodation/request/admin
//   Body: { id: string, status?: ..., admin_notes?: string }
//   Admin-only. Updates a single request.
export async function PATCH(req: Request) {
  const auth = await requireAdmin()
  if (!auth.ok) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  const id = String(body.id ?? "").trim()
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const patch: Record<string, unknown> = {}
  if (typeof body.status === "string") {
    if (!["open", "contacted", "fulfilled", "closed"].includes(body.status)) {
      return NextResponse.json({ error: "Unknown status" }, { status: 400 })
    }
    patch.status = body.status
  }
  if (typeof body.admin_notes === "string") {
    patch.admin_notes = body.admin_notes.slice(0, 4000)
  }
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 })
  }

  const svc = createServiceClient()
  const { error } = await svc.from("accommodation_requests").update(patch).eq("id", id)
  if (error) {
    console.error("[admin/requests] update failed:", error.message)
    return NextResponse.json({ error: "Could not update request." }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
