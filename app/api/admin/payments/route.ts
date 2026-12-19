import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { verifyAdminSession } from "@/lib/admin-auth"
import { sendPaymentConfirmation } from "@/lib/email"

export const runtime = "nodejs"

export async function GET() {
  const auth = await verifyAdminSession()
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const db = createServiceClient()
  const [{ data: accounts }, { data: payments }] = await Promise.all([
    db.from("payment_bank_accounts").select("*").order("created_at", { ascending: true }),
    db.from("booking_payments").select("id,person_code,payer_name,payer_email,amount,currency,receipt_url,receipt_status,receipt_note,created_at,verified_at,bank_account_id").eq("payment_method", "bank_transfer").order("created_at", { ascending: false }).limit(100),
  ])
  return NextResponse.json({ accounts: accounts || [], payments: payments || [] })
}

export async function PATCH(req: NextRequest) {
  const auth = await verifyAdminSession()
  if (!auth.valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const db = createServiceClient()
  if (body.kind === "account") {
    const fields = { label: String(body.label || "").trim(), bank_name: String(body.bankName || "").trim(), account_name: String(body.accountName || "").trim(), account_number: String(body.accountNumber || "").replace(/\s/g, ""), is_active: body.isActive !== false }
    if (!fields.label || !fields.bank_name || !fields.account_name || !/^\d{10}$/.test(fields.account_number)) return NextResponse.json({ error: "Provide a label, bank, account name, and 10-digit account number" }, { status: 400 })
    const { count } = await db.from("payment_bank_accounts").select("id", { count: "exact", head: true })
    if (!body.id && (count || 0) >= 3) return NextResponse.json({ error: "You can configure at most three bank accounts" }, { status: 400 })
    const result = body.id ? await db.from("payment_bank_accounts").update(fields).eq("id", body.id) : await db.from("payment_bank_accounts").insert(fields)
    if (result.error) return NextResponse.json({ error: result.error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }
  if (body.kind === "review") {
    const status = body.status === "approved" ? "approved" : body.status === "rejected" ? "rejected" : null
    if (!status || !body.paymentId) return NextResponse.json({ error: "A valid review status is required" }, { status: 400 })
    const { data: candidate, error: candidateError } = await db.from("booking_payments")
      .select("id, group_id, person_code, payer_name, payer_email, amount, receipt_url, metadata")
      .eq("id",body.paymentId).eq("payment_method","bank_transfer").maybeSingle()
    if (candidateError) return NextResponse.json({ error: "Could not verify the booking." }, { status: 503 })
    if (candidate?.group_id) {
      const { data: issuance, error: issuanceError } = await db.from("verified_shared_booking_issuances")
        .select("group_id").eq("group_id",candidate.group_id).maybeSingle()
      if (issuanceError) return NextResponse.json({ error: "Could not verify the booking." }, { status: 503 })
      if (issuance) return NextResponse.json({ error: "Verified shared rooms require reconciled Kora payments." }, { status: 409 })
    }
    const note = String(body.note || "").slice(0, 1000)
    let payment: Pick<NonNullable<typeof candidate>, "id" | "person_code" | "payer_name" | "payer_email" | "amount" | "receipt_url"> | null
    if (status === "approved" && candidate?.metadata?.source === "unibix") {
      const { data: outcome, error } = await db.rpc("unibix_reconcile_solo_bank_payment", {
        p_payment: candidate.id, p_staff: auth.user.id, p_note: note,
      })
      if (error) return NextResponse.json({ error: "Could not reconcile the payment." }, { status: 503 })
      if (outcome === "already") return NextResponse.json({ ok: true, notified: false })
      if (outcome !== "paid") return NextResponse.json({ error: "Could not settle this booking. Check the receipt and confirm room availability." }, { status: 409 })
      payment = candidate
    } else {
      const update = { receipt_status: status, receipt_note: note, verified_at: new Date().toISOString(), verified_by: auth.user.id, ...(status === "approved" ? { status: "success" } : {}) }
      const { data, error } = await db.from("booking_payments").update(update).eq("id", body.paymentId).eq("payment_method", "bank_transfer").eq("receipt_status", "pending").select("id, person_code, payer_name, payer_email, amount, receipt_url").maybeSingle()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      if (!data) return NextResponse.json({ error: "Payment was already reviewed or could not be found" }, { status: 409 })
      payment = data
    }

    if (status === "approved") {
      const { data: booking } = await db.from("chat_histories").select("session_id, accommodation_id, accommodation_name, agreement_code").eq("agreement_code", payment.person_code).maybeSingle()
      if (booking) {
        await db.from("student_lister_messages").insert({
          session_id: booking.session_id,
          accommodation_id: booking.accommodation_id,
          sender: "system",
          kind: "payment_confirmed",
          body: "Payment confirmed by Tobix Tech. Your booking is now marked as paid.",
          metadata: { payment_id: payment.id, amount: payment.amount, booking_code: payment.person_code },
        })
        await db.from("chat_histories").update({ updated_at: new Date().toISOString(), student_unread: 1, lister_unread: 1 }).eq("session_id", booking.session_id).eq("accommodation_id", booking.accommodation_id)
      }

      if (payment.payer_email && payment.receipt_url) {
        await sendPaymentConfirmation(payment.payer_email, {
          name: payment.payer_name || "Student",
          amount: Number(payment.amount || 0),
          bookingCode: payment.person_code,
          accommodationName: booking?.accommodation_name || "FUOYE accommodation",
          receiptUrl: payment.receipt_url,
        })
      }
    }
    return NextResponse.json({ ok: true, notified: status === "approved" })
  }
  return NextResponse.json({ error: "Unknown payment action" }, { status: 400 })
}
