import { put } from "@vercel/blob"
import { randomUUID } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

const MAX_SIZE = 8 * 1024 * 1024
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"])

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const paymentId = String(form.get("paymentId") || "").trim()
    const file = form.get("file")
    if (!paymentId || !(file instanceof File)) return NextResponse.json({ error: "Payment and receipt file are required" }, { status: 400 })
    if (!TYPES.has(file.type)) return NextResponse.json({ error: "Upload a JPG, PNG, WEBP, or PDF receipt" }, { status: 400 })
    if (file.size <= 0 || file.size > MAX_SIZE) return NextResponse.json({ error: "Receipt must be smaller than 8MB" }, { status: 400 })
    const db = createServiceClient()
    const { data: payment } = await db.from("booking_payments").select("id, payment_method, receipt_status").eq("id", paymentId).maybeSingle()
    if (!payment || payment.payment_method !== "bank_transfer") return NextResponse.json({ error: "Bank-transfer payment not found" }, { status: 404 })
    if (payment.receipt_status === "approved") return NextResponse.json({ error: "This receipt has already been approved" }, { status: 409 })
    const blob = await put(`payment-receipts/${paymentId}/${randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`, file, { access: "private", contentType: file.type, addRandomSuffix: false })
    const { error } = await db.from("booking_payments").update({ receipt_url: blob.pathname, receipt_status: "pending", receipt_note: null }).eq("id", paymentId)
    if (error) return NextResponse.json({ error: "Could not save receipt" }, { status: 500 })
    return NextResponse.json({ ok: true, status: "pending" })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Receipt upload failed" }, { status: 500 })
  }
}
