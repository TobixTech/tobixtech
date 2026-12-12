import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"

type DB = ReturnType<typeof createServiceClient>
const settled = ["paid", "success", "successful", "completed", "released"]

export async function readHousingReceipt(db: DB, ownerId: string, agreementId: string, paymentId?: string) {
  const forOccupant = () => db.from("booking_payments").select(
    "id,agreement_code_id,person_code,amount,currency,status,paid_at,verified_at,created_at,reference:paystack_reference,rent_amount,platform_fee_amount:platform_fee,processing_fee_amount:processing_fee,vat_amount,agreement_codes!inner(id,auth_user_id,code,accommodation_name,payment_status,slot_number)"
  ).eq("agreement_code_id", agreementId).eq("agreement_codes.auth_user_id", ownerId)
  const latest = async (query: ReturnType<typeof forOccupant>) => {
    const { data, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle()
    if (error) throw error
    return data
  }
  const data = paymentId ? await latest(forOccupant().eq("id", paymentId)) :
    await latest(forOccupant().eq("agreement_codes.payment_status", "paid").in("status", settled)) ?? await latest(forOccupant())
  if (!data) return null
  const agreement = Array.isArray(data.agreement_codes) ? data.agreement_codes[0] : data.agreement_codes
  if (!agreement || agreement.auth_user_id !== ownerId || agreement.id !== agreementId ||
      data.agreement_code_id !== agreementId || data.person_code !== agreement.code || (paymentId && data.id !== paymentId)) return null
  const confirmed = agreement.payment_status === "paid" && settled.includes(data.status) &&
    data.currency === "NGN" && Number.isSafeInteger(data.amount) && data.amount > 0 &&
    [data.paid_at, data.verified_at].some(stamp => stamp && Number.isFinite(Date.parse(stamp)))
  const reversed = agreement.payment_status === "refunded" || data.status === "refunded"
  const room = Number.isSafeInteger(agreement.slot_number) && agreement.slot_number > 0 ? `Booking slot ${agreement.slot_number}` : null
  return { id: data.id, agreementId, bookingCode: agreement.code, hostel: agreement.accommodation_name, room,
    status: confirmed ? "paid" : reversed ? "refunded" : settled.includes(data.status) ? "verifying" : data.status,
    amount: data.amount, currency: data.currency, reference: data.reference, created_at: data.created_at,
    paid_at: data.paid_at, verified_at: data.verified_at, rent_amount: data.rent_amount,
    platform_fee_amount: data.platform_fee_amount, processing_fee_amount: data.processing_fee_amount, vat_amount: data.vat_amount }
}

export type HousingReceiptRecord = NonNullable<Awaited<ReturnType<typeof readHousingReceipt>>>
