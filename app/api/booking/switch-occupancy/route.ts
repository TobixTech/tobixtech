import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { switchOccupancy } from "@/lib/merge-core"

// In-memory rate limiter: max 3 requests per booking code per 5 minutes
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000 // 5 minutes
const RATE_LIMIT_MAX = 3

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
 * POST /api/booking/switch-occupancy
 * Body: { code: string, newOccupancy: 1 | 2 | 3 | 4 }
 *
 * Lets a student change their booking from solo<->shared (or shared 2->3,
 * etc.) without leaving the booking page. The merge-core helper handles
 * the math (share_amount + outstanding_balance per slot, code suffix
 * reset, etc.) — we just enforce the listing-level occupancy_mode rules
 * here so a "shared only" listing cannot be flipped to solo.
 * 
 * Security:
 * - Rate limited to 3 requests per code per 5 minutes
 * - Validates that at least one slot in the booking has made a payment
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      code?: string
      newOccupancy?: number
    }
    const code = String(body.code ?? "").trim().toUpperCase()
    const newOccupancy = Math.round(Number(body.newOccupancy ?? 0))

    if (!code) return NextResponse.json({ ok: false, error: "code required" }, { status: 400 })
    
    // Rate limit check
    if (!checkRateLimit(code)) {
      return NextResponse.json(
        { ok: false, error: "rate_limited", message: "Too many requests. Please wait 5 minutes before trying again." },
        { status: 429 }
      )
    }
    if (newOccupancy < 1 || newOccupancy > 4) {
      return NextResponse.json({ ok: false, error: "newOccupancy must be 1..4" }, { status: 400 })
    }

    const db = createServiceClient()

    // Resolve to group code. Personal codes have the format "TBX-XXXXX-1"
    // (group code + "-" + single digit slot number). Group codes themselves
    // also contain a dash: "TBX-XXXXX". So only strip the trailing "-N" slot
    // suffix — never strip the first segment.
    const groupCode = /^(.+)-(\d+)$/.test(code) ? code.replace(/-\d+$/, "") : code
    const { data: group } = await db
      .from("booking_groups")
      .select("id, accommodation_id, max_occupants, status, merge_locked")
      .eq("group_code", groupCode)
      .maybeSingle()

    if (!group) return NextResponse.json({ ok: false, error: "booking_not_found" }, { status: 404 })
    if (group.merge_locked) {
      return NextResponse.json({ ok: false, error: "merge_locked" }, { status: 409 })
    }
    
    // Security: Verify that at least one slot in this booking has made a payment
    // This prevents random users from manipulating bookings they don't own
    const { data: paidSlots } = await db
      .from("agreement_codes")
      .select("id")
      .eq("group_id", group.id)
      .eq("payment_status", "paid")
      .limit(1)
    
    if (!paidSlots || paidSlots.length === 0) {
      return NextResponse.json(
        { ok: false, error: "payment_required", message: "You must complete at least one payment before changing occupancy." },
        { status: 403 }
      )
    }

    // Honour the listing-level occupancy_mode the admin set. SOLO listings
    // cannot be switched to shared; SHARED listings cannot be switched to
    // solo; "both" listings are fully flexible.
    const { data: listing } = await db
      .from("accommodations")
      .select("max_roommates, occupancy_mode")
      .eq("id", group.accommodation_id)
      .maybeSingle()

    if (!listing) {
      return NextResponse.json({ ok: false, error: "listing_not_found" }, { status: 404 })
    }

    const listingMaxOccupants = Math.max(1, Math.min(4, Number(listing.max_roommates ?? 1)))
    const mode: "solo" | "shared" | "both" =
      listing.occupancy_mode === "solo"
        ? "solo"
        : listing.occupancy_mode === "shared"
          ? "shared"
          : "both"

    if (mode === "solo" && newOccupancy !== 1) {
      return NextResponse.json(
        { ok: false, error: "this_listing_is_solo_only" },
        { status: 400 },
      )
    }
    if (mode === "shared" && newOccupancy < 2) {
      return NextResponse.json(
        { ok: false, error: "this_listing_requires_sharing" },
        { status: 400 },
      )
    }
    if (newOccupancy > listingMaxOccupants) {
      return NextResponse.json(
        { ok: false, error: `exceeds_listing_cap_${listingMaxOccupants}` },
        { status: 400 },
      )
    }

    const result = await switchOccupancy({
      db,
      groupId: group.id,
      newMaxOccupants: newOccupancy,
      listingMaxOccupants,
    })

    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.reason }, { status: 400 })
    }

    // ── Auto-list for roommate search when switching to shared ──────────────
    // When a user switches from solo (1) to shared (2+), we check if they have
    // an existing roommate_seekers entry linked to this booking. If not, we
    // create a placeholder entry so they appear in roommate search for this
    // accommodation. They can complete their profile later.
    if (newOccupancy >= 2 && group.max_occupants === 1) {
      // Get the first paid slot's info to pre-fill the seeker record
      const { data: paidSlot } = await db
        .from("agreement_codes")
        .select("id, slot_number, occupant_name, occupant_whatsapp, session_id")
        .eq("group_id", group.id)
        .eq("payment_status", "paid")
        .order("slot_number", { ascending: true })
        .limit(1)
        .maybeSingle()

      if (paidSlot) {
        // Check if already registered
        const { data: existingSeeker } = await db
          .from("roommate_seekers")
          .select("id")
          .eq("group_id", group.id)
          .maybeSingle()

        if (!existingSeeker) {
          // Get accommodation details
          const { data: accom } = await db
            .from("accommodations")
            .select("name")
            .eq("id", group.accommodation_id)
            .maybeSingle()

          // Create a seeker entry linked to this booking
          await db.from("roommate_seekers").insert({
            session_id: paidSlot.session_id ?? `booking-${group.id}`,
            group_id: group.id,
            slot_number: paidSlot.slot_number,
            accommodation_id: group.accommodation_id,
            accommodation_name: accom?.name ?? "Accommodation",
            full_name: paidSlot.occupant_name ?? "Student",
            whatsapp: paidSlot.occupant_whatsapp ?? "",
            status: "seeking",
            // These will be filled when user completes profile
            gender: "",
            level: "",
            faculty: "",
          })
        }
      }
    }

    return NextResponse.json({ 
      ok: true, 
      updates: result.updates,
      roommate_search_enabled: newOccupancy >= 2,
    })
  } catch (e) {
    console.error("[switch-occupancy] error:", e)
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 })
  }
}
