import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { ownsPaidBookingSlot, verifiedBookingUser } from "@/lib/booking-owner"
import { verifyAdminSession } from "@/lib/admin-auth"
import { scoreMergeCompatibility, type BookingGroup } from "@/lib/merge-core"

// In-memory rate limiter: max 10 requests per code per 10 minutes
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000 // 10 minutes
const RATE_LIMIT_MAX = 10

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
 * GET /api/booking/merge-suggestions?code=TBX4K6
 *
 * Returns AI-style merge suggestions for the given booking group:
 * other groups on the same listing whose combined occupancy fits and
 * whose price/status are compatible. Sorted by score desc.
 *
 * Used by:
 *   - the booking page ("Find a roommate" panel)
 *   - the admin Pending Merges view (with admin=true to bypass the score
 *     threshold and surface every candidate)
 * 
 * Security:
 * - Rate limited to 10 requests per code per 10 minutes
 * - Admin mode bypasses rate limit
 */
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const rawCode = String(url.searchParams.get("code") ?? "").trim().toUpperCase()
    const adminMode = url.searchParams.get("admin") === "1"
    const viewer = adminMode ? null : await verifiedBookingUser()
    if (adminMode ? !(await verifyAdminSession()).valid : !viewer)
      return NextResponse.json({ ok: false, error: "booking_access_required" }, { status: 403 })
    if (!rawCode) {
      return NextResponse.json({ ok: false, error: "code required" }, { status: 400 })
    }
    
    // Rate limit check (skip for admin mode)
    if (!adminMode && !checkRateLimit(rawCode)) {
      return NextResponse.json(
        { ok: false, error: "rate_limited" },
        { status: 429 }
      )
    }

    // Strip only a trailing "-N" slot suffix (e.g. "TBX-EWFDB-1" → "TBX-EWFDB").
    // Group codes themselves contain a dash ("TBX-EWFDB") so we must NOT split
    // on the first "-" — only remove the trailing digit segment if present.
    const groupCode = /^(.+)-(\d+)$/.test(rawCode) ? rawCode.replace(/-\d+$/, "") : rawCode
    const db = createServiceClient()

    const { data: source } = await db
      .from("booking_groups")
      .select(
        "id, group_code, accommodation_id, total_price, max_occupants, current_occupants, status, merge_locked",
      )
      .eq("group_code", groupCode)
      .maybeSingle()

    if (!source || (viewer && !await ownsPaidBookingSlot(db, viewer.id, source.id))) {
      return NextResponse.json({ ok: false, error: "booking_access_required" }, { status: 403 })
    }
    if (!source.accommodation_id) {
      return NextResponse.json({ ok: true, suggestions: [] })
    }

    const { data: listing } = await db
      .from("accommodations")
      .select("name, max_roommates, occupancy_mode")
      .eq("id", source.accommodation_id)
      .maybeSingle()

    // Solo-only listings can never merge — short-circuit here.
    if (!listing || listing.occupancy_mode === "solo") {
      return NextResponse.json({ ok: true, suggestions: [] })
    }

    const listingMaxOccupants = Math.max(1, Math.min(4, Number(listing.max_roommates ?? 2)))

    const { data: candidates } = await db
      .from("booking_groups")
      .select(
        "id, group_code, accommodation_id, total_price, max_occupants, current_occupants, status, merge_locked",
      )
      .eq("accommodation_id", source.accommodation_id)
      .neq("id", source.id)
      .in("status", ["forming", "complete", "paid"])

    const suggestions = (candidates ?? [])
      .map((target) => {
        const scoring = scoreMergeCompatibility({
          source: source as BookingGroup,
          target: target as BookingGroup,
          listingMaxOccupants,
        })
        return {
          target_group_id: target.id,
          target_group_code: target.group_code,
          target_status: target.status,
          target_total_price: target.total_price,
          target_occupants: target.current_occupants,
          combined_occupants: source.current_occupants + target.current_occupants,
          score: scoring.score,
          reasons: scoring.reasons,
        }
      })
      .filter((s) => (adminMode ? true : s.score >= 40))
      .sort((a, b) => b.score - a.score)

    return NextResponse.json({
      ok: true,
      source: {
        group_code: source.group_code,
        total_price: source.total_price,
        current_occupants: source.current_occupants,
      },
      listing: { name: listing.name, max_roommates: listingMaxOccupants },
      suggestions,
    }, { headers: { "Cache-Control": "private, no-store" } })
  } catch (e) {
    console.error("[merge-suggestions] error:", e)
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 })
  }
}
