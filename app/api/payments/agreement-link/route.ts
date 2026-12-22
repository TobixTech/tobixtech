import { NextRequest, NextResponse } from "next/server"
import { initializePaystackPayment } from "@/lib/paystack-init"
import { createServiceClient } from "@/lib/supabase/service"
import { verifiedBookingUser } from "@/lib/booking-owner"

export const runtime = "nodejs"

export async function GET(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" }
  const empty = () => NextResponse.json({ paymentUrl: null }, { headers })
  const personCode = request.nextUrl.searchParams.get("code")?.trim().toUpperCase()
  if (!personCode) return empty()
  const db = createServiceClient()
  const { data: booking, error: bookingError } = await db
    .from("agreement_codes")
    .select("id, auth_user_id")
    .eq("code", personCode)
    .maybeSingle()
  if (bookingError || !booking) return empty()
  if (booking.auth_user_id && (await verifiedBookingUser())?.id !== booking.auth_user_id) return empty()
  const { data } = await db
    .from("booking_payments")
    .select("authorization_url, paystack_reference, status")
    .eq("agreement_code_id", booking.id)
    .in("status", ["pending", "awaiting_receipt", "paid", "successful", "completed"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  return NextResponse.json({
    paymentUrl: data?.authorization_url ?? null,
    reference: data?.paystack_reference ?? null,
    status: data?.status ?? null,
  }, { headers })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const personCode = String(body.personCode ?? "").trim().toUpperCase()
    if (!personCode) {
      return NextResponse.json({ error: "A booking code is required" }, { status: 400 })
    }

    const result = await initializePaystackPayment({
      fromApp: new URL(request.url).origin === "https://app.unibix.com.ng",
      personCode,
      payerEmail: body.payerEmail,
      payerName: body.payerName,
      payerWhatsapp: body.payerWhatsapp,
      source: "booking_page",
    })

    if (!result.ok) {
      return NextResponse.json({ error: result.error, details: result.details }, { status: result.status })
    }

    return NextResponse.json({
      paymentUrl: result.authorization_url,
      reference: result.reference,
      amount: result.amount,
      pricing: result.pricing,
      personCode: result.person_code,
    })
  } catch (error) {
    console.error("[v0] Agreement payment link failed", error)
    return NextResponse.json({ error: "Unable to generate payment link" }, { status: 500 })
  }
}
