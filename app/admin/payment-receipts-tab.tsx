"use client"

import { useCallback, useEffect, useState } from "react"
import { Check, ExternalLink, RefreshCw, X } from "lucide-react"

type Payment = {
  id: string
  person_code: string | null
  payer_name: string | null
  payer_email: string | null
  amount: number
  currency: string
  receipt_url: string | null
  receipt_status: string
  receipt_note: string | null
  created_at: string
  verified_at: string | null
}

export function PaymentReceiptsTab() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [reviewing, setReviewing] = useState<string | null>(null)
  const [note, setNote] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const response = await fetch("/api/admin/payments", { cache: "no-store" })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) setError(data.error || "Could not load receipts")
    else setPayments(data.payments || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function review(paymentId: string, status: "approved" | "rejected") {
    setReviewing(paymentId)
    setError(null)
    const response = await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "review", paymentId, status, note: note[paymentId] || "" }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) setError(data.error || "Could not update receipt")
    else await load()
    setReviewing(null)
  }

  return <section className="space-y-5">
    <div className="flex items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold">Payment receipts</h2><p className="mt-1 text-xs text-slate-500">Review bank-transfer receipts uploaded from booking payment pages.</p></div>
      <button type="button" onClick={load} className="rounded-xl border border-slate-700 p-2 text-slate-400 hover:text-white" aria-label="Refresh receipts"><RefreshCw size={15} /></button>
    </div>
    {error && <p className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-300">{error}</p>}
    {loading ? <p className="py-12 text-center text-sm text-slate-500">Loading receipts...</p> : payments.length === 0 ? <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-500">No bank-transfer receipts have been uploaded.</div> : <div className="space-y-3">
      {payments.map((payment) => <article key={payment.id} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="font-semibold text-white">{payment.payer_name || "Unknown payer"}</p><p className="mt-1 text-xs text-slate-400">{payment.payer_email || "No email"} · Code: {payment.person_code || "—"}</p><p className="mt-2 text-sm text-cyan-300">{payment.currency} {Number(payment.amount || 0).toLocaleString()}</p></div>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${payment.receipt_status === "pending" ? "bg-amber-400/10 text-amber-300" : payment.receipt_status === "approved" ? "bg-emerald-400/10 text-emerald-300" : "bg-red-400/10 text-red-300"}`}>{payment.receipt_status}</span>
        </div>
        {payment.receipt_url && <a href={payment.receipt_url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-cyan-300 hover:text-cyan-200"><ExternalLink size={13} /> View uploaded receipt</a>}
        {payment.receipt_status === "pending" && <div className="mt-4 space-y-3"><textarea value={note[payment.id] || ""} onChange={(event) => setNote((current) => ({ ...current, [payment.id]: event.target.value }))} placeholder="Optional review note" className="min-h-20 w-full rounded-xl border border-slate-700 bg-slate-950/50 px-3 py-2 text-sm text-white placeholder:text-slate-600" /><div className="flex gap-2"><button type="button" disabled={reviewing === payment.id} onClick={() => review(payment.id, "approved")} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 disabled:opacity-50"><Check size={14} /> Approve receipt</button><button type="button" disabled={reviewing === payment.id} onClick={() => review(payment.id, "rejected")} className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/30 px-3 py-2 text-xs font-semibold text-red-300 disabled:opacity-50"><X size={14} /> Reject</button></div></div>}
      </article>)}
    </div>}
  </section>
}
