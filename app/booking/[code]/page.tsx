import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { verifiedBookingUser } from "@/lib/booking-owner"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import BookingStatusClient from "./booking-status-client"
import { BookingExtrasPanel } from "./booking-extras-panel"

export const dynamic = "force-dynamic"
export const revalidate = 0

type BookingGroup = {
  id: string
  group_code: string
  accommodation_id: string | null
  accommodation_name: string | null
  total_price: number
  max_occupants: number
  current_occupants: number
  status: "forming" | "complete" | "paid" | "cancelled" | "expired" | "merged"
  created_at: string
  expires_at: string
}

type Slot = {
  id: string
  code: string
  slot_number: number | null
  share_amount: number | null
  /** Sum of successful Paystack payments for this slot. */
  total_paid: number
  /** share_amount - total_paid; positive = student owes; negative = credit to refund manually. */
  outstanding_balance: number
  payment_status: "unpaid" | "paid" | "refunded" | null
  occupant_name: string | null
  occupant_whatsapp: string | null
  verified_by_name: string | null
  verification_image_url: string | null
  paid_at: string | null
}

type PaymentReceipt = {
  reference: string | null
  amount: number
  currency: string
  status: string
  paid_at: string | null
  rent_amount: number | null
  platform_fee_amount: number | null
  vat_amount: number | null
  processing_fee_amount: number | null
  lister_commission_amount: number | null
  lister_payout_amount: number | null
}

type Accommodation = {
  id: string
  name: string
  location: string
  type: string
  landlord_whatsapp: string | null
  image_url: string | null
  max_roommates: number
  occupancy_mode: "solo" | "shared" | "both"
}

/**
 * Determine if a code is a personal slot code vs a group code.
 *
 * Group codes:  TBX-XXXXX        (e.g. "TBX-EWFDB")
 * Slot codes:   TBX-XXXXX-N      (e.g. "TBX-EWFDB-2")
 *
 * The rule: if the last segment (after the final dash) is a small integer
 * (1-9 with nothing else), it's a slot suffix. We cannot just split on "-"
 * because group codes already contain a dash.
 */
function parseCode(input: string): { groupCode: string; slotNumber: number | null } {
  const normalized = input.trim().toUpperCase()
  // Match trailing "-N" where N is 1-9 digits only (slot suffix)
  const match = normalized.match(/^(.+)-(\d{1,2})$/)
  if (match) {
    // Confirm the base part looks like a valid group code (TBX-XXXXX pattern)
    // before treating the trailing number as a slot suffix.
    const base = match[1]
    const slot = parseInt(match[2], 10)
    if (/^TBX-[A-Z0-9]{4,6}$/.test(base) && slot >= 1 && slot <= 9) {
      return { groupCode: base, slotNumber: slot }
    }
  }
  return { groupCode: normalized, slotNumber: null }
}

/**
 * Look up a booking group by either:
 *   - a group code  ("TBX-EWFDB")
 *   - a slot code   ("TBX-EWFDB-2") — normalised to the group code
 *   - a legacy bare agreement_code that has no group_id yet
 */
async function lookupGroupUnchecked(input: string): Promise<BookingGroup | null> {
  const supabase = await createClient()
  const { groupCode, slotNumber: _slot } = parseCode(input)

  // 1. Try group_code direct match
  const { data } = await supabase
    .from("booking_groups")
    .select("*")
    .eq("group_code", groupCode)
    .maybeSingle()
  if (data) return data as BookingGroup

  // 2. Try the raw input as a personal agreement_code (covers merged students
  //    whose old code now lives as a slot code like "TBX-CGELW" in a merged group)
  const normalized = input.trim().toUpperCase()
  const { data: slot } = await supabase
    .from("agreement_codes")
    .select("group_id")
    .eq("code", normalized)
    .maybeSingle()
  if (slot?.group_id) {
    const { data: g } = await supabase
      .from("booking_groups")
      .select("*")
      .eq("id", slot.group_id)
      .maybeSingle()
    return (g as BookingGroup) ?? null
  }

  return null
}

async function lookupGroup(input: string): Promise<BookingGroup | null> {
  const group = await lookupGroupUnchecked(input)
  if (!group || group.max_occupants < 2) return group
  const db = createServiceClient()
  const { data: issued, error } = await db.from("verified_shared_booking_issuances")
    .select("requester_agreement,recipient_agreement").eq("group_id",group.id).maybeSingle()
  if (error) return null
  if (!issued) return group
  const user = await verifiedBookingUser()
  if (!user) return null
  const { data: ownSlot, error: slotError } = await db.from("agreement_codes").select("id")
    .in("id",[issued.requester_agreement,issued.recipient_agreement]).eq("group_id",group.id)
    .eq("auth_user_id",user.id).eq("code",input.trim().toUpperCase()).maybeSingle()
  return !slotError && ownSlot ? group : null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>
}): Promise<Metadata> {
  const { code } = await params
  const group = await lookupGroup(code)
  if (!group) {
    return { title: "Booking not found" }
  }
  return {
    title: `Booking ${group.group_code} — ${group.accommodation_name ?? "Accommodation"}`,
    description: `Live status for FUOYE accommodation booking ${group.group_code}.`,
    robots: { index: false, follow: false },
  }
}

export default async function BookingStatusPage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params
  const group = await lookupGroup(code)

  if (!group) {
    notFound()
  }

  const supabase = await createClient()

  const [{ data: slots }, { data: accommodation }, { data: botSetting }, { data: paymentReceipt }] = await Promise.all([
    supabase
      .from("agreement_codes")
      .select(
        "id, code, slot_number, share_amount, total_paid, outstanding_balance, payment_status, occupant_name, occupant_whatsapp, verified_by_name, verification_image_url, paid_at",
      )
      .eq("group_id", group.id)
      .order("slot_number", { ascending: true }),
    group.accommodation_id
      ? supabase
          .from("accommodations")
          .select("id, name, location, type, landlord_whatsapp, image_url, max_roommates, occupancy_mode")
          .eq("id", group.accommodation_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "tobix_bot_whatsapp")
      .maybeSingle(),
    supabase
      .from("booking_payments")
      .select("reference, amount, currency, status, paid_at, rent_amount, platform_fee_amount, vat_amount, processing_fee_amount, lister_commission_amount, lister_payout_amount")
      .eq("group_id", group.id)
      .in("status", ["paid", "successful", "completed"])
      .order("paid_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  // All payment nudges on this page route to the Tobix WhatsApp Agent Bot,
  // NOT the landlord. The number is stored in site_settings so the admin
  // can change it without a code deploy.
  const tobixBotWhatsapp: string = String(botSetting?.value ?? "2347038352887").replace(/[^\d]/g, "")

  // Which slot (if any) belongs to the person who typed the URL?
  // Use parseCode() so "TBX-EWFDB" is correctly treated as a group code
  // (no personal slot — group owner view) and "TBX-EWFDB-2" maps to slot 2.
  const enteredCode = code.trim().toUpperCase()
  const { slotNumber: personalSlotNumber } = parseCode(enteredCode)

  const slotList = ((slots as Slot[]) ?? [])

  // Pick the personal slot so the extras panel shows the right balance card.
  // If they entered the bare group code, check if that exact code matches a
  // personal agreement_code (e.g. solo student whose code IS the group code).
  const personalSlot: Slot | null = (() => {
    if (personalSlotNumber != null) {
      return slotList.find((s) => s.slot_number === personalSlotNumber) ?? null
    }
    // Bare group code entered — find the slot whose code exactly matches (solo)
    // or slot 1 if this is a solo/first-occupant booking.
    const exactMatch = slotList.find((s) => s.code === enteredCode)
    if (exactMatch) return exactMatch
    // If the visitor entered a legacy code that is now a merged slot code,
    // find by code match (the slot code may differ from group code after merge).
    const legacyMatch = slotList.find((s) => s.code === enteredCode)
    return legacyMatch ?? null
  })()

  // Effective listing constraints. Legacy listings without occupancy_mode
  // default to 'both' so existing bookings keep working.
  const listingMaxRoommates = Math.max(
    1,
    Math.min(4, Number(accommodation?.max_roommates ?? group.max_occupants ?? 1)),
  )
  const occupancyMode: "solo" | "shared" | "both" =
    accommodation?.occupancy_mode === "solo"
      ? "solo"
      : accommodation?.occupancy_mode === "shared"
        ? "shared"
        : "both"

  // If the student entered their old personal code and the group code is
  // different, they were absorbed into a merge — show them a clear notice.
  const { groupCode: parsedGroupCode } = parseCode(enteredCode)
  const wasMerged = parsedGroupCode !== group.group_code

  return (
    <>
      <BookingStatusClient
        initialGroup={group}
        initialSlots={slotList}
        accommodation={accommodation as Accommodation | null}
        enteredCode={enteredCode}
        personalSlotNumber={personalSlotNumber}
        tobixBotWhatsapp={tobixBotWhatsapp}
        mergedFromCode={wasMerged ? parsedGroupCode : undefined}
        paymentReceipt={(paymentReceipt as PaymentReceipt | null) ?? null}
      />
      <BookingExtrasPanel
        groupId={group.id}
        groupCode={group.group_code}
        groupMaxOccupants={group.max_occupants}
        groupCurrentOccupants={group.current_occupants}
        groupTotalPrice={group.total_price}
        listingMaxRoommates={listingMaxRoommates}
        occupancyMode={occupancyMode}
        personalSlot={personalSlot}
        allSlots={slotList}
        tobixBotWhatsapp={tobixBotWhatsapp}
        accommodationId={group.accommodation_id ?? ""}
      />
    </>
  )
}
