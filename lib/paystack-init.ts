import { createServiceClient } from "@/lib/supabase/service"
import { calculatePricing, getActiveFeeSettings } from "@/lib/payment-pricing"
import { initializeKorapayCharge } from "@/lib/korapay"
import crypto from "node:crypto"

export interface PaystackInitParams {
  personCode: string
  payerEmail?: string
  payerName?: string
  payerWhatsapp?: string
  source?: string
}

export type PaystackInitResult = {
  ok: true
  authorization_url: string
  access_code: string
  reference: string
  amount: number
  share_amount: number
  person_code: string
  pricing: ReturnType<typeof calculatePricing>
} | { ok: false; error: string; status: number; details?: string }

/** Compatibility-named adapter retained for old route imports; all charges now use Korapay. */
export async function initializePaystackPayment(params: PaystackInitParams): Promise<PaystackInitResult> {
  const code = String(params.personCode ?? "").trim().toUpperCase()
  if (!code) return { ok: false, error: "person_code_required", status: 400 }
  const db = createServiceClient()
  const { data: ac, error } = await db.from("agreement_codes").select("id, code, group_id, share_amount, payment_status, occupant_name, occupant_email, verified_by_name, accommodation_id").eq("code", code).maybeSingle()
  if (error || !ac) return { ok: false, error: "code_not_found", status: 404, details: error?.message }
  if (ac.payment_status === "paid") return { ok: false, error: "already_paid", status: 400 }
  const rent = Number(ac.share_amount ?? 0)
  if (!Number.isFinite(rent) || rent <= 0) return { ok: false, error: "invalid_amount", status: 400 }
  const email = String(params.payerEmail || ac.occupant_email || `${code.toLowerCase().replace(/[^a-z0-9]/g, "")}@tobixfuoye.com.ng`).trim().toLowerCase()
  const { data: accommodation } = await db.from("accommodations").select("name, lister_commission_amount").eq("id", ac.accommodation_id).maybeSingle()
  const pricing = calculatePricing({ rentAmount: rent, listerCommissionAmount: accommodation?.lister_commission_amount, settings: await getActiveFeeSettings() })
  const reference = `TBX-KORA-${crypto.randomUUID()}`
  const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://tobixfuoye.com.ng"
  let charge: any
  try {
    charge = await initializeKorapayCharge({ reference, amount: pricing.totalAmount, email, name: params.payerName || ac.occupant_name || ac.verified_by_name || "Tobix customer", notificationUrl: `${origin}/api/korapay/webhook`, metadata: { person_code: code, agreement_code_id: ac.id, group_id: ac.group_id, source: params.source || "web", pricing: pricing.snapshot } })
  } catch (err) {
    return { ok: false, error: "korapay_error", status: 502, details: err instanceof Error ? err.message : "Korapay initialization failed" }
  }
  const authorizationUrl = charge.checkout_url || charge.authorization_url
  const { error: insertError } = await db.from("booking_payments").insert({ person_code: code, paystack_reference: reference, authorization_url: authorizationUrl, agreement_code_id: ac.id, group_id: ac.group_id, amount: pricing.totalAmount, rent_amount: pricing.rentAmount, platform_fee: pricing.platformFee, vat_amount: pricing.vat, processing_fee: pricing.processingFee, lister_commission: pricing.listerCommission, lister_payout: pricing.listerPayout, currency: pricing.currency, provider: "korapay", status: "pending", payer_email: email, payer_name: params.payerName || ac.occupant_name || ac.verified_by_name || null, payer_whatsapp: params.payerWhatsapp || null, pricing_snapshot: pricing.snapshot, metadata: { source: params.source || "web" } })
  if (insertError) return { ok: false, error: "payment_record_failed", status: 500, details: insertError.message }
  if (params.payerEmail) await db.from("agreement_codes").update({ occupant_email: email }).eq("id", ac.id)
  return { ok: true, authorization_url: authorizationUrl, access_code: charge.access_code || "", reference, amount: pricing.totalAmount * 100, share_amount: rent, person_code: code, pricing }
}

export const initializeKorapayPayment = initializePaystackPayment
