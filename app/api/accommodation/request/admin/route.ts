import { verifyAdminSession } from "@/lib/admin-auth"
import { createServiceClient } from "@/lib/supabase/service"

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

// GET /api/accommodation/request/admin
//   Returns all requests, newest first. Admin-only.
//   Optional ?status= filter (open|contacted|fulfilled|closed).
export async function GET(req: Request) {
  if (!(await verifyAdminSession()).valid) return reply({ error: "Forbidden" }, 403)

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
    return reply({ error: "Could not load requests." }, 500)
  }
  return reply({ requests: data ?? [] })
}

// PATCH /api/accommodation/request/admin
//   Body: { id: string, status?: ..., admin_notes?: string }
//   Admin-only. Updates a single request.
export async function PATCH(req: Request) {
  if (req.headers.get("origin") !== new URL(req.url).origin || req.headers.get("sec-fetch-site") === "cross-site")
    return reply({ error: "Forbidden" }, 403)
  if (!(await verifyAdminSession()).valid) return reply({ error: "Forbidden" }, 403)

  let body: Record<string, unknown>
  try {
    body = await req.json()
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid JSON object")
  } catch {
    return reply({ error: "Invalid JSON body" }, 400)
  }

  const id = String(body.id ?? "").trim()
  if (!id) return reply({ error: "Missing id" }, 400)

  const patch: Record<string, unknown> = {}
  if (typeof body.status === "string") {
    if (!["open", "contacted", "fulfilled", "closed"].includes(body.status)) {
      return reply({ error: "Unknown status" }, 400)
    }
    patch.status = body.status
  }
  if (typeof body.admin_notes === "string") {
    patch.admin_notes = body.admin_notes.slice(0, 4000)
  }
  if (Object.keys(patch).length === 0) {
    return reply({ error: "Nothing to update" }, 400)
  }

  const svc = createServiceClient()
  const { error } = await svc.from("accommodation_requests").update(patch).eq("id", id)
  if (error) {
    console.error("[admin/requests] update failed:", error.message)
    return reply({ error: "Could not update request." }, 500)
  }
  return reply({ ok: true })
}
