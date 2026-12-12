import "server-only"
import { readHousingReceipt } from "./housing-receipt"
import { randomUUID } from "node:crypto"
import type { createServiceClient } from "@/lib/supabase/service"
import { detectAgreedRent } from "@/lib/agreement-code"
import { initializeKorapayCharge, korapayConfigured } from "@/lib/korapay"
import { calculatePricing, calculateSharedPricing, getActiveFeeSettings, type PricingBreakdown } from "@/lib/payment-pricing"
import { resolvePaymentRoute } from "@/lib/payment-routing"
import { uidPattern, type MobileIdentity } from "./identity"

type DB = ReturnType<typeof createServiceClient>
type OwnedProfile = { id: string; auth_user_id: string | null; name: string | null }
type PaymentAction = "accommodation-payment-receipt" | "accommodation-payment-list" | "accommodation-payment-review" | "accommodation-payment-checkout"
type Agreement = {
  id: string; auth_user_id: string; code: string; accommodation_id: string; accommodation_name: string | null
  group_id: string | null; session_id: string | null; slot_number: number | null
  share_amount: number | null; agreed_price: number | null; negotiated_price: number | null
  status: string | null; payment_status: string | null; is_verified: boolean | null
}
type Payment = {
  id: string; amount: number; currency: string; status: string; provider: string
  payment_method: string | null; authorization_url: string | null; paid_at: string | null
  verified_at: string | null
}
const SITE = "https://tobixfuoye.com.ng"
const KORA = "https://checkout.korapay.com"
const fields = "id,auth_user_id,code,accommodation_id,accommodation_name,group_id,session_id,slot_number,share_amount,agreed_price,negotiated_price,status,payment_status,is_verified"
const fieldsPayment = "id,amount,currency,status,provider,payment_method,authorization_url,paid_at,verified_at"
const active = ["pending","awaiting_receipt"]
const settled = ["paid","success","successful","completed","released"]
const out = (v: unknown,status = 200) => Response.json(v,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const fail = (error: string,status: number) => out({error},status)
const uuid = (x: unknown): x is string => typeof x === "string" && uidPattern.test(x)
const positive = (x: unknown): x is number => typeof x === "number" && Number.isSafeInteger(x) && x > 0 && x <= 2_147_483_647
const nonnegative = (x: unknown): x is number => x === 0 || positive(x)
const isOn = () => process.env.UNIBIX_ACCOMMODATION_PAYMENTS_ENABLED === "1"
const title = (a: Agreement) => a.accommodation_name?.trim().slice(0,160) || "Accommodation booking"
const safeCode = (a: Agreement) => /^[A-Z0-9-]{4,40}$/.test(a.code) ? a.code : null

export function isAccommodationPaymentsAction(value: string): value is PaymentAction {
  return value === "accommodation-payment-receipt" || value === "accommodation-payment-list" || value === "accommodation-payment-review" || value === "accommodation-payment-checkout"
}

// Never send arbitrary, lookalike-host, non-HTTPS or userinfo URLs to the app.
export function accommodationHostedUrl(raw: unknown, paymentId?: string) {
  if (typeof raw !== "string" || raw.length > 1024) return null
  try {
    const u = new URL(raw)
    if (u.username || u.password || u.hash || u.search || u.protocol !== "https:") return null
    if (u.origin === KORA && /^\/[A-Za-z0-9_-]{8,220}\/pay\/?$/.test(u.pathname)) return u.href
    if (paymentId && u.origin === SITE && u.pathname === "/payment/bank/"+paymentId) return u.href
  } catch {}
  return null
}
const publicPricing = (p: PricingBreakdown) => ({
  currency:"NGN", rent:p.rentAmount, platformFee:p.platformFee, processingFee:p.processingFee, vat:p.vat, total:p.totalAmount,
})
const validPricing = (p: PricingBreakdown) => p.currency === "NGN" && positive(p.rentAmount) && positive(p.totalAmount)
  && [p.platformFee,p.processingFee,p.vat,p.listerCommission,p.listerPayout].every(nonnegative)
  && p.totalAmount === p.rentAmount+p.platformFee+p.processingFee+p.vat

async function readAgreement(db: DB, uid: string, key: string) {
  const q = await db.from("agreement_codes").select(fields).eq("id",key).eq("auth_user_id",uid).maybeSingle()
  if (q.error) throw q.error
  const a = q.data as Agreement | null
  return a?.auth_user_id === uid && a.id === key ? a : null
}

async function readPayment(db: DB, agreement: Agreement, states: string[]) {
  const q = await db.from("booking_payments").select(fieldsPayment).eq("agreement_code_id",agreement.id).eq("person_code",agreement.code)
    .in("status",states).order("created_at",{ascending:false}).limit(2)
  if (q.error) throw q.error
  // Multiple active links are an ambiguity, never select one for payment.
  if (states === active && (q.data?.length ?? 0) > 1) throw Error("Duplicate outstanding payment")
  return (q.data?.[0] ?? null) as Payment | null
}

async function reviewBooking(db: DB, a: Agreement) {
  const base = {id:a.id,code:safeCode(a),title:title(a)} as const
  if (a.payment_status === "refunded") return {...base,status:"refunded"} as const
  // Only a scoped reconciled provider/payment record can mark settlement in the app.
  const paid = await readPayment(db,a,settled)
  if (a.payment_status === "paid" && paid && settled.includes(paid.status)
      && paid.currency === "NGN" && positive(paid.amount) &&
      [paid.verified_at, paid.paid_at].some(stamp => stamp && Number.isFinite(Date.parse(stamp)))) {
    return {...base,status:"paid",paidAmount:paid.amount} as const
  }
  if (paid || a.payment_status === "paid") return {...base,status:"verifying"} as const
  if (a.status !== "active" || a.payment_status !== "unpaid" || !a.is_verified || !uuid(a.accommodation_id) || !safeCode(a))
    return {...base,status:"unavailable"} as const
  const groupResult = a.group_id
    ? await db.from("booking_groups").select("accommodation_id,total_price,max_occupants,status,expires_at").eq("id",a.group_id).maybeSingle()
    : null
  if (groupResult?.error) throw groupResult.error
  const group = groupResult?.data
  if (a.group_id && (!group || group.accommodation_id !== a.accommodation_id || !["forming","complete"].includes(group.status)
      || !group.expires_at || !Number.isFinite(Date.parse(group.expires_at)) || Date.parse(group.expires_at) <= Date.now()))
    return {...base,status:"unavailable"} as const
  const rent = a.share_amount ?? a.agreed_price ?? a.negotiated_price
  if (!positive(rent)) return {...base,status:"unavailable"} as const
  const listing = await db.from("accommodations").select("lister_commission_amount").eq("id",a.accommodation_id).maybeSingle()
  if (listing.error) throw listing.error
  if (!listing.data) return {...base,status:"unavailable"} as const
  const settings = await getActiveFeeSettings()
  const commission = listing.data.lister_commission_amount
  const count = group?.max_occupants ?? 1
  // Legacy code may have stored an all-in total in the rent column. We do not
  // perform the website's corrective writes in a quote view or risk charging twice for fees.
  if (a.session_id && count === 1) {
    const saved = await db.from("chat_histories").select("messages")
      .eq("session_id",a.session_id).eq("accommodation_id",a.accommodation_id).maybeSingle()
    if (saved.error) throw saved.error
    const agreed = detectAgreedRent(Array.isArray(saved.data?.messages) ? saved.data.messages : [])
    const stored = a.negotiated_price ?? a.agreed_price ?? rent
    if (agreed && agreed !== stored &&
        calculatePricing({rentAmount:agreed,listerCommissionAmount:commission,settings}).totalAmount === stored)
      return {...base,status:"needs-review"} as const
  }
  const pricing = count > 1
    ? calculateSharedPricing({rentAmount:group?.total_price ?? a.negotiated_price ?? rent,
        listerCommissionAmount:commission, settings, occupantCount:count, slotNumber:a.slot_number ?? 1})
    : calculatePricing({rentAmount:rent,listerCommissionAmount:commission,settings})
  if (!validPricing(pricing)) return {...base,status:"needs-review"} as const
  const outstanding = await readPayment(db,a,active)
  if (outstanding && (outstanding.amount !== pricing.totalAmount || outstanding.currency !== "NGN"))
    return {...base,status:"needs-review"} as const
  const route = outstanding
    ? (outstanding.provider === "bank_transfer" && outstanding.status === "awaiting_receipt" ? "bank_transfer"
      : outstanding.provider === "korapay" && outstanding.status === "pending" ? "korapay" : null)
    : null
  if (outstanding && !route) return {...base,status:"needs-review"} as const
  return {...base,status:outstanding ? "payment-pending" : "unpaid",quote:publicPricing(pricing),pricing,
    outstanding, route, rent, commission,
    basis:{accommodation:a.accommodation_id,group:a.group_id,share:a.share_amount,agreed:a.agreed_price,
      negotiated:a.negotiated_price,slot:a.slot_number,groupTotal:group?.total_price ?? null,occupants:group?.max_occupants ?? null},
  } as const
}

export async function accommodationPaymentsApi(db: DB, who: MobileIdentity, owner: OwnedProfile,
  action: PaymentAction, input: Record<string,unknown>) {
  if (!uuid(who.userId) || owner.auth_user_id !== who.userId) return fail("sign-in-required",403)
  if (action === "accommodation-payment-list") {
    const result = await db.from("agreement_codes").select(fields)
      .eq("auth_user_id",who.userId).order("created_at",{ascending:false}).limit(50)
    if (result.error) throw result.error
    const items = ((result.data ?? []) as Agreement[]).filter(a=>a.auth_user_id === who.userId && uuid(a.id))
    return out({items:items.map(a=>({id:a.id,title:title(a),code:safeCode(a)}))})
  }
  if (!uuid(input.bookingId)) return fail("bad-booking",400)
  const booking = await readAgreement(db,who.userId,input.bookingId)
  if (!booking) return fail("booking-not-found",404)
  if (action === "accommodation-payment-receipt") {
    if (input.paymentId !== undefined && !uuid(input.paymentId)) return fail("bad-payment",400)
    if (input.download !== undefined && typeof input.download !== "boolean") return fail("bad-receipt-format",400)
    if (input.download && !uuid(input.paymentId)) return fail("bad-payment",400)
    const receipt = await readHousingReceipt(db,who.userId,booking.id,typeof input.paymentId === "string" ? input.paymentId : undefined)
    if (!receipt) return fail("receipt-not-found",404)
    if (!input.download) return out({receipt})
    if (receipt.status !== "paid") return fail("receipt-not-confirmed",409)
    const { makeHousingReceiptPdf } = await import("./housing-receipt-pdf")
    const pdf = makeHousingReceiptPdf(receipt)
    return pdf ? out({paymentId:receipt.id,pdf}) : fail("receipt-not-confirmed",409)
  }
  const review = await reviewBooking(db,booking)
  if (action === "accommodation-payment-review") {
    const {id,title,code,status} = review
    return out({id,title,code,status,...("paidAmount" in review ? {paidAmount:review.paidAmount} : {}),
      ...("quote" in review ? {quote:review.quote,checkoutEnabled:isOn()} : {})})
  }
  if (action !== "accommodation-payment-checkout" || input.confirm !== true || !positive(input.expectedTotal))
    return fail("confirmation-required",400)
  if (!isOn()) return fail("checkout-not-enabled",503)
  const verifiedShared = Boolean(booking.group_id && "basis" in review && Number(review.basis.occupants) > 1)
  if (verifiedShared) {
    if (process.env.UNIBIX_SHARED_BOOKING_ISSUANCE_ENABLED !== "1") return fail("shared-checkout-not-enabled",503)
    const { data: issuance, error } = await db.from("verified_shared_booking_issuances")
      .select("requester_agreement,recipient_agreement").eq("group_id",booking.group_id).maybeSingle()
    if (error || !issuance || ![issuance.requester_agreement,issuance.recipient_agreement].includes(booking.id))
      return fail("booking-not-payable",409)
  }
  if (!("pricing" in review) || review.pricing.totalAmount !== input.expectedTotal) return fail("refresh-price-or-status",409)
  if (review.outstanding) {
    if (verifiedShared && review.route !== "korapay") return fail("shared-bank-checkout-not-enabled",409)
    const url = review.route === "bank_transfer"
      ? accommodationHostedUrl(SITE+"/payment/bank/"+review.outstanding.id,review.outstanding.id)
      : accommodationHostedUrl(review.outstanding.authorization_url)
    return url ? out({url,total:review.pricing.totalAmount}) : fail("pending-confirmation",409)
  }

  const p = review.pricing
  const route = await resolvePaymentRoute({accommodationId:booking.accommodation_id,rentAmount:review.rent,
    isShared:Boolean(booking.group_id),listerCommissionAmount:review.commission,pricingOverride:p})
  if (route.pricing.currency !== "NGN" || route.pricing.totalAmount !== input.expectedTotal ||
      (route.provider !== "korapay" && route.provider !== "bank_transfer")) return fail("refresh-price-or-status",409)
  if (verifiedShared && route.provider !== "korapay") return fail("shared-bank-checkout-not-enabled",409)
  if (route.provider === "korapay" && !korapayConfigured()) return fail("checkout-not-enabled",503)
  const reference = route.provider === "korapay" ? "TBX-KORA-"+randomUUID() : null
  const reservation = await db.rpc("unibix_reserve_accommodation_payment",{
    p_owner:who.userId,p_agreement:booking.id,p_amount:p.totalAmount,p_rent:p.rentAmount,
    p_platform:p.platformFee,p_processing:p.processingFee,p_vat:p.vat,p_lister_commission:p.listerCommission,
    p_lister_payout:p.listerPayout,p_provider:route.provider,p_bank:route.bankAccount?.id ?? null,p_reference:reference,
    p_pricing:p.snapshot,p_basis:review.basis,p_email:who.email,p_name:owner.name,
  })
  if (reservation.error) throw reservation.error
  const reserved = reservation.data as {state?:string;id?:string}|null
  if (reserved?.state !== "reserved" || !uuid(reserved.id)) return fail("pending-confirmation",409)
  const paymentId = reserved.id
  if (route.provider === "bank_transfer")
    return out({url:SITE+"/payment/bank/"+paymentId,total:p.totalAmount})
  if (!reference) return fail("pending-confirmation",409)
  // Reserve before asking Kora so a signed webhook always has a database record,
  // and only one request can create or display an external payment session.
  try {
    const charge = await initializeKorapayCharge({reference,amount:p.totalAmount,email:who.email,name:owner.name ?? undefined,
      notificationUrl:SITE+"/api/korapay/webhook",redirectUrl:SITE+"/payment/success",
      metadata:{"person-code":booking.code,"agreement-id":booking.id,"group-id":booking.group_id ?? "",source:"unibix"}})
    const url = accommodationHostedUrl(charge.checkout_url || charge.authorization_url)
    if (!url || charge.reference !== reference || charge.currency !== "NGN" ||
        (charge.amount !== undefined && Number(charge.amount) !== p.totalAmount)) return fail("pending-confirmation",409)
    const stored = await db.from("booking_payments").update({authorization_url:url})
      .eq("id",paymentId).eq("agreement_code_id",booking.id).eq("paystack_reference",reference)
      .eq("status","pending").is("authorization_url",null).select("id").maybeSingle()
    return !stored.error && stored.data?.id === paymentId ? out({url,total:p.totalAmount}) : fail("pending-confirmation",409)
  } catch {
    // A timeout is ambiguous. Hold the reservation so a retry cannot create a
    // second payable reference until the trusted provider status is reconciled.
    return fail("pending-confirmation",409)
  }
}
