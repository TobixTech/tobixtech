import { BOOKING_UUID, verifiedBookingUser } from "@/lib/booking-owner"
import { uploadStoredFile } from "@/lib/media/service"
import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

const MAX_SIZE = 4 * 1024 * 1024
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"])

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const paymentId = String(form.get("paymentId") || "").trim()
    const file = form.get("file")
    if (!BOOKING_UUID.test(paymentId) || !(file instanceof File)) return NextResponse.json({ error: "Payment and receipt file are required" }, { status: 400 })
    if (!TYPES.has(file.type)) return NextResponse.json({ error: "Upload a JPG, PNG, WEBP, or PDF receipt" }, { status: 400 })
    if (file.size <= 0 || file.size > MAX_SIZE) return NextResponse.json({ error: "Receipt must be smaller than 4MB" }, { status: 400 })
    const db = createServiceClient()
    const { data: payment, error: paymentError } = await db.from("booking_payments")
      .select("id, payment_method, receipt_status, agreement_code_id, group_id, receipt_url")
      .eq("id", paymentId).maybeSingle()
    if (paymentError) return NextResponse.json({ error: "Could not verify payment" }, { status: 503 })
    if (!payment || payment.payment_method !== "bank_transfer") return NextResponse.json({ error: "Bank-transfer payment not found" }, { status: 404 })

    let groupId = payment.group_id
    if (payment.agreement_code_id) {
      const { data: agreement, error } = await db.from("agreement_codes")
        .select("auth_user_id, group_id").eq("id", payment.agreement_code_id).maybeSingle()
      if (error || !agreement || (groupId && groupId !== agreement.group_id)) {
        return NextResponse.json({ error: "Could not verify payment booking" }, { status: 503 })
      }
      if (agreement.auth_user_id && (await verifiedBookingUser())?.id !== agreement.auth_user_id) {
        return NextResponse.json({ error: "Bank-transfer payment not found" }, { status: 404 })
      }
      groupId = agreement.group_id
    }
    if (groupId) {
      const { data: issuance, error } = await db.from("verified_shared_booking_issuances")
        .select("group_id").eq("group_id", groupId).maybeSingle()
      if (error) return NextResponse.json({ error: "Could not verify booking settlement mode" }, { status: 503 })
      if (issuance) return NextResponse.json({ error: "Bank receipts are unavailable for verified shared bookings" }, { status: 409 })
    }
    if (payment.receipt_status === "approved") return NextResponse.json({ error: "This receipt has already been approved" }, { status: 409 })
    const stored = await uploadStoredFile(file,"receipt")
    if (!stored) return NextResponse.json({ error: "Receipt storage is temporarily unavailable" }, { status: 503 })
    let update = db.from("booking_payments").update({ receipt_url: stored.url, receipt_status: "pending", receipt_note: null })
      .eq("id", paymentId).eq("payment_method", "bank_transfer")
    update = payment.receipt_status === null ? update.is("receipt_status", null) : update.eq("receipt_status", payment.receipt_status)
    update = payment.receipt_url === null ? update.is("receipt_url", null) : update.eq("receipt_url", payment.receipt_url)
    const { data: saved, error } = await update.select("id").maybeSingle()
    if (error) return NextResponse.json({ error: "Could not save receipt" }, { status: 500 })
    if (!saved) return NextResponse.json({ error: "Receipt changed; refresh payment before trying again" }, { status: 409 })
    return NextResponse.json({ ok: true, status: "pending" })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Receipt upload failed" }, { status: 500 })
  }
}
