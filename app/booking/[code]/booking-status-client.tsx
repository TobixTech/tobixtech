"use client"

import { AccommodationStudyLink } from "@/components/accommodation-study-link"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  Home,
  Loader2,
  MapPin,
  MessageCircle,
  ShieldCheck,
  User,
  Users,
  XCircle,
} from "lucide-react"

type BookingGroup = {
  id: string
  group_code: string
  accommodation_id: string | null
  accommodation_name: string | null
  total_price: number
  max_occupants: number
  current_occupants: number
  status: "forming" | "complete" | "paid" | "cancelled" | "expired" | "merged"
  created_at: string
  expires_at: string
}

type Slot = {
  id: string
  code: string
  slot_number: number | null
  share_amount: number | null
  payment_status: "unpaid" | "paid" | "refunded" | null
  occupant_name: string | null
  occupant_whatsapp: string | null
  verified_by_name: string | null
  verification_image_url: string | null
  paid_at: string | null
}

type Accommodation = {
  id: string
  name: string
  location: string
  type: string
  landlord_whatsapp: string | null
  image_url: string | null
} | null

type PaymentReceipt = {
  reference: string | null
  amount: number
  currency: string
  status: string
  paid_at: string | null
  rent_amount: number | null
  platform_fee_amount: number | null
  vat_amount: number | null
  processing_fee_amount: number | null
  lister_commission_amount: number | null
  lister_payout_amount: number | null
}

interface Props {
  initialGroup: BookingGroup
  initialSlots: Slot[]
  accommodation: Accommodation
  enteredCode: string
  personalSlotNumber: number | null
  /**
   * Tobix WhatsApp Agent Bot number (digits only, E.164 minus +).
   * All "finalise payment" CTAs route here instead of to the landlord.
   */
  tobixBotWhatsapp: string
  /**
   * Set when the student visited using their OLD personal code that has
   * since been absorbed into a different group (mergedFromCode → group.group_code).
   * We show a clear banner explaining this.
   */
  mergedFromCode?: string
  paymentReceipt: PaymentReceipt | null
}

const formatReceiptAmount = (amount: number | null | undefined) =>
  `₦${Math.max(0, Number(amount ?? 0)).toLocaleString("en-NG")}`

const STATUS_LABEL: Record<string, string> = {
  forming: "Finding roommates",
  complete: "Awaiting payment",
  paid: "Fully paid",
  cancelled: "Cancelled",
  expired: "Expired",
  merged: "Merged",
}

export default function BookingStatusClient({
  initialGroup,
  initialSlots,
  accommodation,
  enteredCode,
  personalSlotNumber,
  tobixBotWhatsapp,
  mergedFromCode,
  paymentReceipt,
}: Props) {
  const [group, setGroup] = useState<BookingGroup>(initialGroup)
  const [slots, setSlots] = useState<Slot[]>(initialSlots)
  const [copied, setCopied] = useState(false)
  const [generatingPdf, setGeneratingPdf] = useState<string | null>(null)
  const [paymentLink, setPaymentLink] = useState<string | null>(null)
  const [paymentReference, setPaymentReference] = useState<string | null>(null)
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  // Payment verify-on-return state. When the student is redirected back
  // from Paystack with ?reference=TBX-... we hit /api/paystack/verify to
  // confirm the payment immediately, regardless of webhook timing.
  const [verifyState, setVerifyState] = useState<{
    status: "idle" | "checking" | "paid" | "pending" | "failed"
    message?: string
  }>({ status: "idle" })

  // Shared DB refresher — used by both the realtime channel and the
  // verify-on-return flow below.
  const refreshAll = async () => {
    const supabase = createClient()
    const [{ data: g }, { data: s }] = await Promise.all([
      supabase.from("booking_groups").select("*").eq("id", group.id).maybeSingle(),
      supabase
        .from("agreement_codes")
        .select(
          "id, code, slot_number, share_amount, payment_status, occupant_name, occupant_whatsapp, verified_by_name, verification_image_url, paid_at",
        )
        .eq("group_id", group.id)
        .order("slot_number", { ascending: true }),
    ])
    if (g) setGroup(g as BookingGroup)
    if (s) setSlots(s as Slot[])
  }

  // Live updates via Supabase realtime
  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      .channel(`booking_group_${group.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "booking_groups", filter: `id=eq.${group.id}` },
        refreshAll,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "agreement_codes", filter: `group_id=eq.${group.id}` },
        refreshAll,
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.id])

  // ---------------------------------------------------------------
  // Paystack verify-on-return.
  //
  // Paystack redirects the student to /booking/<code>?reference=TBX-...
  // after a checkout. We call our own /api/paystack/verify route, which
  // hits Paystack's /transaction/verify endpoint and idempotently flips
  // the DB to "paid" (mirrors the webhook). Then the realtime channel
  // above pushes the updated state into this component automatically.
  //
  // We strip the reference from the URL after processing so a page
  // refresh doesn't re-verify forever.
  // ---------------------------------------------------------------
  useEffect(() => {
    if (typeof window === "undefined") return
    const url = new URL(window.location.href)
    const ref =
      url.searchParams.get("reference") ??
      url.searchParams.get("trxref") ??
      url.searchParams.get("ref")
    if (!ref) return

    let cancelled = false
    setVerifyState({ status: "checking" })

    ;(async () => {
      try {
        const res = await fetch(`/api/paystack/verify/${encodeURIComponent(ref)}`, {
          cache: "no-store",
        })
        const json = await res.json().catch(() => ({}))
        if (cancelled) return

        if (res.ok && (json?.status === "paid" || json?.status === "released")) {
          setVerifyState({
            status: "paid",
            message: "Payment confirmed. Your booking is now fully paid and held in Tobix escrow.",
          })
          await refreshAll()
        } else if (json?.status === "pending") {
          setVerifyState({
            status: "pending",
            message:
              "Paystack says your payment is still processing. This page will update automatically once it settles — you can safely leave and come back.",
          })
        } else {
          setVerifyState({
            status: "failed",
            message:
              json?.paystack_status === "abandoned"
                ? "It looks like the checkout was closed before payment went through. You can retry from the Pay button below."
                : "We couldn't confirm this payment. If funds left your account, WhatsApp Tobix with your reference and we'll resolve it within the hour.",
          })
        }
      } catch {
        if (!cancelled) {
          setVerifyState({
            status: "failed",
            message:
              "Network error while confirming your payment. Please refresh — if the problem persists, contact Tobix support on WhatsApp.",
          })
        }
      } finally {
        // Strip reference params from the URL so refreshes don't re-verify
        if (!cancelled) {
          url.searchParams.delete("reference")
          url.searchParams.delete("trxref")
          url.searchParams.delete("ref")
          window.history.replaceState({}, "", url.pathname + (url.search ? `?${url.searchParams}` : ""))
        }
      }
    })()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const paidCount = slots.filter((s) => s.payment_status === "paid").length
  const totalSlots = group.max_occupants
  const amountCollected = slots
    .filter((s) => s.payment_status === "paid")
    .reduce((sum, s) => sum + (s.share_amount ?? 0), 0)
  const percentPaid = totalSlots > 0 ? Math.round((paidCount / totalSlots) * 100) : 0

  // Which slot (if any) is the current viewer's personal slot?
  const personalSlot = useMemo<Slot | null>(() => {
    if (personalSlotNumber == null) return null
    return slots.find((s) => s.slot_number === personalSlotNumber) ?? null
  }, [slots, personalSlotNumber])

  useEffect(() => {
    const code = personalSlot?.code ?? enteredCode
    if (!code || personalSlot?.payment_status === "paid") return
    fetch(`/api/payments/agreement-link?code=${encodeURIComponent(code)}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((payload) => {
        if (payload?.paymentUrl) {
          setPaymentLink(payload.paymentUrl)
          setPaymentReference(payload.reference ?? null)
        }
      })
      .catch(() => undefined)
  }, [enteredCode, personalSlot?.code, personalSlot?.payment_status])

  const generatePaymentLink = async () => {
    const code = personalSlot?.code ?? enteredCode
    setPaymentLoading(true)
    setPaymentError(null)
    try {
      const response = await fetch("/api/payments/agreement-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personCode: code,
          payerName: personalSlot?.occupant_name ?? undefined,
          payerWhatsapp: personalSlot?.occupant_whatsapp ?? undefined,
        }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload.paymentUrl) {
        throw new Error(payload.details || payload.error || "Unable to generate payment link")
      }
      setPaymentLink(payload.paymentUrl)
      setPaymentReference(payload.reference ?? null)
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : "Unable to generate payment link")
    } finally {
      setPaymentLoading(false)
    }
  }

  const copyCode = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* ignore */
    }
  }

  // ---------------------------------------------------------------
  // Receipt generator — client-side PDF using jsPDF. Produces either:
  //   - a personal receipt (scope = "personal"): shows ONLY the viewer's slot
  //   - a group receipt  (scope = "group"):    shows ALL paid slots
  // The PDF is styled with the Tobix Technology logo, booking details,
  // a verification reference, and a signature line.
  // ---------------------------------------------------------------
  async function downloadReceipt(scope: "personal" | "group") {
    setGeneratingPdf(scope)
    try {
      const { jsPDF } = await import("jspdf")
      const doc = new jsPDF({ unit: "pt", format: "a4" })
      const pageWidth = doc.internal.pageSize.getWidth()
      const pageHeight = doc.internal.pageSize.getHeight()
      const margin = 40
      let y = margin

      // Brand colors
      const PRIMARY: [number, number, number] = [10, 126, 164] // Tobix teal #0a7ea4
      const EMERALD: [number, number, number] = [16, 185, 129]
      const SLATE: [number, number, number] = [71, 85, 105]
      const SLATE_LIGHT: [number, number, number] = [148, 163, 184]

      // Try to load the Tobix logo as a data URL so it embeds in the PDF
      let logoDataUrl: string | null = null
      try {
        const res = await fetch("/tobix-logo.jpg", { cache: "force-cache" })
        if (res.ok) {
          const blob = await res.blob()
          logoDataUrl = await new Promise<string>((resolve, reject) => {
            const r = new FileReader()
            r.onload = () => resolve(r.result as string)
            r.onerror = reject
            r.readAsDataURL(blob)
          })
        }
      } catch {
        // non-fatal
      }

      // --- Header bar (brand color) ---
      doc.setFillColor(...PRIMARY)
      doc.rect(0, 0, pageWidth, 90, "F")

      if (logoDataUrl) {
        try {
          doc.addImage(logoDataUrl, "JPEG", margin, 20, 50, 50)
        } catch {
          /* ignore — PDF still renders without logo */
        }
      }

      doc.setTextColor(255, 255, 255)
      doc.setFont("helvetica", "bold")
      doc.setFontSize(18)
      doc.text("Tobix Technology", margin + (logoDataUrl ? 65 : 0), 45)
      doc.setFont("helvetica", "normal")
      doc.setFontSize(10)
      doc.text("FUOYE Accommodation — Payment Receipt", margin + (logoDataUrl ? 65 : 0), 62)

      y = 120

      // --- Title ---
      doc.setTextColor(...PRIMARY)
      doc.setFont("helvetica", "bold")
      doc.setFontSize(22)
      doc.text(
        scope === "personal" ? "Personal Payment Receipt" : "Group Payment Receipt",
        margin,
        y,
      )
      y += 10

      // Subtitle
      doc.setFont("helvetica", "normal")
      doc.setFontSize(10)
      doc.setTextColor(...SLATE)
      doc.text(
        `Issued ${new Date().toLocaleDateString("en-NG", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}`,
        margin,
        y + 14,
      )
      y += 34

      // Divider
      doc.setDrawColor(...SLATE_LIGHT)
      doc.setLineWidth(0.5)
      doc.line(margin, y, pageWidth - margin, y)
      y += 20

      // --- Booking block ---
      doc.setFont("helvetica", "bold")
      doc.setFontSize(11)
      doc.setTextColor(...SLATE)
      doc.text("BOOKING CODE", margin, y)
      doc.text("ACCOMMODATION", pageWidth / 2, y)
      y += 16
      doc.setFont("courier", "bold")
      doc.setFontSize(16)
      doc.setTextColor(...PRIMARY)
      doc.text(group.group_code, margin, y)
      doc.setFont("helvetica", "bold")
      doc.setFontSize(13)
      doc.setTextColor(15, 23, 42)
      const accomName = group.accommodation_name ?? "Accommodation"
      doc.text(
        accomName.length > 32 ? `${accomName.slice(0, 32)}…` : accomName,
        pageWidth / 2,
        y,
      )
      y += 10
      if (accommodation?.location) {
        doc.setFont("helvetica", "normal")
        doc.setFontSize(10)
        doc.setTextColor(...SLATE)
        doc.text(accommodation.location, pageWidth / 2, y + 8)
      }
      y += 28

      // --- Amount summary box ---
      doc.setFillColor(241, 245, 249)
      doc.roundedRect(margin, y, pageWidth - margin * 2, 70, 6, 6, "F")

      if (scope === "personal" && personalSlot) {
        doc.setFont("helvetica", "normal")
        doc.setFontSize(10)
        doc.setTextColor(...SLATE)
        doc.text("Your share paid", margin + 16, y + 22)
        doc.setFont("helvetica", "bold")
        doc.setFontSize(20)
        doc.setTextColor(...EMERALD)
        doc.text(
          `NGN ${(personalSlot.share_amount ?? 0).toLocaleString()}`,
          margin + 16,
          y + 48,
        )

        doc.setFont("helvetica", "normal")
        doc.setFontSize(10)
        doc.setTextColor(...SLATE)
        doc.text("Status", pageWidth - margin - 120, y + 22)
        doc.setFont("helvetica", "bold")
        doc.setFontSize(14)
        doc.setTextColor(...EMERALD)
        doc.text("PAID", pageWidth - margin - 120, y + 44)
      } else {
        doc.setFont("helvetica", "normal")
        doc.setFontSize(10)
        doc.setTextColor(...SLATE)
        doc.text("Total collected", margin + 16, y + 22)
        doc.setFont("helvetica", "bold")
        doc.setFontSize(20)
        doc.setTextColor(...EMERALD)
        doc.text(`NGN ${amountCollected.toLocaleString()}`, margin + 16, y + 48)

        doc.setFont("helvetica", "normal")
        doc.setFontSize(10)
        doc.setTextColor(...SLATE)
        doc.text("Slots paid", pageWidth - margin - 120, y + 22)
        doc.setFont("helvetica", "bold")
        doc.setFontSize(14)
        doc.setTextColor(...PRIMARY)
        doc.text(`${paidCount} / ${totalSlots}`, pageWidth - margin - 120, y + 44)
      }
      y += 90

      // --- Slots table ---
      doc.setFont("helvetica", "bold")
      doc.setFontSize(11)
      doc.setTextColor(...SLATE)
      doc.text("SLOT", margin, y)
      doc.text("OCCUPANT", margin + 50, y)
      doc.text("CODE", margin + 220, y)
      doc.text("AMOUNT", margin + 310, y)
      doc.text("STATUS", pageWidth - margin - 60, y)
      y += 6
      doc.setDrawColor(...SLATE_LIGHT)
      doc.line(margin, y, pageWidth - margin, y)
      y += 14

      doc.setFont("helvetica", "normal")
      doc.setFontSize(10)
      const rowsToShow =
        scope === "personal" && personalSlot
          ? [personalSlot]
          : slots.filter((s) => s.payment_status === "paid")

      if (rowsToShow.length === 0) {
        doc.setTextColor(...SLATE)
        doc.text("No paid slots yet.", margin, y)
        y += 20
      } else {
        rowsToShow.forEach((s) => {
          doc.setTextColor(15, 23, 42)
          doc.text(`#${s.slot_number ?? "-"}`, margin, y)
          const name = s.occupant_name ?? s.verified_by_name ?? "—"
          doc.text(name.length > 24 ? `${name.slice(0, 24)}…` : name, margin + 50, y)
          doc.setFont("courier", "normal")
          doc.text(s.code, margin + 220, y)
          doc.setFont("helvetica", "normal")
          doc.text(`NGN ${(s.share_amount ?? 0).toLocaleString()}`, margin + 310, y)
          doc.setTextColor(...EMERALD)
          doc.text("PAID", pageWidth - margin - 60, y)
          y += 20
        })
      }

      // --- Footer: verification + signature ---
      y = Math.max(y + 20, pageHeight - 150)
      doc.setDrawColor(...SLATE_LIGHT)
      doc.setLineWidth(0.5)
      doc.line(margin, y, pageWidth - margin, y)
      y += 20
      doc.setFont("helvetica", "normal")
      doc.setFontSize(9)
      doc.setTextColor(...SLATE)
      doc.text(
        `Verify this receipt at https://tobixfuoye.com.ng/booking/${group.group_code}`,
        margin,
        y,
      )
      y += 14
      doc.text(
        "Keep this receipt as proof of payment. Once all slots are paid the booking is final.",
        margin,
        y,
      )

      // ---------------------------------------------------------------
      // Signature block — handwritten-style "ToBiX" with a curvy tail.
      //
      // The logo-word is drawn in jsPDF's italic font (closest handwriting
      // substitute available with the built-in fonts) and the curvy line
      // underneath it is drawn with two Bézier curves that start from the
      // last letter, dip down, loop up and flow out past the right edge —
      // producing the swooshy signature the user asked for.
      // ---------------------------------------------------------------
      y = pageHeight - 80
      const sigX = pageWidth - margin - 160
      const sigW = 140

      // "ToBiX" in a script-like italic bold
      doc.setFont("times", "bolditalic")
      doc.setFontSize(26)
      doc.setTextColor(...PRIMARY)
      doc.text("ToBiX", sigX, y)

      // Curvy underline — two cubic Béziers chained together so the line
      // flows through the word like a real signature flourish.
      doc.setDrawColor(10, 126, 164) // primary teal
      doc.setLineWidth(1.4)
      const curveY = y + 6
      doc.lines(
        [
          // First curve: dips down, rises back up to mid-line
          [sigW * 0.35, 14, sigW * 0.6, -14, sigW * 0.7, 0],
          // Second curve: soft wave ending in a short upward tick
          [sigW * 0.15, 10, sigW * 0.25, -12, sigW * 0.3, -4],
        ],
        sigX - 4,
        curveY,
        [1, 1],
        "S",
        false,
      )

      doc.setFont("helvetica", "normal")
      doc.setTextColor(...SLATE)
      doc.setFontSize(9)
      doc.text("Tobix Technology — Authorised Signature", sigX, y + 30)

      const filename =
        scope === "personal"
          ? `receipt-${personalSlot?.code ?? enteredCode}.pdf`
          : `receipt-${group.group_code}-group.pdf`
      doc.save(filename)
    } catch (err) {
      console.error("[v0] receipt pdf error:", err)
      alert("Sorry, we couldn't generate the receipt. Please refresh and try again.")
    } finally {
      setGeneratingPdf(null)
    }
  }

  const statusBadge = (status: BookingGroup["status"]) => {
    const map: Record<string, { cls: string; icon: React.ReactNode }> = {
      forming: {
        cls: "bg-amber-400/10 text-amber-300 border-amber-400/30",
        icon: <Users size={14} />,
      },
      complete: {
        cls: "bg-sky-400/10 text-sky-300 border-sky-400/30",
        icon: <Clock size={14} />,
      },
      paid: {
        cls: "bg-emerald-400/10 text-emerald-300 border-emerald-400/30",
        icon: <CheckCircle2 size={14} />,
      },
      cancelled: {
        cls: "bg-slate-700 text-slate-300 border-slate-600",
        icon: <XCircle size={14} />,
      },
      expired: {
        cls: "bg-rose-500/10 text-rose-300 border-rose-500/30",
        icon: <XCircle size={14} />,
      },
      merged: {
        cls: "bg-violet-400/10 text-violet-300 border-violet-400/30",
        icon: <Users size={14} />,
      },
    }
    const entry = map[status] ?? {
      cls: "bg-slate-700 text-slate-300 border-slate-600",
      icon: <AlertTriangle size={14} />,
    }
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-medium ${entry.cls}`}
      >
        {entry.icon} {STATUS_LABEL[status] ?? status}
      </span>
    )
  }

  // All payment/booking nudges go to the Tobix WhatsApp Agent Bot — the
  // landlord is NEVER contacted by the student directly (admin/escrow
  // handles that side of the flow). We pre-fill the message with the
  // student's code so the bot can route the conversation instantly.
  const whatsappHref = tobixBotWhatsapp
    ? `https://wa.me/${tobixBotWhatsapp}?text=${encodeURIComponent(
        `Hi Tobix, I want to finalise my FUOYE accommodation booking. My code is ${enteredCode}.`,
      )}`
    : null

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-4 py-10 md:py-14">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-6">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/accommodation" className="hover:text-primary transition-colors">
            Accommodation
          </Link>
          <span>/</span>
          <span className="text-foreground">Booking</span>
        </div>

        {(group.status === "paid" || personalSlot?.payment_status === "paid") && <AccommodationStudyLink secured />}

        {/* Merge notification — shown when a student arrives via their old code */}
        {mergedFromCode && (
          <div
            role="status"
            className="mb-6 rounded-2xl border border-cyan-500/30 bg-cyan-500/5 p-4 flex items-start gap-3 text-cyan-200 text-sm"
          >
            <Users size={18} className="shrink-0 mt-0.5 text-cyan-400" />
            <div>
              <p className="font-semibold text-cyan-100">Your booking has been merged</p>
              <p className="mt-1 leading-relaxed text-xs text-cyan-300/80">
                Your old code <span className="font-mono font-semibold">{mergedFromCode}</span> has been
                combined with another booking. Your new shared group code is{" "}
                <span className="font-mono font-semibold text-white">
                  {initialGroup.group_code}
                </span>
                {" "}and your rent is now split between all occupants. Save this page URL — it is
                your permanent booking reference.
              </p>
            </div>
          </div>
        )}

        {/* Payment verify-on-return banner. Appears only when the student
            just came back from Paystack (?reference in the URL). */}
        {verifyState.status !== "idle" && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-6 rounded-2xl border p-4 flex items-start gap-3 ${
              verifyState.status === "paid"
                ? "bg-emerald-500/5 border-emerald-500/30 text-emerald-200"
                : verifyState.status === "pending"
                  ? "bg-amber-400/5 border-amber-400/30 text-amber-200"
                  : verifyState.status === "failed"
                    ? "bg-rose-500/5 border-rose-500/30 text-rose-200"
                    : "bg-primary/5 border-primary/30 text-foreground"
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {verifyState.status === "checking" && (
                <Loader2 size={18} className="animate-spin text-primary" />
              )}
              {verifyState.status === "paid" && <CheckCircle2 size={18} />}
              {verifyState.status === "pending" && <Clock size={18} />}
              {verifyState.status === "failed" && <AlertTriangle size={18} />}
            </div>
            <div className="flex-1 min-w-0 text-sm">
              <p className="font-semibold mb-0.5">
                {verifyState.status === "checking" && "Confirming your payment with Paystack…"}
                {verifyState.status === "paid" && "Payment confirmed"}
                {verifyState.status === "pending" && "Payment still processing"}
                {verifyState.status === "failed" && "Could not confirm payment"}
              </p>
              {verifyState.message && (
                <p className="text-foreground/80 leading-relaxed">{verifyState.message}</p>
              )}
            </div>
          </div>
        )}

        {/* Personal banner — only when the viewer used their own person code */}
        {personalSlot && (
          <div
            className={`mb-6 rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center gap-4 ${
              personalSlot.payment_status === "paid"
                ? "bg-emerald-500/5 border-emerald-500/30"
                : "bg-primary/5 border-primary/30"
            }`}
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                personalSlot.payment_status === "paid"
                  ? "bg-emerald-500 text-white"
                  : "bg-primary/15 text-primary"
              }`}
            >
              {personalSlot.payment_status === "paid" ? (
                <BadgeCheck size={22} />
              ) : (
                <User size={22} />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                Your slot
              </p>
              <p className="text-base font-semibold truncate">
                {personalSlot.occupant_name ?? personalSlot.verified_by_name ?? "You"} · slot{" "}
                {personalSlot.slot_number}{" "}
                <span className="font-mono text-sm font-normal text-primary ml-1">
                  ({personalSlot.code})
                </span>
              </p>
              <p className="text-sm text-muted-foreground mt-0.5">
                {personalSlot.payment_status === "paid"
                  ? `Your ₦${(personalSlot.share_amount ?? 0).toLocaleString()} payment is confirmed.`
                  : `Your share: ₦${(personalSlot.share_amount ?? 0).toLocaleString()} — pending confirmation.`}
              </p>
            </div>
            {personalSlot.payment_status === "paid" && (
              <button
                onClick={() => downloadReceipt("personal")}
                disabled={generatingPdf !== null}
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white font-medium text-sm px-4 py-2.5 rounded-xl transition-colors disabled:opacity-60 shrink-0"
              >
                <Download size={15} />
                {generatingPdf === "personal" ? "Generating…" : "Download receipt"}
              </button>
            )}
          </div>
        )}

        {paymentReceipt && (
          <section className="mb-6 rounded-2xl border border-border bg-card p-5" aria-label="Payment receipt summary">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Payment receipt</p>
                <h2 className="text-lg font-semibold">Itemized booking total</h2>
              </div>
              <FileText size={20} className="text-primary" aria-hidden="true" />
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-4"><span className="text-muted-foreground">Rent amount</span><span>{formatReceiptAmount(paymentReceipt.rent_amount)}</span></div>
              <div className="flex justify-between gap-4"><span className="text-muted-foreground">Platform fee</span><span>{formatReceiptAmount(paymentReceipt.platform_fee_amount)}</span></div>
              <div className="flex justify-between gap-4"><span className="text-muted-foreground">VAT</span><span>{formatReceiptAmount(paymentReceipt.vat_amount)}</span></div>
              <div className="flex justify-between gap-4"><span className="text-muted-foreground">Processing fee</span><span>{formatReceiptAmount(paymentReceipt.processing_fee_amount)}</span></div>
              <div className="flex justify-between gap-4 border-t border-border pt-3 mt-3 font-semibold"><span>Total paid</span><span className="text-primary">{formatReceiptAmount(paymentReceipt.amount)}</span></div>
            </div>
            {paymentReceipt.reference && <p className="mt-4 text-xs text-muted-foreground">Reference: <span className="font-mono">{paymentReceipt.reference}</span></p>}
          </section>
        )}

        {/* Header */}
        <div className="bg-card border border-border rounded-2xl p-6 md:p-8 mb-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Booking code
              </p>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="font-mono text-3xl md:text-4xl font-bold tracking-wider text-primary">
                  {group.group_code}
                </h1>
                <button
                  onClick={() => copyCode(group.group_code)}
                  className="inline-flex items-center gap-1.5 text-xs bg-secondary hover:bg-secondary/80 text-secondary-foreground px-3 py-1.5 rounded-lg transition-colors"
                  aria-label="Copy booking code"
                >
                  <Copy size={12} /> {copied ? "Copied!" : "Copy"}
                </button>
              </div>
              {group.accommodation_name && (
                <p className="mt-3 flex items-center gap-2 text-base font-medium">
                  <Home size={16} className="text-primary shrink-0" />
                  <span className="truncate">{group.accommodation_name}</span>
                </p>
              )}
              {accommodation?.location && (
                <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin size={13} /> {accommodation.location}
                </p>
              )}
            </div>
            <div className="shrink-0">{statusBadge(group.status)}</div>
          </div>

          {/* Payment progress */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-secondary/50 rounded-xl p-4">
              <p className="text-xs text-muted-foreground mb-1">Total / year</p>
              <p className="text-xl font-bold">₦{group.total_price.toLocaleString()}</p>
            </div>
            <div className="bg-secondary/50 rounded-xl p-4">
              <p className="text-xs text-muted-foreground mb-1">Collected</p>
              <p className="text-xl font-bold text-emerald-500">
                ₦{amountCollected.toLocaleString()}
              </p>
            </div>
            <div className="bg-secondary/50 rounded-xl p-4">
              <p className="text-xs text-muted-foreground mb-1">Occupants</p>
              <p className="text-xl font-bold">
                {group.current_occupants}/{totalSlots}
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-muted-foreground">
                {paidCount} of {totalSlots} slot{totalSlots === 1 ? "" : "s"} paid
              </span>
              <span className="font-medium">{percentPaid}%</span>
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${percentPaid}%` }}
              />
            </div>
          </div>

          {/* Actions row — direct payment link + WhatsApp fallback + group receipt */}
          <div className="mt-6 pt-6 border-t border-border flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-wrap">
            {group.status !== "paid" && group.status !== "cancelled" && (
              paymentLink ? (
                <a
                  href={paymentLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors"
                >
                  <ShieldCheck size={15} /> Check payment
                </a>
              ) : (
                <button
                  type="button"
                  onClick={generatePaymentLink}
                  disabled={paymentLoading}
                  className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60"
                >
                  {paymentLoading ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
                  {paymentLoading ? "Generating link…" : "Generate payment link"}
                </button>
              )
            )}
            {whatsappHref && group.status !== "paid" && group.status !== "cancelled" && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-border bg-secondary hover:bg-secondary/80 text-secondary-foreground font-medium text-sm px-5 py-2.5 rounded-xl transition-colors"
              >
                <MessageCircle size={15} /> Use WhatsApp instead
              </a>
            )}
            {paymentError && <p role="alert" className="basis-full text-sm text-destructive">{paymentError}</p>}
            {paymentReference && <p className="basis-full text-xs text-muted-foreground">Payment reference: <span className="font-mono">{paymentReference}</span></p>}
            {paidCount > 0 && (
              <button
                onClick={() => downloadReceipt("group")}
                disabled={generatingPdf !== null}
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60"
              >
                <FileText size={15} />
                {generatingPdf === "group" ? "Generating…" : "Download group receipt"}
              </button>
            )}
            <p className="text-xs text-muted-foreground">
              {group.status === "paid"
                ? "This booking is fully paid. Keep your receipts as proof."
                : "Send your code to the Tobix Agent Bot to finalise payment."}
            </p>
          </div>
        </div>

        {/* Slots */}
        <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <Users size={18} className="text-primary" />
            <h2 className="text-lg font-semibold">
              {totalSlots > 1 ? "Roommate slots" : "Occupant"}
            </h2>
          </div>

          <div className="space-y-3">
            {Array.from({ length: totalSlots }).map((_, index) => {
              const slotNumber = index + 1
              const slot = slots.find((s) => s.slot_number === slotNumber)
              const isPaid = slot?.payment_status === "paid"
              const isEmpty = !slot
              const isMine = personalSlotNumber === slotNumber

              return (
                <div
                  key={slotNumber}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors ${
                    isMine
                      ? "bg-primary/5 border-primary/50 ring-2 ring-primary/20"
                      : isPaid
                        ? "bg-emerald-500/5 border-emerald-500/30"
                        : isEmpty
                          ? "bg-secondary/30 border-dashed border-border"
                          : "bg-secondary/50 border-border"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/*
                     * Slot avatar — the occupant's verification selfie is
                     * shown once (a) it's the viewer's own slot OR (b) both
                     * this slot AND the viewer's slot are PAID (so serious
                     * roommates can recognise each other before exchanging
                     * WhatsApp contacts). Otherwise we fall back to the
                     * numbered avatar to respect privacy.
                     */}
                    {(() => {
                      const viewerPaid =
                        personalSlot?.payment_status === "paid" ? true : false
                      const canSeePhoto =
                        !isEmpty &&
                        !!slot!.verification_image_url &&
                        (isMine || (isPaid && viewerPaid))
                      return canSeePhoto ? (
                        <img
                          src={slot!.verification_image_url || "/placeholder.svg"}
                          alt={`${slot!.occupant_name ?? "Occupant"} verification photo`}
                          className={`w-10 h-10 rounded-full object-cover shrink-0 border-2 ${
                            isPaid ? "border-emerald-500" : "border-primary/30"
                          }`}
                        />
                      ) : (
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${
                            isPaid
                              ? "bg-emerald-500 text-white"
                              : isEmpty
                                ? "bg-secondary text-muted-foreground"
                                : "bg-primary/10 text-primary"
                          }`}
                        >
                          {slotNumber}
                        </div>
                      )
                    })()}
                    <div className="min-w-0">
                      {isEmpty ? (
                        <>
                          <p className="font-medium text-sm text-muted-foreground">
                            Open slot
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Waiting for a roommate to join this booking
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-sm truncate">
                              {slot!.occupant_name ?? slot!.verified_by_name ?? "Student"}
                            </p>
                            {isMine && (
                              <span className="text-[10px] font-semibold uppercase tracking-wider bg-primary text-primary-foreground px-1.5 py-0.5 rounded">
                                You
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap mt-0.5">
                            <span className="font-mono text-xs text-primary">{slot!.code}</span>
                            {slot!.paid_at && (
                              <span className="text-xs text-muted-foreground">
                                paid{" "}
                                {new Date(slot!.paid_at).toLocaleDateString("en-NG", {
                                  day: "numeric",
                                  month: "short",
                                })}
                              </span>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {!isEmpty && (
                      <p className="text-sm font-medium">
                        ₦{(slot!.share_amount ?? 0).toLocaleString()}
                      </p>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] mt-0.5 px-2 py-0.5 rounded-full border font-medium ${
                        isPaid
                          ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                          : isEmpty
                            ? "bg-secondary text-muted-foreground border-border"
                            : "bg-amber-500/10 text-amber-500 border-amber-500/30"
                      }`}
                    >
                      {isPaid ? (
                        <>
                          <CheckCircle2 size={11} /> Paid
                        </>
                      ) : isEmpty ? (
                        "Empty"
                      ) : (
                        <>
                          <Clock size={11} /> Pending
                        </>
                      )}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-6 pt-6 border-t border-border flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck size={14} className="text-primary shrink-0 mt-0.5" />
            <p>
              This page updates live. Once every slot is marked paid, the booking is automatically
              confirmed and the apartment is taken off the market.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
