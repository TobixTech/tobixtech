import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Building2, ShieldCheck } from "lucide-react"
import { createServiceClient } from "@/lib/supabase/service"
import { calculatePricing, formatNaira, getActiveFeeSettings } from "@/lib/payment-pricing"
import { detectAgreedRent } from "@/lib/agreement-code"
import { BOOKING_UUID, verifiedBookingUser } from "@/lib/booking-owner"
import BankReceiptForm, { BankPaymentSignIn, CopyAccountNumber } from "./receipt-form"

export const dynamic = "force-dynamic"

export default async function BankPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!BOOKING_UUID.test(id)) notFound()
  const db = createServiceClient()
  const { data: payment } = await db
    .from("booking_payments")
    .select("id, person_code, amount, rent_amount, platform_fee, processing_fee, vat_amount, status, receipt_status, receipt_url, agreement_code_id, group_id, metadata")
    .eq("id", id)
    .eq("payment_method", "bank_transfer")
    .maybeSingle()
  if (!payment) notFound()

  const { data: code } = await db
    .from("agreement_codes")
    .select("code, accommodation_id, accommodation_name, auth_user_id, share_amount, negotiated_price, payment_status, session_id, group_id")
    .eq("id", payment.agreement_code_id)
    .maybeSingle()

  if (payment.agreement_code_id && (!code || code.code !== payment.person_code || code.group_id !== payment.group_id)) notFound()
  if (code?.auth_user_id) {
    const viewer = await verifiedBookingUser()
    if (!viewer) return <BankPaymentSignIn />
    if (viewer.id !== code.auth_user_id) notFound()
  }

  let displayPayment = payment
  if (
    code?.session_id &&
    code.payment_status === "unpaid" &&
    payment.status === "awaiting_receipt" &&
    payment.receipt_status === "pending" &&
    !payment.receipt_url
  ) {
    const [{ data: chat, error: chatError }, { data: accommodation, error: accommodationError }, settings] = await Promise.all([
      db.from("chat_histories").select("messages").eq("session_id", code.session_id).eq("accommodation_id", code.accommodation_id).maybeSingle(),
      db.from("accommodations").select("lister_commission_amount").eq("id", code.accommodation_id).maybeSingle(),
      getActiveFeeSettings(),
    ])
    if (chatError) throw new Error(`Unable to verify the agreed rent: ${chatError.message}`)
    if (accommodationError) throw new Error(`Unable to load accommodation pricing: ${accommodationError.message}`)

    const agreedRent = detectAgreedRent(Array.isArray(chat?.messages) ? chat.messages : [])
    const storedRent = Number(payment.rent_amount ?? code.share_amount ?? code.negotiated_price ?? 0)
    if (agreedRent && agreedRent < storedRent) {
      const oldPricing = calculatePricing({ rentAmount: storedRent, settings })
      const correctedPricing = calculatePricing({
        rentAmount: agreedRent,
        listerCommissionAmount: accommodation?.lister_commission_amount,
        settings,
      })
      if (Number(payment.amount) === oldPricing.totalAmount && Number(code.negotiated_price) === storedRent) {
        const { data: group, error: groupError } = payment.group_id
          ? await db.from("booking_groups").select("max_occupants").eq("id", payment.group_id).maybeSingle()
          : { data: null, error: null }
        if (groupError) throw new Error(`Unable to check booking occupancy: ${groupError.message}`)

        if (Number(group?.max_occupants ?? 1) === 1) {
          const { data: repairedPayment, error: paymentRepairError } = await db
            .from("booking_payments")
            .update({
              amount: correctedPricing.totalAmount,
              rent_amount: correctedPricing.rentAmount,
              platform_fee: correctedPricing.platformFee,
              vat_amount: correctedPricing.vat,
              processing_fee: correctedPricing.processingFee,
              metadata: {
                ...((payment.metadata && typeof payment.metadata === "object") ? payment.metadata : {}),
                pricing_snapshot: correctedPricing.snapshot,
              },
            })
            .eq("id", payment.id)
            .eq("status", "awaiting_receipt")
            .eq("receipt_status", "pending")
            .is("receipt_url", null)
            .select("id")
            .maybeSingle()
          if (paymentRepairError) throw new Error(`Unable to update bank-transfer total: ${paymentRepairError.message}`)
          if (!repairedPayment) {
            throw new Error("The payment or receipt changed during correction. Reload the booking before continuing.")
          }

          const { data: repairedCode, error: codeRepairError } = await db
            .from("agreement_codes")
            .update({ negotiated_price: agreedRent, share_amount: agreedRent })
            .eq("id", payment.agreement_code_id)
            .eq("payment_status", "unpaid")
            .select("id")
            .maybeSingle()
          if (codeRepairError) throw new Error(`Unable to update booking rent: ${codeRepairError.message}`)
          if (!repairedCode) throw new Error("The booking status changed during correction. Contact support before continuing.")

          if (payment.group_id) {
            const { data: repairedGroup, error: groupRepairError } = await db
              .from("booking_groups")
              .update({ total_price: agreedRent, updated_at: new Date().toISOString() })
              .eq("id", payment.group_id)
              .eq("max_occupants", 1)
              .select("id")
              .maybeSingle()
            if (groupRepairError) throw new Error(`Unable to update booking total: ${groupRepairError.message}`)
            if (!repairedGroup) throw new Error("Unable to verify the corrected booking total.")
          }

          displayPayment = {
            ...payment,
            amount: correctedPricing.totalAmount,
            rent_amount: correctedPricing.rentAmount,
            platform_fee: correctedPricing.platformFee,
            vat_amount: correctedPricing.vat,
            processing_fee: correctedPricing.processingFee,
          }
        }
      }
    }
  }

  const accountId = (displayPayment.metadata as { bank_account_id?: string } | null)?.bank_account_id
  const accountQuery = accountId
    ? db.from("payment_bank_accounts").select("bank_name, account_name, account_number, label").eq("id", accountId).maybeSingle()
    : db.from("payment_bank_accounts").select("bank_name, account_name, account_number, label").eq("is_active", true).order("created_at", { ascending: true }).limit(1).maybeSingle()
  const { data: account } = await accountQuery
  if (!account) notFound()

  return (
    <main className="min-h-screen bg-[#07111f] px-4 py-8 text-white sm:py-12">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.09),transparent_42%)]" />
      <section className="relative mx-auto max-w-5xl">
        <Link href={`/booking/${encodeURIComponent(code?.code ?? displayPayment.person_code)}`} className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-200">
          <ArrowLeft size={16} /> Back to booking status
        </Link>

        <header className="mt-7 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">Tobix · secure booking payment</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Complete your bank transfer</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">Transfer the exact total shown below, then upload your receipt for confirmation.</p>
        </header>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0d1929] shadow-2xl shadow-black/20">
            <div className="border-b border-white/[0.07] px-5 py-5 sm:px-7">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Accommodation</p>
                  <h2 className="mt-1 truncate text-lg font-semibold">{code?.accommodation_name ?? "FUOYE accommodation"}</h2>
                  <p className="mt-2 text-xs text-slate-400">Booking code <span className="ml-1 font-mono font-semibold tracking-wide text-cyan-100">{code?.code ?? displayPayment.person_code}</span></p>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-cyan-200/15 bg-cyan-200/[0.07] text-cyan-200"><Building2 size={19} /></div>
              </div>
            </div>

            <div className="px-5 py-5 sm:px-7">
              <h3 className="text-sm font-semibold">Your payment breakdown</h3>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4 text-slate-300"><span>Annual rent</span><span className="tabular-nums">{formatNaira(Number(displayPayment.rent_amount ?? code?.share_amount ?? 0))}</span></div>
                <div className="flex justify-between gap-4 text-slate-300"><span>Platform fee</span><span className="tabular-nums">{formatNaira(Number(displayPayment.platform_fee ?? 0))}</span></div>
                <div className="flex justify-between gap-4 text-slate-300"><span>VAT</span><span className="tabular-nums">{formatNaira(Number(displayPayment.vat_amount ?? 0))}</span></div>
                <div className="flex justify-between gap-4 text-slate-300"><span>Processing fee</span><span className="tabular-nums">{formatNaira(Number(displayPayment.processing_fee ?? 0))}</span></div>
              </div>
              <div className="mt-5 flex items-end justify-between gap-4 border-t border-white/[0.08] pt-5">
                <div><p className="text-xs text-slate-400">Exact transfer amount</p><p className="mt-1 text-[11px] text-slate-500">Please do not round or deduct fees</p></div>
                <p className="text-right text-2xl font-bold tabular-nums tracking-tight text-cyan-100">{formatNaira(Number(displayPayment.amount))}</p>
              </div>
            </div>
          </section>

          <div className="space-y-5">
            <section className="rounded-3xl border border-cyan-200/15 bg-gradient-to-br from-cyan-300/[0.09] to-[#0d1929] p-5 sm:p-6">
              <div className="flex items-center gap-2 text-cyan-100"><Building2 size={17} /><h2 className="text-sm font-semibold">Transfer to this account</h2></div>
              <div className="mt-5 rounded-2xl border border-white/[0.08] bg-[#081321]/70 p-4">
                <p className="text-xs text-slate-400">{account.label ?? "Tobix payment account"}</p>
                <p className="mt-3 text-lg font-semibold">{account.bank_name}</p>
                <p className="mt-0.5 text-sm text-slate-300">{account.account_name}</p>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                  <p className="font-mono text-2xl tracking-[0.12em] text-white">{account.account_number}</p>
                  <CopyAccountNumber accountNumber={account.account_number} />
                </div>
              </div>
              <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-400"><ShieldCheck size={14} className="mt-0.5 shrink-0 text-emerald-300" />Only transfer the exact amount shown on this page. Your booking is confirmed after the receipt is reviewed.</p>
            </section>
            <BankReceiptForm
              paymentId={displayPayment.id}
              initialStatus={displayPayment.receipt_status ?? "not_submitted"}
              hasSubmittedReceipt={Boolean(displayPayment.receipt_url)}
            />
          </div>
        </div>
      </section>
    </main>
  )
}
