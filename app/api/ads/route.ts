import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"

// Service-role client — bypasses RLS
function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

// Verify the admin cookie is present
async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies()
  return cookieStore.get("admin-access")?.value === "granted"
}

// GET /api/ads — public: returns only active ads
export async function GET() {
  const supabase = getServiceClient()
  const { data, error } = await supabase
    .from("ads")
    .select("*")
    .eq("is_active", true)
    .order("priority", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ads: data })
}

// POST /api/ads — admin: create a new ad
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { id: _id, created_at: _ca, ...payload } = body // strip client-side id

  const supabase = getServiceClient()
  const { data, error } = await supabase.from("ads").insert(payload).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ad: data })
}

// PATCH /api/ads — admin: update an existing ad
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { id, created_at: _ca, ...payload } = body

  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const supabase = getServiceClient()
  const { data, error } = await supabase.from("ads").update(payload).eq("id", id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ad: data })
}

// DELETE /api/ads?id=xxx — admin: delete an ad
export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const id = req.nextUrl.searchParams.get("id")
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const supabase = getServiceClient()
  const { error } = await supabase.from("ads").delete().eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
