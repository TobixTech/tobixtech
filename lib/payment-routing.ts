import { createServiceClient } from "@/lib/supabase/service"
import { applyAuthoritativeTotal, calculatePricing, getActiveFeeSettings, type PricingBreakdown } from "@/lib/payment-pricing"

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
  agreedTotal?: number | null
  pricingOverride?: PricingBreakdown
}): Promise<PaymentRoute> {
  const db = createServiceClient()
  const [{ data: accommodation }, settings] = await Promise.all([
    db.from("accommodations").select("payment_provider_override, payment_bank_account_id").eq("id", input.accommodationId).maybeSingle(),
    getActiveFeeSettings(),
  ])

  const pricing = input.pricingOverride ?? applyAuthoritativeTotal(
    calculatePricing({ rentAmount: input.rentAmount, listerCommissionAmount: input.listerCommissionAmount, settings }),
    input.agreedTotal,
  )
  const override = String(accommodation?.payment_provider_override ?? "auto").toLowerCase().replace(/[-_ ]/g, "")
  const isHighValue = pricing.totalAmount > KORAPAY_AUTO_LIMIT
  const provider: PaymentProvider = override === "korapay"
    ? "korapay"
    : override === "bank" || override === "banktransfer"
      ? "bank_transfer"
      : isHighValue
        ? "bank_transfer"
        : "korapay"
  const reason = override === "korapay"
    ? "Accommodation override"
    : override === "bank" || override === "banktransfer"
      ? "Accommodation bank-transfer override"
      : isHighValue
        ? `Total is above the automatic Korapay limit of ₦${KORAPAY_AUTO_LIMIT.toLocaleString()}`
        : "Total is within the automatic Korapay limit"

  let bankAccount = null
  if (provider === "bank_transfer") {
    const assignedAccountId = accommodation?.payment_bank_account_id ?? null
    const assignedQuery = assignedAccountId
      ? db.from("payment_bank_accounts").select("id,label,bank_name,account_name,account_number").eq("id", assignedAccountId).eq("is_active", true).maybeSingle()
      : Promise.resolve({ data: null, error: null })
    const { data: assignedAccount } = await assignedQuery
    if (assignedAccount) {
      bankAccount = assignedAccount
    } else {
      const { data: fallbackAccount } = await db
        .from("payment_bank_accounts")
        .select("id,label,bank_name,account_name,account_number")
        .eq("is_active", true)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle()
      if (!fallbackAccount) throw new Error("No active bank account is configured for high-value payments")
      bankAccount = fallbackAccount
    }
  }
  return { provider, reason, pricing, bankAccount }
}
