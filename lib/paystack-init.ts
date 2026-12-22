import { createServiceClient } from "@/lib/supabase/service"
import { verifiedBookingUser } from "@/lib/booking-owner"
import {
  calculateSharedPricing,
  calculatePricing,
  getActiveFeeSettings,
} from "@/lib/payment-pricing"
import { initializeKorapayCharge, korapayConfigured } from "@/lib/korapay"
import crypto from "node:crypto"
import { resolvePaymentRoute } from "@/lib/payment-routing"
import { detectAgreedRent } from "@/lib/agreement-code"
import { accommodationHostedUrl } from "@/lib/unibix/accommodation-payments-v12"

export interface PaystackInitParams {
  fromApp?: boolean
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
  const returnOrigin = params.fromApp ? "https://app.unibix.com.ng" : getOrigin()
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
        "auth_user_id",
        "is_verified",
        "status",
        "code",
        "session_id",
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

  // Owned bookings are not bearer-code checkout links. Always resolve the
  // signed-in student on the server, including for legacy adapter callers.
  const bookingUser = ac.auth_user_id ? await verifiedBookingUser() : null
  if (ac.auth_user_id && bookingUser?.id !== ac.auth_user_id) {
    return { ok: false, error: "code_not_found", status: 404 }
  }
  if (ac.auth_user_id && (ac.status !== "active" || ac.is_verified !== true)) {
    return { ok: false, error: "booking_not_payable", status: 409 }
  }

  if (bookingUser && process.env.UNIBIX_ACCOMMODATION_PAYMENTS_ENABLED !== "1") {
    return { ok: false, error: "checkout_not_enabled", status: 503 }
  }

  if (ac.payment_status === "paid") {
    return {
      ok: false,
      error: "already_paid",
      status: 400,
    }
  }

  let rent = Number(ac.share_amount ?? ac.agreed_price ?? ac.negotiated_price ?? 0)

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
    bookingUser?.email ||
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
  let group: { total_price: number | null; max_occupants: number | null; accommodation_id: string | null; status: string; expires_at: string | null } | null = null

  try {
    const settings = await getActiveFeeSettings()
    if (ac.group_id) {
      const { data: groupData, error: groupError } = await db
        .from("booking_groups")
        .select("total_price, max_occupants, accommodation_id, status, expires_at")
        .eq("id", ac.group_id)
        .maybeSingle()
      if (groupError) throw new Error(`Unable to load shared booking details: ${groupError.message}`)
      group = groupData
    }

    if (bookingUser && ac.group_id) {
      if (!group || group.accommodation_id !== ac.accommodation_id || group.status !== "complete" ||
          !group.expires_at || !(Date.parse(group.expires_at) > Date.now())) {
        return { ok: false, error: "booking_not_payable", status: 409 }
      }
      if (Number(group.max_occupants) > 1) {
        if (process.env.UNIBIX_SHARED_BOOKING_ISSUANCE_ENABLED !== "1") {
          return { ok: false, error: "shared_checkout_not_enabled", status: 503 }
        }
        const { data: issuance, error: issuanceError } = await db.from("verified_shared_booking_issuances")
          .select("requester_agreement,recipient_agreement").eq("group_id", ac.group_id).maybeSingle()
        if (issuanceError || !issuance || ![issuance.requester_agreement, issuance.recipient_agreement].includes(ac.id)) {
          return { ok: false, error: "booking_not_payable", status: 409 }
        }
      }
    }

    if (ac.session_id && Number(group?.max_occupants ?? 1) === 1) {
      const { data: chat, error: chatError } = await db
        .from("chat_histories")
        .select("messages")
        .eq("session_id", ac.session_id)
        .eq("accommodation_id", ac.accommodation_id)
        .maybeSingle()
      if (chatError) throw new Error(`Unable to verify the agreed rent: ${chatError.message}`)

      const agreedRent = detectAgreedRent(Array.isArray(chat?.messages) ? chat.messages : [])
      const storedRent = Number(ac.negotiated_price ?? ac.agreed_price ?? rent)
      if (agreedRent && agreedRent !== storedRent) {
        const expectedInclusiveTotal = calculatePricing({
          rentAmount: agreedRent,
          listerCommissionAmount: accommodation?.lister_commission_amount,
          settings,
        }).totalAmount
        if (storedRent === expectedInclusiveTotal) {
          if (bookingUser) return { ok: false, error: "booking_amount_needs_review", status: 409 }
          const { data: attempts, error: attemptsError } = await db
            .from("booking_payments")
            .select("id, provider, payment_method, status, receipt_status, receipt_url, metadata")
            .eq("agreement_code_id", ac.id)
          if (attemptsError) throw new Error(`Unable to verify previous payment attempts: ${attemptsError.message}`)

          const bankTransferAttempts = (attempts ?? []).filter((attempt) =>
            attempt.payment_method === "bank_transfer" &&
            attempt.status === "awaiting_receipt" &&
            attempt.receipt_status === "pending" &&
            !attempt.receipt_url,
          )
          if ((attempts ?? []).some(attempt => !bankTransferAttempts.includes(attempt))) {
            return {
              ok: false,
              error: "booking_amount_needs_review",
              status: 409,
              details: "A payment attempt already exists for the previous total. Do not pay that amount; contact Tobix support to confirm the corrected rent.",
            }
          }

          for (const attempt of bankTransferAttempts) {
            const repairedPricing = calculatePricing({
              rentAmount: agreedRent,
              listerCommissionAmount: accommodation?.lister_commission_amount,
              settings,
            })
            const { data: repairedPayment, error: paymentRepairError } = await db
              .from("booking_payments")
              .update({
                amount: repairedPricing.totalAmount,
                rent_amount: repairedPricing.rentAmount,
                platform_fee: repairedPricing.platformFee,
                vat_amount: repairedPricing.vat,
                processing_fee: repairedPricing.processingFee,
                metadata: {
                  ...((attempt.metadata && typeof attempt.metadata === "object") ? attempt.metadata : {}),
                  pricing_snapshot: repairedPricing.snapshot,
                },
              })
              .eq("id", attempt.id)
              .eq("status", "awaiting_receipt")
              .eq("receipt_status", "pending")
              .is("receipt_url", null)
              .select("id")
              .maybeSingle()
            if (paymentRepairError) throw new Error(`Unable to correct the bank-transfer amount: ${paymentRepairError.message}`)
            if (!repairedPayment) {
              return {
                ok: false,
                error: "booking_amount_needs_review",
                status: 409,
                details: "The payment or receipt changed while the booking was being corrected. Reload the booking or contact Tobix support before paying.",
              }
            }
          }

          const { data: repairedAgreement, error: agreementRepairError } = await db
            .from("agreement_codes")
            .update({ negotiated_price: agreedRent, share_amount: agreedRent })
            .eq("id", ac.id)
            .eq("payment_status", "unpaid")
            .select("id")
            .maybeSingle()
          if (agreementRepairError) throw new Error(`Unable to correct the saved booking rent: ${agreementRepairError.message}`)
          if (!repairedAgreement) {
            return {
              ok: false,
              error: "booking_amount_needs_review",
              status: 409,
              details: "The booking status changed while its amount was being corrected. Contact Tobix support before paying.",
            }
          }

          if (ac.group_id) {
            const { data: repairedGroup, error: groupRepairError } = await db
              .from("booking_groups")
              .update({ total_price: agreedRent, updated_at: new Date().toISOString() })
              .eq("id", ac.group_id)
              .eq("max_occupants", 1)
              .select("id")
              .maybeSingle()
            if (groupRepairError) throw new Error(`Unable to correct the booking total: ${groupRepairError.message}`)
            if (!repairedGroup) throw new Error("Unable to verify the corrected booking total")
          }
          rent = agreedRent
          console.info("[korapay-init] corrected a fee-inclusive legacy rent amount", { code, agreedRent })
        }
      }
    }

    if (group) {

      const occupantCount = Number(group.max_occupants ?? 1)
      if (occupantCount > 1) {
        pricing = calculateSharedPricing({
          rentAmount: Number(group.total_price ?? ac.negotiated_price ?? rent),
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
    if (bookingUser) return { ok: false, error: "payment_route_unavailable", status: 503 }
    if (pricing.totalAmount > 200_000 && !ac.group_id) {
      return { ok: false, error: "bank_payment_unavailable", status: 503, details }
    }
    paymentRoute = { provider: "korapay", reason: "Safe Korapay fallback", pricing, bankAccount: null }
  }

  const verifiedShared = Boolean(bookingUser && ac.group_id && Number(group?.max_occupants) > 1)
  if (verifiedShared && paymentRoute.provider !== "korapay") {
    return { ok: false, error: "shared_bank_checkout_not_enabled", status: 409 }
  }

  const { data: activeAttempts, error: activeAttemptsError } = await db
    .from("booking_payments")
    .select("id, provider, payment_method, paystack_reference, authorization_url, amount, status")
    .eq("agreement_code_id", ac.id)
    .in("status", ["pending", "awaiting_receipt"])
    .order("created_at", { ascending: false })
    .limit(1)
  if (activeAttemptsError) {
    console.error("[korapay-init] Active payment lookup failed:", { code, error: activeAttemptsError.message })
    return { ok: false, error: "payment_attempt_lookup_failed", status: 500, details: activeAttemptsError.message }
  }

  const activeAttempt = activeAttempts?.[0]
  if (activeAttempt) {
    if (verifiedShared && activeAttempt.provider !== "korapay") {
      return { ok: false, error: "shared_bank_checkout_not_enabled", status: 409 }
    }
    if (Number(activeAttempt.amount) !== pricing.totalAmount) {
      return {
        ok: false,
        error: "existing_payment_amount_mismatch",
        status: 409,
        details: "A payment page already exists for a different amount. Do not pay it; reopen the booking payment or contact Tobix support.",
      }
    }

    if (activeAttempt.payment_method === "bank_transfer" && activeAttempt.status === "awaiting_receipt") {
      return {
        ok: true,
        authorization_url: `${returnOrigin}/payment/bank/${activeAttempt.id}`,
        access_code: "",
        reference: activeAttempt.id,
        amount: pricing.totalAmount,
        share_amount: rent,
        person_code: code,
        pricing,
      }
    }
    if (activeAttempt.provider === "korapay" && activeAttempt.authorization_url) {
      const activeUrl = bookingUser ? accommodationHostedUrl(activeAttempt.authorization_url) : activeAttempt.authorization_url
      if (!activeUrl) return { ok: false, error: "payment_pending_confirmation", status: 409 }
      return {
        ok: true,
        authorization_url: activeUrl,
        access_code: "",
        reference: activeAttempt.paystack_reference ?? "",
        amount: pricing.totalAmount,
        share_amount: rent,
        person_code: code,
        pricing,
      }
    }
  }

  if (bookingUser) {
    const bank = paymentRoute.provider === "bank_transfer"
    const p = paymentRoute.pricing
    if (!bank && !korapayConfigured()) return { ok: false, error: "checkout_not_enabled", status: 503 }
    if (p.currency !== "NGN" || p.totalAmount !== amount || (bank && !paymentRoute.bankAccount?.id)) {
      return { ok: false, error: "booking_amount_needs_review", status: 409 }
    }
    const reference = bank ? null : `TBX-KORA-${crypto.randomUUID()}`
    const pending = { ok: false, error: "payment_pending_confirmation", status: 409 } as const
    const { data, error } = await db.rpc("unibix_reserve_accommodation_payment", {
      p_owner: bookingUser.id, p_agreement: ac.id, p_amount: amount, p_rent: p.rentAmount,
      p_platform: p.platformFee, p_vat: p.vat, p_processing: p.processingFee,
      p_lister_commission: p.listerCommission, p_lister_payout: p.listerPayout,
      p_provider: paymentRoute.provider, p_bank: bank ? paymentRoute.bankAccount?.id : null, p_reference: reference,
      p_pricing: p.snapshot, p_basis: {
        accommodation: ac.accommodation_id, group: ac.group_id, share: ac.share_amount,
        agreed: ac.agreed_price, negotiated: ac.negotiated_price, slot: ac.slot_number,
        groupTotal: group?.total_price ?? null, occupants: group?.max_occupants ?? null,
      },
      p_email: bookingUser.email, p_name: ac.occupant_name ?? null,
    })
    if (error) return { ok: false, error: "payment_reservation_unavailable", status: 503 }
    if (data?.state !== "reserved" || typeof data.id !== "string") return pending
    const paymentId: string = data.id
    if (!reference) {
      return { ok: true, authorization_url: `${returnOrigin}/payment/bank/${paymentId}`,
        access_code: "", reference: paymentId, amount, share_amount: p.rentAmount, person_code: code, pricing: p }
    }
    try {
      const origin = getOrigin()
      const charge = await initializeKorapayCharge({
        reference, amount, email: bookingUser.email, name: ac.occupant_name ?? undefined,
        notificationUrl: `${origin}/api/korapay/webhook`, redirectUrl: `${returnOrigin}/payment/success`,
        metadata: { "person-code": code, "agreement-id": String(ac.id), source: "owned-web" },
      })
      const url = accommodationHostedUrl(charge.checkout_url || charge.authorization_url)
      if (!url || charge.reference !== reference || charge.currency !== "NGN" ||
          (charge.amount !== undefined && Number(charge.amount) !== amount)) return pending
      const { data: saved, error: saveError } = await db.from("booking_payments").update({ authorization_url: url })
        .eq("id", paymentId).eq("agreement_code_id", ac.id).eq("paystack_reference", reference)
        .eq("status", "pending").is("authorization_url", null).select("id").maybeSingle()
      if (saveError || saved?.id !== paymentId) return pending
      return { ok: true, authorization_url: url, access_code: charge.access_code || "", reference,
        amount, share_amount: p.rentAmount, person_code: code, pricing: p }
    } catch {
      // Kora may have accepted a timed-out request. Keep the slot reserved
      // until its provider reference is resolved instead of opening a second.
      return pending
    }
  }

  if (paymentRoute.provider === "bank_transfer") {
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
    return {
      ok: true,
      authorization_url: `${returnOrigin}/payment/bank/${created.id}`,
      access_code: "",
      reference: created.id,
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
      redirectUrl: `${returnOrigin}/payment/success`,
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
