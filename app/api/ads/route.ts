import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Helper — returns authed server client and checks session
async function getAuthedClient() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

// GET /api/ads — public: returns only active ads (no auth required)
export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const target = req.nextUrl.searchParams.get("target")?.trim() || "all"
  const variant = req.nextUrl.searchParams.get("variant")?.trim()
  const now = new Date().toISOString()
  let query = supabase
    .from("ads")
    .select("*")
    .eq("is_active", true)
    .or(`page_target.eq.all,page_target.eq.${target}`)
    // Placement is an admin display rule, not an eligibility filter. A card,
    // banner, or interstitial must still be returned for its selected page.
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order("priority", { ascending: false })
  if (variant) query = query.eq("variant", variant)
  const { data, error } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ads: data ?? [] })
}

// POST /api/ads — admin: create a new ad
export async function POST(req: NextRequest) {
  const { supabase, user } = await getAuthedClient()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { id: _id, created_at: _ca, ...rawPayload } = body
  const payload = {
    ...rawPayload,
    placement: rawPayload.placement || "inline",
    page_target: rawPayload.page_target || "all",
    frequency: Math.max(0, Number(rawPayload.frequency ?? 0)),
    interstitial_delay_seconds: Math.max(0, Number(rawPayload.interstitial_delay_seconds ?? 0)),
    max_impressions_per_session: Math.max(0, Number(rawPayload.max_impressions_per_session ?? 0)),
  }

  const { data, error } = await supabase.from("ads").insert(payload).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ad: data })
}

// PATCH /api/ads — admin: update an existing ad
export async function PATCH(req: NextRequest) {
  const { supabase, user } = await getAuthedClient()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { id, created_at: _ca, ...rawPayload } = body

  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const payload = {
    ...rawPayload,
    ...(rawPayload.placement !== undefined ? { placement: rawPayload.placement || "inline" } : {}),
    ...(rawPayload.page_target !== undefined ? { page_target: rawPayload.page_target || "all" } : {}),
    ...(rawPayload.frequency !== undefined ? { frequency: Math.max(0, Number(rawPayload.frequency)) } : {}),
    ...(rawPayload.interstitial_delay_seconds !== undefined ? { interstitial_delay_seconds: Math.max(0, Number(rawPayload.interstitial_delay_seconds)) } : {}),
    ...(rawPayload.max_impressions_per_session !== undefined ? { max_impressions_per_session: Math.max(0, Number(rawPayload.max_impressions_per_session)) } : {}),
  }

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
