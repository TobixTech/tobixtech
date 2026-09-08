"use client"

import { useState } from "react"

export default function BankReceiptForm({ paymentId, initialStatus }: { paymentId: string; initialStatus: string }) {
  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState(initialStatus)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  async function submit() {
    if (!file) return setError("Choose your transfer receipt first.")
    setBusy(true); setError("")
    const form = new FormData(); form.set("paymentId", paymentId); form.set("file", file)
    const response = await fetch("/api/payments/bank/receipt", { method: "POST", body: form })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) setError(data.error ?? "Could not submit receipt")
    else {
      setStatus("pending")
      setFile(null)
    }
    setBusy(false)
  }
  return <div className="rounded-2xl border border-border bg-card p-5 space-y-4"><div><h2 className="font-semibold">Upload transfer proof</h2><p className="mt-1 text-sm text-muted-foreground">JPG, PNG, WEBP, or PDF up to 8MB.</p></div>{status === "approved" ? <p className="text-sm text-emerald-600">Payment approved. Tobix will notify you with the confirmation.</p> : <><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm" /><button onClick={submit} disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">{busy ? "Submitting…" : "Submit receipt"}</button>{status === "pending" && <p className="text-sm text-amber-600">Receipt submitted for admin review.</p>}{error && <p className="text-sm text-destructive">{error}</p>}</>}</div>
}
