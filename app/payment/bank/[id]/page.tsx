import { notFound } from "next/navigation"
import { createServiceClient } from "@/lib/supabase/service"
import BankReceiptForm from "./receipt-form"

export const dynamic = "force-dynamic"

export default async function BankPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = createServiceClient()
  const { data: payment } = await db.from("booking_payments").select("id, person_code, amount, rent_amount, platform_fee, processing_fee, vat_amount, payment_status, status, receipt_status, agreement_code_id, group_id, metadata").eq("id", id).eq("payment_method", "bank_transfer").maybeSingle()
  if (!payment) notFound()

  const { data: code } = await db.from("agreement_codes").select("code, accommodation_name, occupant_name, share_amount").eq("id", payment.agreement_code_id).maybeSingle()
  const accountId = (payment.metadata as { bank_account_id?: string } | null)?.bank_account_id
  const accountQuery = accountId
    ? db.from("payment_bank_accounts").select("bank_name, account_name, account_number, label").eq("id", accountId).maybeSingle()
    : db.from("payment_bank_accounts").select("bank_name, account_name, account_number, label").eq("is_active", true).order("created_at", { ascending: true }).limit(1).maybeSingle()
  const { data: account } = await accountQuery
  if (!account) notFound()

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <section className="mx-auto max-w-xl space-y-6">
        <header><p className="text-sm text-muted-foreground">Tobix accommodation payment</p><h1 className="mt-2 text-3xl font-semibold">Bank transfer payment</h1></header>
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <p className="text-sm text-muted-foreground">Agreement code</p><p className="font-mono text-lg font-semibold">{code?.code ?? payment.person_code}</p>
          <p className="text-sm text-muted-foreground">{code?.accommodation_name ?? "Accommodation"}</p>
          <div className="border-t border-border pt-3 text-sm space-y-2"><p>Rent: NGN {Number(payment.rent_amount ?? code?.share_amount ?? 0).toLocaleString()}</p><p>Platform fee: NGN {Number(payment.platform_fee ?? 0).toLocaleString()}</p><p>Processing fee: NGN {Number(payment.processing_fee ?? 0).toLocaleString()}</p><p>VAT: NGN {Number(payment.vat_amount ?? 0).toLocaleString()}</p><p className="font-semibold">Total payable: NGN {Number(payment.amount).toLocaleString()}</p></div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">Transfer to this account</p><p className="mt-3 text-lg font-semibold">{account.bank_name}</p><p>{account.account_name}</p><p className="mt-2 font-mono text-2xl tracking-wider">{account.account_number}</p></div>
        <BankReceiptForm paymentId={payment.id} initialStatus={payment.receipt_status ?? "not_submitted"} />
      </section>
    </main>
  )
}
