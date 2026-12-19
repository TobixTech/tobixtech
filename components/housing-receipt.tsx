"use client"

import * as React from "react"

// Supply only the owner's payment from the existing authenticated receipt lookup.
// savePrivateReceipt must download this exact transaction through the existing private flow.
type HousingReceiptProps = {
  payment: {
    id: string
    status: string
    verified_at?: string | null
    paid_at: string | null
    created_at?: string | null
    currency: string
    amount: number | null
    rent_amount: number | null
    platform_fee_amount: number | null
    processing_fee_amount: number | null
    vat_amount: number | null
    reference: string | null
  }
  hostel: string
  room?: string | null
  bookingCode: string
  savePrivateReceipt: () => void
  saving?: boolean
}

const formatAmount = (amount: number | null, currency: string) =>
  currency === "NGN" && amount !== null && Number.isFinite(amount) && amount >= 0
    ? new Intl.NumberFormat("en-NG", { style: "currency", currency, minimumFractionDigits: 0 }).format(amount)
    : "Unavailable"

const styles = `
.ub-receipt,.ub-receipt *{box-sizing:border-box}
.ub-receipt{width:100%;max-width:30rem;margin:0 auto 1.5rem;overflow-wrap:anywhere;border:1px solid #cddad6;border-radius:18px;overflow:hidden;background:#fff;color:#122e2b;font:400 1rem/1.45 system-ui,sans-serif}
.ub-receipt header{padding:22px;background:#103c37;color:white}
.ub-receipt header p,.ub-receipt h2,.ub-receipt dl,.ub-receipt dd{margin:0}
.ub-receipt header small{color:#c8ede2;letter-spacing:.05em}
.ub-receipt h2{margin:14px 0 4px;font-size:1.15rem;color:white}
.ub-receipt header strong{display:block;font-size:2rem;line-height:1.2;font-variant-numeric:tabular-nums}
.ub-receipt .body{padding:20px}
.ub-receipt h3{margin:0 0 12px;font-size:1rem}
.ub-receipt dl{margin-bottom:16px}
.ub-receipt dl div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:10px;padding:7px 0;border-bottom:1px solid #e2ebe8}
.ub-receipt dt{color:#49605c}
.ub-receipt dd{text-align:right}
.ub-receipt code{font-size:.85rem}
.ub-receipt button{width:100%;min-height:46px;border:0;border-radius:10px;background:#103c37;color:white;font:600 1rem system-ui;cursor:pointer}
.ub-receipt button:focus-visible{outline:3px solid #117966;outline-offset:2px}
.ub-receipt .notice{background:#fff1ca;color:#573c07;padding:12px;border-radius:8px;margin:0 0 16px}
`

export function HousingReceipt({payment, hostel, room, bookingCode, savePrivateReceipt, saving}: HousingReceiptProps) {
  const settlement = [payment.paid_at, payment.verified_at].find(value => value && Number.isFinite(Date.parse(value)))
  const paid = Boolean(settlement && ["paid", "successful", "completed"].includes(payment.status)
    && payment.currency === "NGN" && Number.isFinite(payment.amount) && (payment.amount ?? 0) > 0)
  const status = paid ? "Payment confirmed" : ["failed","cancelled","expired","refunded","reversed"].includes(payment.status)
    ? "Payment " + payment.status : "Awaiting verification"
  const stamp = paid ? settlement : payment.created_at
  const date = stamp && Number.isFinite(Date.parse(stamp)) ? new Intl.DateTimeFormat("en-NG", {
    timeZone:"Africa/Lagos", dateStyle:"medium", timeStyle:"short"
  }).format(new Date(stamp)) + " WAT" : "Unavailable"
  const items = [["Rent", payment.rent_amount], ["Platform fee", payment.platform_fee_amount],
    ["Processing fee", payment.processing_fee_amount], ["VAT", payment.vat_amount]] as const
  return <article className="ub-receipt" aria-label="Housing payment record">
    <style>{styles}</style>
    <header><small>UniBix · TobixFuoye Housing</small><h2>{status}</h2>
      <p>{paid ? "Total paid" : "Confirmed amount paid"}</p>
      <strong>{paid ? formatAmount(payment.amount, payment.currency) : "Unconfirmed"}</strong>
    </header>
    <div className="body">
      {!paid && <p className="notice">A payment receipt is available after confirmation. A transfer slip alone does not confirm payment.</p>}
      <h3>{hostel}</h3><dl>
        {room && <div><dt>Room</dt><dd>{room}</dd></div>}
        <div><dt>Booking code</dt><dd><code>{bookingCode}</code></dd></div>
        <div><dt>{payment.reference ? "Payment reference" : "Receipt ID"}</dt><dd><code>{payment.reference || payment.id}</code></dd></div>
        <div><dt>{paid ? "Payment date" : "Created"}</dt><dd>{date}</dd></div>
      </dl><h3>{paid ? "Payment breakdown" : "Quoted charges"}</h3>
      <dl>{items.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{formatAmount(value,payment.currency)}</dd></div>)}
      {!paid && <div><dt>Quoted total</dt><dd>{formatAmount(payment.amount,payment.currency)}</dd></div>}</dl>
      {paid && <button type="button" disabled={saving} onClick={savePrivateReceipt}>{saving ? "Preparing receipt…" : "Download receipt"}</button>}
    </div>
  </article>
}
