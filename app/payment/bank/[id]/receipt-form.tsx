"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Check, CheckCircle2, Copy, FileCheck2, Loader2, UploadCloud } from "lucide-react"
import { EmailGateModal } from "@/components/email-gate-modal"

export function BankPaymentSignIn() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  return <main className="mx-auto max-w-xl px-4 py-10">
    <h1 className="text-2xl font-bold">Sign in to open your bank transfer</h1>
    <p className="mt-3 text-muted-foreground">Use the same verified student email you use in UniBix.</p>
    <button type="button" onClick={() => setOpen(true)}
      className="mt-5 min-h-11 rounded-xl bg-cyan-300 px-4 font-semibold text-slate-950">Verify my student email</button>
    {open && <EmailGateModal context="booking" onComplete={() => { setOpen(false); router.refresh() }} />}
  </main>
}

export default function BankReceiptForm({
  paymentId,
  initialStatus,
  hasSubmittedReceipt,
}: {
  paymentId: string
  initialStatus: string
  hasSubmittedReceipt: boolean
}) {
  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState(initialStatus)
  const [submitted, setSubmitted] = useState(hasSubmittedReceipt)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function submit() {
    if (!file) {
      setError("Choose your transfer receipt first.")
      return
    }

    setBusy(true)
    setError("")
    try {
      const form = new FormData()
      form.set("paymentId", paymentId)
      form.set("file", file)
      const response = await fetch("/api/payments/bank/receipt", { method: "POST", body: form })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? "Could not submit receipt")

      setStatus("pending")
      setSubmitted(true)
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ""
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not submit receipt")
    } finally {
      setBusy(false)
    }
  }

  if (status === "approved") {
    return (
      <section className="rounded-3xl border border-emerald-300/20 bg-emerald-300/[0.07] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 size={21} className="mt-0.5 shrink-0 text-emerald-300" />
          <div>
            <h2 className="font-semibold text-emerald-100">Payment approved</h2>
            <p className="mt-1 text-sm leading-6 text-emerald-100/70">Your transfer has been confirmed. Tobix will notify you with the next booking steps.</p>
          </div>
        </div>
      </section>
    )
  }

  if (submitted && status !== "rejected") {
    return (
      <section className="rounded-3xl border border-amber-200/15 bg-amber-200/[0.06] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <FileCheck2 size={21} className="mt-0.5 shrink-0 text-amber-200" />
          <div>
            <h2 className="font-semibold text-amber-100">Receipt received</h2>
            <p className="mt-1 text-sm leading-6 text-amber-100/70">Your transfer proof is waiting for review. We’ll update your booking when the payment is confirmed.</p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="rounded-3xl border border-white/[0.09] bg-[#0d1929] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-200/[0.08] text-cyan-100"><UploadCloud size={19} /></div>
        <div>
          <h2 className="font-semibold">Upload transfer receipt</h2>
          <p className="mt-1 text-xs leading-5 text-slate-400">JPG, PNG, WEBP, or PDF · maximum 8 MB</p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        onChange={event => {
          setFile(event.target.files?.[0] ?? null)
          setError("")
        }}
        className="sr-only"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="mt-5 flex min-h-24 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.025] px-4 text-center transition hover:border-cyan-200/35 hover:bg-cyan-200/[0.04]"
      >
        {file ? <FileCheck2 size={21} className="text-emerald-200" /> : <UploadCloud size={21} className="text-cyan-100" />}
        <span className="mt-2 text-sm font-medium text-white">{file?.name ?? "Choose receipt file"}</span>
        <span className="mt-1 text-[11px] text-slate-500">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · click to change` : "Select a clear transfer confirmation"}</span>
      </button>

      {error && <p role="alert" className="mt-3 rounded-xl border border-rose-300/15 bg-rose-300/[0.06] px-3 py-2.5 text-sm text-rose-200">{error}</p>}
      <button
        type="button"
        onClick={() => void submit()}
        disabled={busy || !file}
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
        {busy ? "Submitting receipt…" : "Submit transfer receipt"}
      </button>
      <p className="mt-3 text-center text-[11px] leading-5 text-slate-500">Your booking is not confirmed until the transfer is verified.</p>
    </section>
  )
}

export function CopyAccountNumber({ accountNumber }: { accountNumber: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(accountNumber)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch (copyError) {
      console.error("[bank-payment] account number copy failed", copyError)
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/[0.09]"
    >
      {copied ? <Check size={13} className="text-emerald-200" /> : <Copy size={13} />}
      {copied ? "Copied" : "Copy"}
    </button>
  )
}
