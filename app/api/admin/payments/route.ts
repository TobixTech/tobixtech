import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { verifyAdminSession } from "@/lib/admin-auth"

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
    const update = { receipt_status: status, receipt_note: String(body.note || "").slice(0, 1000), verified_at: new Date().toISOString(), verified_by: auth.user.id, ...(status === "approved" ? { status: "success" } : {}) }
    const { error } = await db.from("booking_payments").update(update).eq("id", body.paymentId).eq("payment_method", "bank_transfer").eq("receipt_status", "pending")
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: "Unknown payment action" }, { status: 400 })
}
