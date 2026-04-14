import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Helper — returns authed server client and checks session
async function getAuthedClient() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

// GET /api/ads — public: returns only active ads (no auth required)
export async function GET() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("ads")
    .select("*")
    .eq("is_active", true)
    .order("priority", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ads: data ?? [] })
}

// POST /api/ads — admin: create a new ad
export async function POST(req: NextRequest) {
  const { supabase, user } = await getAuthedClient()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { id: _id, created_at: _ca, ...payload } = body

  const { data, error } = await supabase.from("ads").insert(payload).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ad: data })
}

// PATCH /api/ads — admin: update an existing ad
export async function PATCH(req: NextRequest) {
  const { supabase, user } = await getAuthedClient()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { id, created_at: _ca, ...payload } = body

  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const { data, error } = await supabase.from("ads").update(payload).eq("id", id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ad: data })
}

// DELETE /api/ads?id=xxx — admin: delete an ad
export async function DELETE(req: NextRequest) {
  const { supabase, user } = await getAuthedClient()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const id = req.nextUrl.searchParams.get("id")
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const { error } = await supabase.from("ads").delete().eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
