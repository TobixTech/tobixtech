import { calculateSharedPricing, calculatePricing, formatNaira, getActiveFeeSettings, type PricingBreakdown } from "@/lib/payment-pricing"
import { createServiceClient } from "@/lib/supabase/service"

export type AgreementPaymentBreakdown = PricingBreakdown & {
  code: string
  accommodation: string
  paymentStatus: string
  isShared: boolean
  occupants: number
  maxOccupants: number
  roommateShare: number
}

export async function getAgreementPaymentBreakdown(code: string): Promise<AgreementPaymentBreakdown | null> {
  const db = createServiceClient()
  const { data: agreement } = await db.from("agreement_codes").select("code, group_id, slot_number, share_amount, agreed_price, negotiated_price, payment_status, accommodation_name, accommodation_id").or(`code.eq.${code},legacy_code.eq.${code}`).maybeSingle()
  if (!agreement) return null

  const { data: group } = agreement.group_id
    ? await db.from("booking_groups").select("total_price, max_occupants, current_occupants, accommodation_name").eq("id", agreement.group_id).maybeSingle()
    : { data: null }
  const rentAmount = Number(agreement.share_amount ?? agreement.agreed_price ?? agreement.negotiated_price ?? group?.total_price ?? 0)
  if (!rentAmount) return null
  const maxOccupants = Number(group?.max_occupants ?? 1)
  const isShared = maxOccupants > 1
  const [{ data: accommodation }, settings] = await Promise.all([
    agreement.accommodation_id
      ? db.from("accommodations").select("lister_commission_amount").eq("id", agreement.accommodation_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    getActiveFeeSettings(),
  ])
  const pricing = isShared && group
    ? calculateSharedPricing({
        rentAmount: Number(group.total_price ?? agreement.negotiated_price ?? rentAmount),
        listerCommissionAmount: accommodation?.lister_commission_amount,
        settings,
        occupantCount: maxOccupants,
        slotNumber: Number(agreement.slot_number ?? 1),
      })
    : calculatePricing({ rentAmount, listerCommissionAmount: accommodation?.lister_commission_amount, settings })
  return { ...pricing, code: agreement.code, accommodation: group?.accommodation_name ?? agreement.accommodation_name ?? "Your accommodation", paymentStatus: agreement.payment_status ?? "unpaid", isShared, occupants: Number(group?.current_occupants ?? 1), maxOccupants, roommateShare: pricing.totalAmount }
}

export function formatAgreementPaymentBreakdown(breakdown: AgreementPaymentBreakdown): string {
  const lines = [
    `Rent: ${formatNaira(breakdown.rentAmount)}`,
    `Platform fee: ${formatNaira(breakdown.platformFee)}`,
    `VAT: ${formatNaira(breakdown.vat)}`,
    `Processing fee: ${formatNaira(breakdown.processingFee)}`,
    `Total payable: *${formatNaira(breakdown.totalAmount)}*`,
  ]
  if (breakdown.isShared) lines.push(`Your roommate share: *${formatNaira(breakdown.roommateShare)}* (${breakdown.occupants}/${breakdown.maxOccupants} occupants)`)
  return lines.join("\n")
}
