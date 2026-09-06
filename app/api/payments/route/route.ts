import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { resolvePaymentRoute } from "@/lib/payment-routing"

export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const accommodationId = String(body.accommodationId || "").trim()
    const rentAmount = Number(body.rentAmount)
    const personCode = String(body.personCode || "").trim().toUpperCase()
    const isShared = Boolean(body.isShared)
    if (!accommodationId || !personCode || !Number.isSafeInteger(rentAmount) || rentAmount <= 0) {
      return NextResponse.json({ error: "Accommodation, booking code, and a valid rent amount are required" }, { status: 400 })
    }
    const db = createServiceClient()
    const { data: code } = await db.from("agreement_codes").select("id, accommodation_id, group_id, share_amount, payment_status").eq("code", personCode).maybeSingle()
    if (!code || code.accommodation_id !== accommodationId) return NextResponse.json({ error: "Booking code does not match this accommodation" }, { status: 400 })
    if (code.payment_status === "paid") return NextResponse.json({ error: "This booking is already paid" }, { status: 409 })
    const route = await resolvePaymentRoute({ accommodationId, rentAmount: Number(code.share_amount || rentAmount), isShared, listerCommissionAmount: null })
    return NextResponse.json({ provider: route.provider, reason: route.reason, pricing: route.pricing, bankAccount: route.bankAccount, shared: isShared })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to resolve payment route" }, { status: 500 })
  }
}
