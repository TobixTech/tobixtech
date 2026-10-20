import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { calculateSharedPricing, getActiveFeeSettings } from "@/lib/payment-pricing"
import { resolvePaymentRoute } from "@/lib/payment-routing"

export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const accommodationId = String(body.accommodationId || "").trim()
    const rentAmount = Number(body.rentAmount)
    const personCode = String(body.personCode || "").trim().toUpperCase()
    if (!accommodationId || !personCode || !Number.isSafeInteger(rentAmount) || rentAmount <= 0) {
      return NextResponse.json({ error: "Accommodation, booking code, and a valid rent amount are required" }, { status: 400 })
    }
    const db = createServiceClient()
    const { data: code, error: codeError } = await db.from("agreement_codes").select("id, accommodation_id, group_id, slot_number, share_amount, payment_status").eq("code", personCode).maybeSingle()
    if (codeError) throw new Error(`Unable to load booking code: ${codeError.message}`)
    if (!code || code.accommodation_id !== accommodationId) return NextResponse.json({ error: "Booking code does not match this accommodation" }, { status: 400 })
    if (code.payment_status === "paid") return NextResponse.json({ error: "This booking is already paid" }, { status: 409 })

    const [{ data: accommodation, error: accommodationError }, settings] = await Promise.all([
      db.from("accommodations").select("lister_commission_amount").eq("id", accommodationId).maybeSingle(),
      getActiveFeeSettings(),
    ])
    if (accommodationError) throw new Error(`Unable to load accommodation fees: ${accommodationError.message}`)

    let isShared = false
    let pricingOverride: ReturnType<typeof calculateSharedPricing> | undefined
    if (code.group_id) {
      const { data: group, error: groupError } = await db
        .from("booking_groups")
        .select("total_price, max_occupants")
        .eq("id", code.group_id)
        .maybeSingle()
      if (groupError) throw new Error(`Unable to load shared booking details: ${groupError.message}`)
      const occupantCount = Number(group?.max_occupants ?? 1)
      isShared = occupantCount > 1
      if (isShared) {
        pricingOverride = calculateSharedPricing({
          rentAmount: Number(group?.total_price ?? 0),
          listerCommissionAmount: accommodation?.lister_commission_amount,
          settings,
          occupantCount,
          slotNumber: Number(code.slot_number ?? 1),
        })
      }
    }

    const route = await resolvePaymentRoute({
      accommodationId,
      rentAmount: Number(code.share_amount || rentAmount),
      isShared,
      listerCommissionAmount: accommodation?.lister_commission_amount,
      pricingOverride,
    })
    return NextResponse.json({ provider: route.provider, reason: route.reason, pricing: route.pricing, bankAccount: route.bankAccount, shared: isShared })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to resolve payment route" }, { status: 500 })
  }
}
