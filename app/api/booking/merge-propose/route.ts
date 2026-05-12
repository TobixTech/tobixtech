import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * POST /api/booking/merge-propose
 * Body: { sourceCode: "TBX4K6", targetCode: "TBX9PQ", proposedBy?: "ai"|"student" }
 *
 * Creates a merge_proposals row in 'pending' state. The other party
 * sees it on their booking page and must accept before the merge runs.
 * Same pair can only have one open proposal thanks to the unique
 * partial index on (LEAST, GREATEST) where status IN pending/half-accepted.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      sourceCode?: string
      targetCode?: string
      proposedBy?: "ai" | "student" | "admin"
    }
    const sourceRaw = String(body.sourceCode ?? "").trim().toUpperCase()
    const targetRaw = String(body.targetCode ?? "").trim().toUpperCase()
    if (!sourceRaw || !targetRaw) {
      return NextResponse.json({ ok: false, error: "codes required" }, { status: 400 })
    }
    const proposedBy = body.proposedBy === "admin" ? "admin" : body.proposedBy === "ai" ? "ai" : "student"

    // Group codes are "TBX-XXXXX"; personal codes add a slot suffix "TBX-XXXXX-1".
    // Only strip the trailing "-N" digit — never the first dash segment.
    const stripSlot = (c: string) => (/^(.+)-(\d+)$/.test(c) ? c.replace(/-\d+$/, "") : c)
    const sourceGroupCode = stripSlot(sourceRaw)
    const targetGroupCode = stripSlot(targetRaw)
    if (sourceGroupCode === targetGroupCode) {
      return NextResponse.json({ ok: false, error: "same_group" }, { status: 400 })
    }

    const db = createServiceClient()
    const [{ data: source }, { data: target }] = await Promise.all([
      db.from("booking_groups").select("id, accommodation_id, merge_locked").eq("group_code", sourceGroupCode).maybeSingle(),
      db.from("booking_groups").select("id, accommodation_id, merge_locked").eq("group_code", targetGroupCode).maybeSingle(),
    ])
    if (!source || !target) return NextResponse.json({ ok: false, error: "group_not_found" }, { status: 404 })
    if (source.accommodation_id !== target.accommodation_id) {
      return NextResponse.json({ ok: false, error: "different_listings" }, { status: 400 })
    }
    if (source.merge_locked || target.merge_locked) {
      return NextResponse.json({ ok: false, error: "merge_locked" }, { status: 409 })
    }

    const { data, error } = await db
      .from("merge_proposals")
      .insert({
        accommodation_id: source.accommodation_id,
        source_group_id: source.id,
        target_group_id: target.id,
        proposed_by: proposedBy,
        status: "pending",
      })
      .select("id")
      .maybeSingle()

    if (error) {
      // Unique-index violation = there's already an open proposal for this pair.
      if (error.code === "23505") {
        return NextResponse.json({ ok: false, error: "proposal_already_exists" }, { status: 409 })
      }
      throw error
    }

    return NextResponse.json({ ok: true, proposalId: data?.id })
  } catch (e) {
    console.error("[merge-propose] error:", e)
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 })
  }
}
