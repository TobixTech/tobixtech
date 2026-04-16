"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import {
  CheckCircle2,
  Clock,
  Copy,
  Home,
  MapPin,
  MessageCircle,
  ShieldCheck,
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
  status: "forming" | "complete" | "paid" | "cancelled" | "expired"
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

interface Props {
  initialGroup: BookingGroup
  initialSlots: Slot[]
  accommodation: Accommodation
}

const STATUS_LABEL: Record<BookingGroup["status"], string> = {
  forming: "Finding roommates",
  complete: "Awaiting payment",
  paid: "Fully paid",
  cancelled: "Cancelled",
  expired: "Expired",
}

export default function BookingStatusClient({ initialGroup, initialSlots, accommodation }: Props) {
  const [group, setGroup] = useState<BookingGroup>(initialGroup)
  const [slots, setSlots] = useState<Slot[]>(initialSlots)
  const [copied, setCopied] = useState(false)

  // Live updates via Supabase realtime
  useEffect(() => {
    const supabase = createClient()

    const refreshAll = async () => {
      const [{ data: g }, { data: s }] = await Promise.all([
        supabase.from("booking_groups").select("*").eq("id", group.id).maybeSingle(),
        supabase
          .from("agreement_codes")
          .select(
            "id, code, slot_number, share_amount, payment_status, occupant_name, occupant_whatsapp, verified_by_name, paid_at",
          )
          .eq("group_id", group.id)
          .order("slot_number", { ascending: true }),
      ])
      if (g) setGroup(g as BookingGroup)
      if (s) setSlots(s as Slot[])
    }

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
  }, [group.id])

  const paidCount = slots.filter((s) => s.payment_status === "paid").length
  const totalSlots = group.max_occupants
  const amountCollected = slots
    .filter((s) => s.payment_status === "paid")
    .reduce((sum, s) => sum + (s.share_amount ?? 0), 0)
  const percentPaid = totalSlots > 0 ? Math.round((paidCount / totalSlots) * 100) : 0

  const copyCode = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* ignore */
    }
  }

  const statusBadge = (status: BookingGroup["status"]) => {
    const map: Record<BookingGroup["status"], { cls: string; icon: React.ReactNode }> = {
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
    }
    const entry = map[status]
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-medium ${entry.cls}`}
      >
        {entry.icon} {STATUS_LABEL[status]}
      </span>
    )
  }

  const whatsappHref = accommodation?.landlord_whatsapp
    ? `https://wa.me/${accommodation.landlord_whatsapp.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
        `Hello, I'd like to finalize my booking. My code is ${group.group_code}.`,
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

          {whatsappHref && group.status !== "paid" && group.status !== "cancelled" && (
            <div className="mt-6 pt-6 border-t border-border flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white font-medium text-sm px-5 py-2.5 rounded-xl transition-colors"
              >
                <MessageCircle size={15} /> Message landlord on WhatsApp
              </a>
              <p className="text-xs text-muted-foreground">
                Show your code and your name to finalize payment.
              </p>
            </div>
          )}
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

              return (
                <div
                  key={slotNumber}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors ${
                    isPaid
                      ? "bg-emerald-500/5 border-emerald-500/30"
                      : isEmpty
                        ? "bg-secondary/30 border-dashed border-border"
                        : "bg-secondary/50 border-border"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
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
                          <p className="font-medium text-sm truncate">
                            {slot!.occupant_name ?? slot!.verified_by_name ?? "Student"}
                          </p>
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
