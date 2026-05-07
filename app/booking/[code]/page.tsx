import { createClient } from "@/lib/supabase/server"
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
  status: "forming" | "complete" | "paid" | "cancelled" | "expired"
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
 * Look up a booking group by either:
 *   - a group code ("TBX4K9")
 *   - a person code ("TBX4K9-1") — normalized to the group code
 */
async function lookupGroup(input: string): Promise<BookingGroup | null> {
  const supabase = await createClient()
  const normalized = input.trim().toUpperCase()
  const groupCode = normalized.includes("-") ? normalized.split("-")[0] : normalized

  const { data } = await supabase
    .from("booking_groups")
    .select("*")
    .eq("group_code", groupCode)
    .maybeSingle()

  if (data) return data as BookingGroup

  // Fallback: maybe a legacy agreement_code that never got its group_id backfilled
  const { data: legacy } = await supabase
    .from("agreement_codes")
    .select("group_id")
    .eq("code", normalized)
    .maybeSingle()

  if (legacy?.group_id) {
    const { data: g } = await supabase
      .from("booking_groups")
      .select("*")
      .eq("id", legacy.group_id)
      .maybeSingle()
    return (g as BookingGroup) ?? null
  }

  return null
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

  const [{ data: slots }, { data: accommodation }, { data: botSetting }] = await Promise.all([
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
  ])

  // All payment nudges on this page route to the Tobix WhatsApp Agent Bot,
  // NOT the landlord. The number is stored in site_settings so the admin
  // can change it without a code deploy.
  const tobixBotWhatsapp: string = String(botSetting?.value ?? "2347038352887").replace(/[^\d]/g, "")

  // Which slot (if any) belongs to the person who typed the URL?
  // If they entered a person code like "TBX4K9-2" we highlight slot 2.
  // If they entered the bare group code we treat it as a group-owner view.
  const enteredCode = code.trim().toUpperCase()
  const personalSlotNumber = enteredCode.includes("-")
    ? Number.parseInt(enteredCode.split("-")[1] ?? "", 10) || null
    : null

  // Pick the personal slot (if any) so the extras panel can show
  // the right balance card for the current visitor.
  const slotList = ((slots as Slot[]) ?? [])
  const personalSlot =
    personalSlotNumber != null
      ? slotList.find((s) => s.slot_number === personalSlotNumber) ?? null
      : null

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

  return (
    <>
      <BookingStatusClient
        initialGroup={group}
        initialSlots={slotList}
        accommodation={accommodation as Accommodation | null}
        enteredCode={enteredCode}
        personalSlotNumber={personalSlotNumber}
        tobixBotWhatsapp={tobixBotWhatsapp}
      />
      <BookingExtrasPanel
        groupCode={group.group_code}
        groupMaxOccupants={group.max_occupants}
        groupCurrentOccupants={group.current_occupants}
        groupTotalPrice={group.total_price}
        listingMaxRoommates={listingMaxRoommates}
        occupancyMode={occupancyMode}
        personalSlot={personalSlot}
        tobixBotWhatsapp={tobixBotWhatsapp}
      />
    </>
  )
}
