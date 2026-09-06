import { createServiceClient } from "@/lib/supabase/service"
import { calculatePricing, getActiveFeeSettings, type PricingBreakdown } from "@/lib/payment-pricing"

export const KORAPAY_AUTO_LIMIT = 200_000
export type PaymentProvider = "korapay" | "bank_transfer"

export type PaymentRoute = {
  provider: PaymentProvider
  reason: string
  pricing: PricingBreakdown
  bankAccount: { id: string; label: string; bank_name: string; account_name: string; account_number: string } | null
}

export async function resolvePaymentRoute(input: {
  accommodationId: string
  rentAmount: number
  isShared: boolean
  listerCommissionAmount?: number | null
}): Promise<PaymentRoute> {
  const db = createServiceClient()
  const [{ data: accommodation, error: accommodationError }, settings] = await Promise.all([
    db.from("accommodations").select("payment_provider_override, payment_bank_account_id").eq("id", input.accommodationId).single(),
    getActiveFeeSettings(),
  ])
  if (accommodationError || !accommodation) throw new Error("Accommodation payment settings could not be loaded")

  const pricing = calculatePricing({ rentAmount: input.rentAmount, listerCommissionAmount: input.listerCommissionAmount, settings })
  const override = accommodation.payment_provider_override as "auto" | "korapay" | "bank"
  const provider = override === "korapay"
    ? "korapay"
    : override === "bank"
      ? "bank_transfer"
      : pricing.totalAmount <= KORAPAY_AUTO_LIMIT || input.isShared
        ? "korapay"
        : "bank_transfer"
  const reason = override === "korapay"
    ? "Accommodation override"
    : override === "bank"
      ? "Accommodation override"
      : input.isShared
        ? "Shared-room payments use Korapay"
        : pricing.totalAmount <= KORAPAY_AUTO_LIMIT
          ? `Total is at or below ₦${KORAPAY_AUTO_LIMIT.toLocaleString()}`
          : "Total is above the automatic Korapay limit"

  let bankAccount = null
  if (provider === "bank_transfer") {
    const query = accommodation.payment_bank_account_id
      ? db.from("payment_bank_accounts").select("id,label,bank_name,account_name,account_number").eq("id", accommodation.payment_bank_account_id).eq("is_active", true).maybeSingle()
      : db.from("payment_bank_accounts").select("id,label,bank_name,account_name,account_number").eq("is_active", true).order("created_at", { ascending: true }).limit(1).maybeSingle()
    const { data } = await query
    if (!data) throw new Error("No active bank account is configured for this accommodation")
    bankAccount = data
  }
  return { provider, reason, pricing, bankAccount }
}
