import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { calculatePricing, getActiveFeeSettings } from "@/lib/payment-pricing"
import { initializeKorapayCharge } from "@/lib/korapay"
import { resolvePaymentRoute } from "@/lib/payment-routing"
import crypto from "node:crypto"

export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const personCode = String(body.personCode || "").trim().toUpperCase()
  const requestedEmail = String(body.payerEmail || "").trim().toLowerCase()
  if (!personCode) return NextResponse.json({ error: "A person code is required" }, { status: 400 })
  const db = createServiceClient()
  const { data: code, error } = await db.from("agreement_codes").select("id, code, share_amount, agreed_price, negotiated_price, accommodation_id, group_id, occupant_name, occupant_email, student_name, status, payment_status").eq("code", personCode).maybeSingle()
  const email = requestedEmail || String(code?.occupant_email || "").trim().toLowerCase()
  if (!email || !email.includes("@")) return NextResponse.json({ error: "A valid payer email is required for Korapay checkout" }, { status: 400 })
  if (error || !code) return NextResponse.json({ error: "Booking code not found" }, { status: 404 })
  if (code.payment_status === "paid") return NextResponse.json({ error: "This booking is already paid" }, { status: 409 })
  const { data: accommodation } = await db.from("accommodations").select("id, name, lister_commission_amount").eq("id", code.accommodation_id).maybeSingle()
  const route = await resolvePaymentRoute({ accommodationId: code.accommodation_id, rentAmount: Number(code.share_amount || code.agreed_price || code.negotiated_price || 0), isShared: Boolean(code.group_id), listerCommissionAmount: accommodation?.lister_commission_amount })
  if (route.provider !== "korapay") return NextResponse.json({ provider: route.provider, reason: route.reason, pricing: route.pricing, bankAccount: route.bankAccount, requiresReceipt: true }, { status: 200 })
  const pricing = route.pricing
  const reference = `TBX-KORA-${crypto.randomUUID()}`
  const origin = process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin
  const charge = await initializeKorapayCharge({ reference, amount: pricing.totalAmount, email, name: body.payerName, notificationUrl: `${origin}/api/korapay/webhook`, metadata: { person_code: personCode, agreement_code_id: code.id, group_id: code.group_id, pricing: pricing.snapshot } })
  const { error: insertError } = await db.from("booking_payments").insert({ agreement_code_id: code.id, group_id: code.group_id, person_code: personCode, payer_email: email, payer_name: body.payerName || null, amount: pricing.totalAmount, currency: pricing.currency, provider: "korapay", paystack_reference: reference, authorization_url: charge.checkout_url || charge.authorization_url, status: "pending", channel: body.source || "web", rent_amount: pricing.rentAmount, vat_amount: pricing.vat, platform_fee: pricing.platformFee, processing_fee: pricing.processingFee, lister_commission: pricing.listerCommission, lister_payout: pricing.listerPayout, pricing_snapshot: pricing.snapshot })
  if (insertError) return NextResponse.json({ error: "Could not save payment", details: insertError.message }, { status: 500 })
  return NextResponse.json({ authorization_url: charge.checkout_url || charge.authorization_url, reference, pricing })
}
