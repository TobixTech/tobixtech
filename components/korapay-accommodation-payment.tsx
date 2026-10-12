"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatNaira, type PricingBreakdown } from "@/lib/payment-pricing"

type Props = { personCode: string; payerEmail?: string; payerName?: string; source?: string }

export function KorapayAccommodationPayment({ personCode, payerEmail, payerName, source = "web" }: Props) {
  const [pricing, setPricing] = useState<PricingBreakdown | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [email, setEmail] = useState(payerEmail ?? "")

  async function startPayment() {
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter a valid email address for Korapay checkout")
      return
    }
    setBusy(true); setError("")
    try {
      const response = await fetch("/api/korapay/accommodation/initialize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ personCode, payerEmail: email.trim().toLowerCase(), payerName, source }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Unable to prepare payment")
      if (!data.authorization_url || !data.pricing) throw new Error("Korapay did not return a complete payment summary")
      setPricing({ ...data.pricing, authorizationUrl: data.authorization_url } as PricingBreakdown & { authorizationUrl: string })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment could not be prepared")
    } finally {
      setBusy(false)
    }
  }

  function continueToCheckout() {
    const url = (pricing as PricingBreakdown & { authorizationUrl?: string } | null)?.authorizationUrl
    if (url) window.location.assign(url)
  }

  return <div className="space-y-3">
    {pricing && <div className="rounded-lg border p-3 text-sm space-y-1">
      <div className="flex justify-between"><span>Rent</span><span>{formatNaira(pricing.rentAmount)}</span></div>
      <div className="flex justify-between"><span>Platform fee</span><span>{formatNaira(pricing.platformFee)}</span></div>
      <div className="flex justify-between"><span>VAT</span><span>{formatNaira(pricing.vat)}</span></div>
      <div className="flex justify-between"><span>Processing fee</span><span>{formatNaira(pricing.processingFee)}</span></div>
      <div className="flex justify-between border-t pt-2 font-semibold"><span>Total</span><span>{formatNaira(pricing.totalAmount)}</span></div>
    </div>}
    {!pricing && (
      <label className="block space-y-1 text-sm">
        <span className="text-slate-300">Payer email for checkout</span>
        <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" />
      </label>
    )}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button onClick={pricing ? continueToCheckout : startPayment} disabled={busy || !personCode}>
      {busy ? "Preparing payment summary..." : pricing ? "Continue to secure checkout" : "Review payment total"}
    </Button>
  </div>
}
