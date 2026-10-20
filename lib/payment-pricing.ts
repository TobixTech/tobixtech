import { createServiceClient } from "@/lib/supabase/service"

export type PricingInput = {
  rentAmount: number
  listerCommissionAmount?: number | null
  settings?: FeeSettings
}

export type FeeSettings = {
  platform_fee_amount: number
  vat_rate_basis_points: number
  processing_fee_amount: number
  currency: string
}

export type PricingBreakdown = {
  currency: string
  rentAmount: number
  platformFee: number
  vat: number
  processingFee: number
  totalAmount: number
  listerCommission: number
  listerPayout: number
  vatRateBasisPoints: number
  snapshot: Record<string, number | string>
}

function integerAmount(value: unknown, label: string) {
  const amount = Number(value)
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error(`${label} must be a non-negative integer`)
  return amount
}

export async function getActiveFeeSettings(): Promise<FeeSettings> {
  const db = createServiceClient()
  const { data, error } = await db.from("payment_fee_settings").select("platform_fee_amount, vat_rate_basis_points, processing_fee_amount, currency").eq("is_active", true).maybeSingle()
  if (error) throw new Error(`Unable to load payment fee settings: ${error.message}`)
  if (!data) throw new Error("Payment fees are not configured")
  return data as FeeSettings
}

export function calculatePricing(input: PricingInput): PricingBreakdown {
  const rentAmount = integerAmount(input.rentAmount, "Rent amount")
  if (rentAmount <= 0) throw new Error("Rent amount must be greater than zero")
  const settings = input.settings
  if (!settings) throw new Error("Payment fees are not configured")
  const platformFee = integerAmount(settings.platform_fee_amount, "Platform fee")
  const processingFee = integerAmount(settings.processing_fee_amount, "Processing fee")
  const vatRate = integerAmount(settings.vat_rate_basis_points, "VAT rate")
  const vat = Math.floor(((rentAmount + platformFee + processingFee) * vatRate) / 10000)
  const listerCommission = Math.min(rentAmount, integerAmount(input.listerCommissionAmount ?? 0, "Lister commission"))
  const totalAmount = rentAmount + platformFee + processingFee + vat
  const listerPayout = rentAmount - listerCommission
  return {
    currency: settings.currency || "NGN",
    rentAmount, platformFee, vat, processingFee, totalAmount,
    listerCommission, listerPayout, vatRateBasisPoints: vatRate,
    snapshot: { currency: settings.currency || "NGN", rentAmount, platformFee, vat, processingFee, totalAmount, listerCommission, listerPayout, vatRateBasisPoints: vatRate },
  }
}

export function calculateSharedPricing(input: PricingInput & {
  occupantCount: number
  slotNumber: number
}): PricingBreakdown {
  const settings = input.settings
  if (!settings) throw new Error("Payment fees are not configured")
  const occupantCount = integerAmount(input.occupantCount, "Occupant count")
  const slotNumber = integerAmount(input.slotNumber, "Booking slot")
  if (occupantCount < 2 || occupantCount > 4 || slotNumber < 1 || slotNumber > occupantCount) {
    throw new Error("Invalid shared booking allocation")
  }

  const fullBooking = calculatePricing(input)
  const allocate = (amount: number) => Math.floor(amount / occupantCount) + (slotNumber <= amount % occupantCount ? 1 : 0)
  const rentAmount = allocate(fullBooking.rentAmount)
  const platformFee = allocate(fullBooking.platformFee)
  const vat = allocate(fullBooking.vat)
  const processingFee = allocate(fullBooking.processingFee)
  const listerCommission = allocate(fullBooking.listerCommission)
  const totalAmount = rentAmount + platformFee + vat + processingFee
  const listerPayout = rentAmount - listerCommission

  return {
    currency: fullBooking.currency,
    rentAmount,
    platformFee,
    vat,
    processingFee,
    totalAmount,
    listerCommission,
    listerPayout,
    vatRateBasisPoints: fullBooking.vatRateBasisPoints,
    snapshot: {
      currency: fullBooking.currency,
      rentAmount,
      platformFee,
      vat,
      processingFee,
      totalAmount,
      listerCommission,
      listerPayout,
      vatRateBasisPoints: fullBooking.vatRateBasisPoints,
      sharedBookingTotal: fullBooking.totalAmount,
      sharedOccupants: occupantCount,
      bookingSlot: slotNumber,
      pricingSource: "shared_booking_split",
    },
  }
}

export function applyAuthoritativeTotal(pricing: PricingBreakdown, agreedTotal: number | null | undefined): PricingBreakdown {
  const total = Number(agreedTotal ?? pricing.totalAmount)
  if (!Number.isSafeInteger(total) || total <= 0) return pricing
  if (total === pricing.totalAmount) return pricing

  let low = 1
  let high = total
  let inferredRent = pricing.rentAmount
  while (low <= high) {
    const midpoint = Math.floor((low + high) / 2)
    const candidate = midpoint + pricing.platformFee + pricing.processingFee + Math.floor(((midpoint + pricing.platformFee + pricing.processingFee) * pricing.vatRateBasisPoints) / 10000)
    if (candidate <= total) {
      inferredRent = midpoint
      low = midpoint + 1
    } else {
      high = midpoint - 1
    }
  }
  const otherCharges = total - inferredRent
  return {
    ...pricing,
    rentAmount: inferredRent,
    platformFee: otherCharges,
    processingFee: 0,
    vat: 0,
    totalAmount: total,
    listerPayout: inferredRent - pricing.listerCommission,
    snapshot: { ...pricing.snapshot, rentAmount: inferredRent, platformFee: otherCharges, processingFee: 0, vat: 0, totalAmount: total, listerPayout: inferredRent - pricing.listerCommission, pricingSource: "agreement_code" },
  }
}

export function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(amount)
}
