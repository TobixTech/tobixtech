import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { ownsPaidBookingSlot, verifiedBookingUser } from "@/lib/booking-owner"
import { verifyAdminSession } from "@/lib/admin-auth"
import { sendRoommateMatch } from "@/lib/email"

// In-memory rate limiter: max 5 proposals per source code per hour
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000 // 1 hour
const RATE_LIMIT_MAX = 5

function checkRateLimit(code: string): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(code)
  
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(code, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return true
  }
  
  if (entry.count >= RATE_LIMIT_MAX) {
    return false
  }
  
  entry.count++
  return true
}

/**
 * POST /api/booking/merge-propose
 * Body: { sourceCode: "TBX4K6", targetCode: "TBX9PQ", proposedBy?: "ai"|"student" }
 *
 * Creates a merge_proposals row in 'pending' state. The other party
 * sees it on their booking page and must accept before the merge runs.
 * Same pair can only have one open proposal thanks to the unique
 * partial index on (LEAST, GREATEST) where status IN pending/half-accepted.
 * 
 * Security:
 * - Rate limited to 5 proposals per source code per hour
 * - Requires at least one paid slot in the source booking
 * - Cooldown of 24 hours after a rejected proposal to same target
 */
export async function POST(req: NextRequest) {
  try {
    if (req.headers.get("origin") !== req.nextUrl.origin)
      return NextResponse.json({ ok: false, error: "booking_access_required" }, { status: 403 })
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
    const adminMode = body.proposedBy === "admin"
    const viewer = adminMode ? null : await verifiedBookingUser()
    if (adminMode ? !(await verifyAdminSession()).valid : !viewer)
      return NextResponse.json({ ok: false, error: "booking_access_required" }, { status: 403 })
    const proposedBy = adminMode ? "admin" : "student"
    
    // Rate limit check (skip for admin)
    if (proposedBy !== "admin" && !checkRateLimit(sourceRaw)) {
      return NextResponse.json(
        { ok: false, error: "rate_limited", message: "Too many proposals. Please wait before trying again." },
        { status: 429 }
      )
    }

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
    if (!source || (viewer && !await ownsPaidBookingSlot(db, viewer.id, source.id)))
      return NextResponse.json({ ok: false, error: "booking_access_required" }, { status: 403 })
    if (!target) return NextResponse.json({ ok: false, error: "group_not_found" }, { status: 404 })
    if (source.accommodation_id !== target.accommodation_id) {
      return NextResponse.json({ ok: false, error: "different_listings" }, { status: 400 })
    }
    if (source.merge_locked || target.merge_locked) {
      return NextResponse.json({ ok: false, error: "merge_locked" }, { status: 409 })
    }
    
    if (proposedBy === "student") {
      // Check for recent rejected proposals to this same target (24hr cooldown)
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      const { data: recentRejected } = await db
        .from("merge_proposals")
        .select("id")
        .eq("source_group_id", source.id)
        .eq("target_group_id", target.id)
        .eq("status", "rejected")
        .gte("updated_at", oneDayAgo)
        .limit(1)
      
      if (recentRejected && recentRejected.length > 0) {
        return NextResponse.json(
          { ok: false, error: "proposal_cooldown", message: "Your last proposal to this booking was rejected. Please wait 24 hours." },
          { status: 429 }
        )
      }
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

    // Send email notification to target booking occupants
    const { data: targetSlots } = await db
      .from("agreement_codes")
      .select("occupant_email, occupant_name, code")
      .eq("group_id", target.id)
      .eq("payment_status", "paid")

    const { data: sourceSlot } = await db
      .from("agreement_codes")
      .select("occupant_name")
      .eq("group_id", source.id)
      .eq("payment_status", "paid")
      .limit(1)
      .maybeSingle()

    const { data: accom } = await db
      .from("accommodations")
      .select("name")
      .eq("id", source.accommodation_id)
      .maybeSingle()

    // Send email to each target occupant with email
    if (targetSlots && sourceSlot) {
      for (const slot of targetSlots) {
        if (slot.occupant_email) {
          await sendRoommateMatch(slot.occupant_email, {
            name: slot.occupant_name ?? "Student",
            matchName: sourceSlot.occupant_name ?? "A student",
            accommodationName: accom?.name ?? "your accommodation",
            bookingUrl: `https://tobixfuoye.com.ng/booking/${slot.code}`,
          })
        }
      }
    }

    return NextResponse.json({ ok: true, proposalId: data?.id })
  } catch (e) {
    console.error("[merge-propose] error:", e)
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 })
  }
}
