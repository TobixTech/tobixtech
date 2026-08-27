"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { formatNaira, type PricingBreakdown } from "@/lib/payment-pricing"

type Props = { personCode: string; payerEmail?: string; payerName?: string; source?: string }

export function KorapayAccommodationPayment({ personCode, payerEmail, payerName, source = "web" }: Props) {
  const [pricing, setPricing] = useState<PricingBreakdown | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function startPayment() {
    setBusy(true); setError("")
    try {
      const response = await fetch("/api/korapay/accommodation/initialize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ personCode, ...(payerEmail ? { payerEmail } : {}), payerName, source }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Unable to start payment")
      setPricing(data.pricing)
      if (!data.authorization_url) throw new Error("Korapay did not return a checkout link")
      window.location.assign(data.authorization_url)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment could not be started")
      setBusy(false)
    }
  }

  return <div className="space-y-3">
    {pricing && <div className="rounded-lg border p-3 text-sm space-y-1">
      <div className="flex justify-between"><span>Rent</span><span>{formatNaira(pricing.rentAmount)}</span></div>
      <div className="flex justify-between"><span>Platform fee</span><span>{formatNaira(pricing.platformFee)}</span></div>
      <div className="flex justify-between"><span>VAT</span><span>{formatNaira(pricing.vat)}</span></div>
      <div className="flex justify-between"><span>Processing fee</span><span>{formatNaira(pricing.processingFee)}</span></div>
      <div className="flex justify-between border-t pt-2 font-semibold"><span>Total</span><span>{formatNaira(pricing.totalAmount)}</span></div>
    </div>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button onClick={startPayment} disabled={busy || !payerEmail || !personCode}>{busy ? "Opening secure checkout..." : "Pay with Korapay"}</Button>
  </div>
}
