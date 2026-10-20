import { createServiceClient } from "@/lib/supabase/service"
import {
  calculateSharedPricing,
  calculatePricing,
  getActiveFeeSettings,
} from "@/lib/payment-pricing"
import { initializeKorapayCharge } from "@/lib/korapay"
import crypto from "node:crypto"
import { resolvePaymentRoute } from "@/lib/payment-routing"

export interface PaystackInitParams {
  personCode: string
  payerEmail?: string
  payerName?: string
  payerWhatsapp?: string
  source?: string
}

export type PaystackInitResult =
  | {
      ok: true
      authorization_url: string
      access_code: string
      reference: string
      amount: number
      share_amount: number
      person_code: string
      pricing: ReturnType<typeof calculatePricing>
    }
  | {
      ok: false
      error: string
      status: number
      details?: string
    }

function getOrigin() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://tobixfuoye.com.ng"
  ).replace(/\/+$/, "")
}

/**
 * Compatibility-named adapter.
 *
 * The file is still called paystack-init.ts because older routes import it,
 * but all payment initialization is now handled by Korapay.
 */
export async function initializePaystackPayment(
  params: PaystackInitParams,
): Promise<PaystackInitResult> {
  const code = String(params.personCode ?? "")
    .trim()
    .toUpperCase()

  if (!code) {
    return {
      ok: false,
      error: "person_code_required",
      status: 400,
    }
  }

  const db = createServiceClient()

  const {
    data: rawAgreement,
    error: agreementError,
  } = await db
    .from("agreement_codes")
    .select(
      [
        "id",
        "code",
        "group_id",
        "slot_number",
        "share_amount",
        "payment_status",
        "occupant_name",
        "occupant_email",
        "verified_by_name",
        "accommodation_id",
        "agreed_price",
        "negotiated_price",
      ].join(", "),
    )
    .eq("code", code)
    .maybeSingle()
  const ac = rawAgreement as any

  if (agreementError) {
    console.error("[korapay-init] Agreement lookup failed:", {
      code,
      error: agreementError.message,
    })

    return {
      ok: false,
      error: "agreement_lookup_failed",
      status: 500,
      details: agreementError.message,
    }
  }

  if (!ac) {
    return {
      ok: false,
      error: "code_not_found",
      status: 404,
    }
  }

  if (ac.payment_status === "paid") {
    return {
      ok: false,
      error: "already_paid",
      status: 400,
    }
  }

  const rent = Number(ac.share_amount ?? ac.agreed_price ?? ac.negotiated_price ?? 0)

  if (!Number.isSafeInteger(rent) || rent <= 0) {
    return {
      ok: false,
      error: "invalid_amount",
      status: 400,
      details: `Invalid share amount for ${code}: ${ac.share_amount}`,
    }
  }

  /*
   * Resolve the customer email.
   *
   * Korapay requires customer.email.
   * If the booking does not contain one, generate a deterministic
   * internal email so the checkout can still be initialized.
   */
  const email = String(
    params.payerEmail ||
      ac.occupant_email ||
      `${code.toLowerCase().replace(/[^a-z0-9]/g, "")}@tobixfuoye.com.ng`,
  )
    .trim()
    .toLowerCase()

  if (!email.includes("@")) {
    return {
      ok: false,
      error: "invalid_email",
      status: 400,
      details: "A valid payer email could not be determined",
    }
  }

  /*
   * Get accommodation-specific lister commission.
   */
  const { data: accommodation, error: accommodationError } = await db
    .from("accommodations")
    .select("name, lister_commission_amount")
    .eq("id", ac.accommodation_id)
    .maybeSingle()

  if (accommodationError) {
    console.warn("[korapay-init] Accommodation lookup warning:", {
      code,
      error: accommodationError.message,
    })
  }

  /*
   * Calculate the actual amount the student should pay.
   *
   * Example:
   *
   * rent + platform fee + processing fee + VAT
   * -----------------------------------------
   *              totalAmount
   *
   * totalAmount is what goes to Korapay.
   */
  let pricing: ReturnType<typeof calculatePricing>

  try {
    const settings = await getActiveFeeSettings()
    if (ac.group_id) {
      const { data: group, error: groupError } = await db
        .from("booking_groups")
        .select("total_price, max_occupants")
        .eq("id", ac.group_id)
        .maybeSingle()
      if (groupError) throw new Error(`Unable to load shared booking details: ${groupError.message}`)

      const occupantCount = Number(group?.max_occupants ?? 1)
      if (occupantCount > 1) {
        pricing = calculateSharedPricing({
          rentAmount: Number(group?.total_price ?? ac.negotiated_price ?? rent),
          listerCommissionAmount: accommodation?.lister_commission_amount,
          settings,
          occupantCount,
          slotNumber: Number(ac.slot_number ?? 1),
        })
      } else {
        pricing = calculatePricing({
          rentAmount: rent,
          listerCommissionAmount: accommodation?.lister_commission_amount,
          settings,
        })
      }
    } else {
      pricing = calculatePricing({
        rentAmount: rent,
        listerCommissionAmount: accommodation?.lister_commission_amount,
        settings,
      })
    }
  } catch (err) {
    console.error("[korapay-init] Pricing calculation failed:", {
      code,
      error: err instanceof Error ? err.message : String(err),
    })

    return {
      ok: false,
      error: "pricing_failed",
      status: 500,
      details:
        err instanceof Error
          ? err.message
          : "Unable to calculate payment pricing",
    }
  }

  /*
   * Korapay expects the amount in NGN as an integer.
   *
   * IMPORTANT:
   * Do NOT multiply this by 100.
   *
   * If the customer should pay ₦50,000:
   * amount sent to Korapay = 50000
   */
  const amount = pricing.totalAmount

  let paymentRoute: Awaited<ReturnType<typeof resolvePaymentRoute>> | null = null
  try {
    paymentRoute = await resolvePaymentRoute({
      accommodationId: String(ac.accommodation_id ?? ""),
      rentAmount: rent,
      isShared: Boolean(ac.group_id),
      listerCommissionAmount: accommodation?.lister_commission_amount,
      pricingOverride: pricing,
    })
  } catch (err) {
    const details = err instanceof Error ? err.message : String(err)
    console.error("[korapay-init] Payment routing failed:", { code, details })
    if (pricing.totalAmount > 200_000 && !ac.group_id) {
      return { ok: false, error: "bank_payment_unavailable", status: 503, details }
    }
    paymentRoute = { provider: "korapay", reason: "Safe Korapay fallback", pricing, bankAccount: null }
  }
  if (paymentRoute.provider === "bank_transfer") {
    const { data: existingBankPayment } = await db
      .from("booking_payments")
      .select("id")
      .eq("agreement_code_id", ac.id)
      .eq("payment_method", "bank_transfer")
      .in("status", ["pending", "awaiting_receipt"])
      .maybeSingle()
    let paymentId = existingBankPayment?.id
    if (!paymentId) {
      const { data: created, error: createError } = await db
        .from("booking_payments")
        .insert({
          agreement_code_id: ac.id,
          group_id: ac.group_id,
          person_code: code,
          amount: paymentRoute.pricing.totalAmount,
          rent_amount: paymentRoute.pricing.rentAmount,
          platform_fee: paymentRoute.pricing.platformFee,
          processing_fee: paymentRoute.pricing.processingFee,
          vat_amount: paymentRoute.pricing.vat,
          currency: paymentRoute.pricing.currency,
          payment_method: "bank_transfer",
          provider: "bank_transfer",
          payer_name: params.payerName ?? ac.occupant_name ?? null,
          payer_whatsapp: params.payerWhatsapp ?? null,
          status: "awaiting_receipt",
          receipt_status: "pending",
          metadata: { bank_account_id: paymentRoute.bankAccount?.id, pricing_snapshot: paymentRoute.pricing.snapshot },
        })
        .select("id")
        .single()
      if (createError || !created) return { ok: false, error: "bank_payment_create_failed", status: 500, details: createError?.message }
      paymentId = created.id
    }
    return {
      ok: true,
      authorization_url: `${getOrigin()}/payment/bank/${paymentId}`,
      access_code: "",
      reference: paymentId,
      amount: paymentRoute.pricing.totalAmount,
      share_amount: rent,
      person_code: code,
      pricing: paymentRoute.pricing,
    }
  }

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return {
      ok: false,
      error: "invalid_total_amount",
      status: 400,
      details: `Calculated total amount is invalid: ${amount}`,
    }
  }

  const reference = `TBX-KORA-${crypto.randomUUID()}`

  const origin = getOrigin()

  const notificationUrl =
    `${origin}/api/korapay/webhook`

  /*
   * Korapay metadata restrictions:
   *
   * - maximum 5 keys
   * - key <= 20 characters
   * - keys can only contain letters, numbers and hyphens
   *
   * Therefore DO NOT use:
   *
   * person_code
   * agreement_code_id
   * group_id
   *
   * because underscores are not allowed.
   */
  const metadata = {
    "person-code": code,
    "agreement-id": String(ac.id),
    "group-id": String(ac.group_id ?? ""),
    source: String(params.source || "web"),
  }

  let charge: Awaited<
    ReturnType<typeof initializeKorapayCharge>
  >

  try {
    charge = await initializeKorapayCharge({
      reference,
      amount,
      email,
      name:
        params.payerName ||
        ac.occupant_name ||
        ac.verified_by_name ||
        "Tobix customer",
      notificationUrl,
      redirectUrl: `${origin}/payment/success`,
      metadata,
    })
  } catch (err) {
    const details =
      err instanceof Error
        ? err.message
        : "Korapay initialization failed"

    console.error("[korapay-init] Korapay charge failed:", {
      code,
      reference,
      amount,
      email,
      notificationUrl,
      error: details,
    })

    return {
      ok: false,
      error: "korapay_error",
      status: 502,
      details,
    }
  }

  const authorizationUrl =
    charge.checkout_url ||
    charge.authorization_url ||
    ""

  if (!authorizationUrl) {
    return {
      ok: false,
      error: "korapay_checkout_url_missing",
      status: 502,
      details: "Korapay initialized the charge but returned no checkout URL",
    }
  }

  /*
   * Save our internal payment record.
   *
   * booking_payments.amount is stored in NGN here, matching the rest
   * of your current database/pricing flow.
   */
  const {
    error: insertError,
  } = await db
    .from("booking_payments")
    .insert({
      person_code: code,
      paystack_reference: reference,
      authorization_url: authorizationUrl,
      agreement_code_id: ac.id,
      group_id: ac.group_id,
      amount: pricing.totalAmount,
      rent_amount: pricing.rentAmount,
      platform_fee: pricing.platformFee,
      vat_amount: pricing.vat,
      processing_fee: pricing.processingFee,
      lister_commission: pricing.listerCommission,
      lister_payout: pricing.listerPayout,
      currency: pricing.currency,
      provider: "korapay",
      status: "pending",
      payer_email: email,
      payer_name:
        params.payerName ||
        ac.occupant_name ||
        ac.verified_by_name ||
        null,
      payer_whatsapp: params.payerWhatsapp || null,
      pricing_snapshot: pricing.snapshot,
      metadata: {
        source: params.source || "web",
        korapay_reference: reference,
      },
    })

  if (insertError) {
    console.error("[korapay-init] Payment record insert failed:", {
      code,
      reference,
      error: insertError.message,
    })

    /*
     * Important:
     *
     * The Korapay charge already exists at this point.
     * We therefore return an error rather than pretending the payment
     * record was created successfully.
     */
    return {
      ok: false,
      error: "payment_record_failed",
      status: 500,
      details: insertError.message,
    }
  }

  /*
   * Save the email against the agreement if the caller supplied one.
   */
  if (params.payerEmail) {
    await db
      .from("agreement_codes")
      .update({
        occupant_email: email,
      })
      .eq("id", ac.id)
  }

  console.log("[korapay-init] Payment initialized successfully:", {
    code,
    reference,
    amount,
    currency: pricing.currency,
    checkoutUrl: authorizationUrl,
  })

  return {
    ok: true,
    authorization_url: authorizationUrl,
    access_code: charge.access_code || "",
    reference,
    amount: pricing.totalAmount,
    share_amount: pricing.rentAmount,
    person_code: code,
    pricing,
  }
}

/*
 * New preferred name.
 */
export const initializeKorapayPayment =
  initializePaystackPayment
