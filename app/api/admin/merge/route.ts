import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { executeMerge, pickSurvivor } from "@/lib/merge-core"

// Strip only a trailing "-N" slot suffix ("TBX-EWFDB-1" → "TBX-EWFDB").
// Never split on the first dash — group codes already contain one.
function toGroupCode(raw: string): string {
  const up = raw.trim().toUpperCase()
  return /^(.+)-(\d{1,2})$/.test(up) ? up.replace(/-\d{1,2}$/, "") : up
}

/**
 * GET  /api/admin/merge — list every pending/recent merge proposal
 * POST /api/admin/merge — admin force-merge two groups (bypasses student accept)
 *
 * NB: this route lives under /api/admin/* but does not gate on auth.
 * Pair it with your existing admin middleware/cookie-gate. For now we
 * trust the same admin login layer the rest of the dashboard uses.
 */

export async function GET() {
  try {
    const db = createServiceClient()
    const { data: proposals } = await db
      .from("merge_proposals")
      .select(
        `
        id, status, proposed_by, source_accepted, target_accepted,
        reasoning, notes, expires_at, executed_at, created_at,
        source_group:source_group_id ( id, group_code, total_price, current_occupants, status ),
        target_group:target_group_id ( id, group_code, total_price, current_occupants, status ),
        accommodation:accommodation_id ( id, name, max_roommates, occupancy_mode )
      `,
      )
      .order("created_at", { ascending: false })
      .limit(100)

    return NextResponse.json({ ok: true, proposals: proposals ?? [] })
  } catch (e) {
    console.error("[admin/merge GET] error:", e)
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      sourceGroupId?: string
      loserGroupId?: string
      survivorGroupId?: string
      sourceCode?: string
      targetCode?: string
    }

    const db = createServiceClient()

    // Accept either ids or codes — codes are easier from the admin UI.
    // When survivorGroupId is not explicitly provided, auto-pick via pickSurvivor().
    let survivorId = body.survivorGroupId ?? null
    let loserId = body.loserGroupId ?? null
    const autoPickSurvivor = !survivorId

    if ((!survivorId || !loserId) && body.sourceCode && body.targetCode) {
      const codeA = toGroupCode(body.sourceCode)
      const codeB = toGroupCode(body.targetCode)
      const [{ data: gA }, { data: gB }] = await Promise.all([
        db.from("booking_groups").select("id, group_code, status, current_occupants, created_at").eq("group_code", codeA).maybeSingle(),
        db.from("booking_groups").select("id, group_code, status, current_occupants, created_at").eq("group_code", codeB).maybeSingle(),
      ])
      if (!gA || !gB) {
        return NextResponse.json({ ok: false, error: "group_not_found" }, { status: 404 })
      }
      const picked = pickSurvivor(
        gA as Parameters<typeof pickSurvivor>[0],
        gB as Parameters<typeof pickSurvivor>[0],
      )
      survivorId = picked.survivor.id
      loserId = picked.loser.id
    } else if (survivorId && !loserId && body.sourceGroupId) {
      loserId = body.sourceGroupId
    }

    if (!survivorId || !loserId) {
      return NextResponse.json({ ok: false, error: "groups_required" }, { status: 400 })
    }

    const { data: survivor } = await db
      .from("booking_groups")
      .select("accommodation_id, group_code")
      .eq("id", survivorId)
      .maybeSingle()

    if (!survivor?.accommodation_id) {
      return NextResponse.json({ ok: false, error: "survivor_not_found" }, { status: 404 })
    }

    const { data: listing } = await db
      .from("accommodations")
      .select("max_roommates, occupancy_mode")
      .eq("id", survivor.accommodation_id)
      .maybeSingle()

    if (!listing || listing.occupancy_mode === "solo") {
      return NextResponse.json({ ok: false, error: "listing_not_mergeable" }, { status: 400 })
    }

    const result = await executeMerge({
      db,
      survivorGroupId: survivorId,
      loserGroupId: loserId,
      listingMaxOccupants: Math.max(1, Math.min(4, Number(listing.max_roommates ?? 2))),
      performedBy: "admin",
    })

    if (!result.ok) return NextResponse.json({ ok: false, error: result.reason }, { status: 400 })
    return NextResponse.json({
      ok: true,
      survivorCode: result.survivorCode,
      autoPickedSurvivor: autoPickSurvivor,
    })
  } catch (e) {
    console.error("[admin/merge POST] error:", e)
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 })
  }
}
