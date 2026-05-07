import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { executeMerge } from "@/lib/merge-core"

/**
 * POST /api/booking/merge-accept
 * Body: { proposalId: string, side: "source"|"target" }
 *
 * Marks one side's acceptance on a merge_proposals row. When BOTH sides
 * have accepted, the merge runs immediately via executeMerge() and the
 * proposal flips to status='executed'.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      proposalId?: string
      side?: "source" | "target"
    }
    const proposalId = String(body.proposalId ?? "").trim()
    const side = body.side === "source" || body.side === "target" ? body.side : null
    if (!proposalId || !side) {
      return NextResponse.json({ ok: false, error: "proposalId + side required" }, { status: 400 })
    }

    const db = createServiceClient()
    const { data: proposal } = await db
      .from("merge_proposals")
      .select("*")
      .eq("id", proposalId)
      .maybeSingle()

    if (!proposal) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 })
    if (proposal.status === "executed" || proposal.status === "cancelled" || proposal.status === "expired") {
      return NextResponse.json({ ok: false, error: `proposal_${proposal.status}` }, { status: 409 })
    }

    const sourceAccepted = side === "source" ? true : proposal.source_accepted
    const targetAccepted = side === "target" ? true : proposal.target_accepted
    const bothAccepted = sourceAccepted && targetAccepted

    const newStatus = bothAccepted
      ? "accepted"
      : sourceAccepted
        ? "accepted_by_source"
        : "accepted_by_target"

    await db
      .from("merge_proposals")
      .update({
        source_accepted: sourceAccepted,
        target_accepted: targetAccepted,
        status: newStatus,
      })
      .eq("id", proposalId)

    if (bothAccepted) {
      // Resolve listing cap, then run the merge
      const { data: listing } = await db
        .from("accommodations")
        .select("max_roommates, occupancy_mode")
        .eq("id", proposal.accommodation_id)
        .maybeSingle()

      if (!listing || listing.occupancy_mode === "solo") {
        return NextResponse.json({ ok: false, error: "listing_not_mergeable" }, { status: 400 })
      }

      const result = await executeMerge({
        db,
        // Survivor = the one with the higher slot count (or fall back to source).
        survivorGroupId: proposal.source_group_id,
        loserGroupId: proposal.target_group_id,
        listingMaxOccupants: Math.max(1, Math.min(4, Number(listing.max_roommates ?? 2))),
        performedBy: "student",
      })

      if (!result.ok) {
        return NextResponse.json({ ok: false, error: result.reason }, { status: 400 })
      }

      await db
        .from("merge_proposals")
        .update({ status: "executed", executed_at: new Date().toISOString() })
        .eq("id", proposalId)

      return NextResponse.json({ ok: true, executed: true })
    }

    return NextResponse.json({ ok: true, executed: false, status: newStatus })
  } catch (e) {
    console.error("[merge-accept] error:", e)
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 })
  }
}
