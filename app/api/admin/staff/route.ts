import { type NextRequest, NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

/**
 * Simple admin CRUD for Tobix staff (the humans who do post-payment inspections).
 * All mutations require a logged-in Supabase user — the /admin surface itself
 * is middleware-gated to the same requirement, so anyone reaching these endpoints
 * from the admin UI is already authenticated.
 */

export const runtime = "nodejs"

async function isAdmin(): Promise<boolean> {
  const db = await createServerSupabase()
  const {
    data: { user },
  } = await db.auth.getUser()
  return !!user
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 })
  const db = await createServerSupabase()
  const { data, error } = await db
    .from("staff")
    .select("*")
    .order("is_active", { ascending: false })
    .order("created_at", { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ staff: data ?? [] })
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 })
  const body = await req.json().catch(() => ({}))
  const name = (body?.name ?? "").toString().trim()
  const whatsapp = (body?.whatsapp ?? "").toString().trim()
  if (!name || !whatsapp) {
    return NextResponse.json({ error: "name and whatsapp required" }, { status: 400 })
  }
  const db = await createServerSupabase()
  const { data, error } = await db
    .from("staff")
    .insert({
      name,
      whatsapp,
      email: body?.email ?? null,
      role: body?.role ?? "inspection_agent",
      coverage_area: body?.coverage_area ?? null,
      notes: body?.notes ?? null,
      is_active: body?.is_active ?? true,
    })
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ staff: data })
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 })
  const body = await req.json().catch(() => ({}))
  const id = body?.id
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() }
  for (const k of ["name", "whatsapp", "email", "role", "coverage_area", "notes", "is_active"]) {
    if (k in body) update[k] = body[k]
  }
  const db = await createServerSupabase()
  const { data, error } = await db.from("staff").update(update).eq("id", id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ staff: data })
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 })
  const url = new URL(req.url)
  const id = url.searchParams.get("id")
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })
  const db = await createServerSupabase()
  // Soft delete — keep historical assignments intact
  const { error } = await db.from("staff").update({ is_active: false }).eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
