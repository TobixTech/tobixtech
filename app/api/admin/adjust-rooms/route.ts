import { type NextRequest, NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

/**
 * Admin-only: directly adjust accommodations.rooms_available.
 *
 * Accepts EITHER:
 *   { accommodationId, delta: -1 | 1 | -2 | ... }  -> increment/decrement
 *   { accommodationId, value: 3 }                  -> set absolute value
 *
 * Use cases:
 *  - A room was physically taken offline (damage, landlord issue, real-world conflict)
 *  - Manual correction after a refund, a cancelled booking, or a staff inspection failure
 *  - Admin wants to increase rooms because landlord added a new unit
 *
 * Auto-flips is_available based on the resulting count (0 -> unavailable, >0 -> available).
 */

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

async function isAdmin(): Promise<boolean> {
  const db = await createServerSupabase()
  const {
    data: { user },
  } = await db.auth.getUser()
  return !!user
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const accommodationId = typeof body?.accommodationId === "string" ? body.accommodationId : null
  const delta = Number.isFinite(body?.delta) ? Number(body.delta) : null
  const value = Number.isFinite(body?.value) ? Number(body.value) : null

  if (!accommodationId) return NextResponse.json({ error: "accommodationId required" }, { status: 400 })
  if (delta === null && value === null) {
    return NextResponse.json({ error: "Provide either 'delta' or 'value'" }, { status: 400 })
  }

  const db = await createServerSupabase()

  const { data: listing, error: fetchErr } = await db
    .from("accommodations")
    .select("rooms_available")
    .eq("id", accommodationId)
    .maybeSingle()
  if (fetchErr || !listing) return NextResponse.json({ error: "accommodation not found" }, { status: 404 })

  const current = listing.rooms_available ?? 0
  const raw = value !== null ? value : current + (delta ?? 0)
  const next = Math.max(0, Math.floor(raw))

  const { error: upErr } = await db
    .from("accommodations")
    .update({
      rooms_available: next,
      is_available: next > 0,
    })
    .eq("id", accommodationId)
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 })

  return NextResponse.json({ ok: true, rooms_available: next, is_available: next > 0 })
}
