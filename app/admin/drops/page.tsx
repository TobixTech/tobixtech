"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Gift, ImageIcon, Loader2, Mail,
  Package, Plus, RefreshCw, ShieldCheck, Sparkles, Upload, Users, Wallet, X,
} from "lucide-react"
import { uploadToMediaStorage } from "@/lib/media/client"

type GiftKind = "delivery" | "cash" | "airtime" | "data" | "sponsored"
type DropGift = {
  id: string
  title: string
  description?: string | null
  kind: GiftKind
  image_url?: string | null
  sponsor?: string | null
  quantity: number
  awarded_count?: number
  remaining?: number
  is_active: boolean
}

type Award = {
  id: string
  gift_id: string
  title?: string | null
  kind?: GiftKind
  status?: string | null
  assigned_at?: string | null
  created_at?: string | null
  claimed_at?: string | null
  fulfilled_at?: string | null
  selection_mode?: string | null
  mode?: string | null
  recipient_label?: string | null
  masked_email?: string | null
  notified_at?: string | null
  notification_sent_at?: string | null
  notification_status?: string | null
  notification_state?: string | null
}

type GiftDraft = {
  title: string
  description: string
  kind: GiftKind
  image_url: string
  sponsor: string
  quantity: string
}

type Snapshot = { enabled: boolean; email_enabled: boolean; gifts: DropGift[]; awards: Award[] }
type Flash = { text: string; tone: "success" | "error" }
type NotificationPreview = {
  award_id: string
  to: string
  from: string
  reply_to: string
  subject: string
  body: string
  preview_token: string
  expires_at: string
}
type ConfirmAction = { type: "enable"; enabled: boolean } |
  { type: "email_settings"; enabled: boolean } |
  { type: "gift_status"; gift: DropGift; active: boolean } |
  { type: "fulfill"; award: Award } |
  { type: "notify"; award: Award; preview: NotificationPreview } |
  { type: "assign"; giftId: string; mode: "manual" | "activity"; email: string }

const INITIAL_GIFT: GiftDraft = { title: "", description: "", kind: "delivery", image_url: "", sponsor: "", quantity: "1" }

const KINDS: Record<GiftKind, string> = {
  delivery: "Physical delivery",
  cash: "Cash",
  airtime: "Airtime",
  data: "Data",
  sponsored: "Sponsored gift",
}

const moneyHelp: Partial<Record<GiftKind, string>> = {
  cash: "Include the amount and currency in the description. Record fulfillment only after the approved manual payment.",
  airtime: "Include the airtime value in the description. This console does not top up a phone.",
  data: "Include the data allowance and any conditions. This console does not send a data bundle.",
  delivery: "Use the description for collection or delivery terms. Recipient details stay hidden until you request them.",
  sponsored: "Add the sponsor's name and gift terms. Assigning a sponsored gift does not share recipient details with the sponsor.",
}

const fieldClass = "mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#0a1424] px-3 py-2 text-base text-white outline-none placeholder:text-slate-400 focus:border-cyan-300 focus:ring-1 focus:ring-cyan-300 sm:text-sm"
const secondary = "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-100 outline-none transition hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-55"
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2 text-sm font-bold text-slate-950 outline-none transition hover:bg-cyan-200 focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-55"
const muted = "text-sm leading-relaxed text-slate-300"

function imageUrl(value: string) {
  const input = value.trim()
  if (!input || /[\\%\u0000-\u0020]/.test(input) || input.startsWith("//")) return ""
  try {
    const isRelative = input.startsWith("/") && !input.startsWith("//")
    const url = new URL(input, "https://tobixfuoye.com.ng")
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return ""
    if (!["tobixfuoye.com.ng", "www.tobixfuoye.com.ng"].includes(url.hostname) || url.port) return ""
    const upload = /^\/api\/media\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(url.pathname)
    const staticImage = /^\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|jpe?g|webp|avif|gif)$/i.test(url.pathname) && !url.pathname.startsWith("/api/")
    if (!upload && !staticImage) return ""
    return isRelative ? url.pathname : url.toString()
  } catch {
    return ""
  }
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : {}
}

function safeText(value: unknown): string {
  return typeof value === "string" && value.trim() ? value.trim() : ""
}

function populated(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  return safeText(value)
}

function formatTime(value: string | null | undefined): string {
  if (!value) return ""
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos",
  }).format(date)
}

function recipientLabel(award: Award): string {
  // A summary never renders contact values returned under an unexpected field.
  const candidate = safeText(award.masked_email || award.recipient_label)
  if (!candidate || /\d{7,}/.test(candidate)) return `Award · ${award.id.slice(0, 8)}`
  if (candidate.includes("@") && !/[•*…]/.test(candidate)) return `Award · ${award.id.slice(0, 8)}`
  return candidate
}

function isFulfilled(award: Award) {
  return Boolean(award.fulfilled_at || award.status === "fulfilled")
}

function notificationState(award: Award) {
  return award.notification_state || award.notification_status ||
    (award.notified_at || award.notification_sent_at ? "sent" : "")
}

const TERMINAL_NOTIFICATION = new Set(["sent", "pending", "failed", "unknown", "uncertain", "attempted"])
const TERMINAL_NOTIFICATION_CODES = new Set(["duplicate", "already_sent", "already_attempted", "notification_exists", "notification_already_attempted", "send_unknown", "send_failed", "send_uncertain", "send_pending", "delivery_unknown"])


function errorMessage(value: unknown, fallback: string) {
  return value instanceof Error && value.message ? value.message : fallback
}

class DropsApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly code: string) {
    super(message)
  }
}

async function callDrops(path: string, options?: RequestInit) {
  const response = await fetch(path, { cache: "no-store", ...options })
  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) throw new DropsApiError(safeText(record(payload).error) || "The request could not be completed.", response.status, safeText(record(payload).code))
  if (!payload || record(payload).ok === false) throw new Error(safeText(record(payload).error) || "The server returned an unexpected response.")
  return record(payload)
}

function isAccessError(error: unknown) {
  return error instanceof DropsApiError && (error.status === 401 || error.status === 403)
}

function parseSnapshot(payload: Record<string, unknown>): Snapshot {
  if (typeof payload.enabled !== "boolean" || !Array.isArray(payload.gifts) || !Array.isArray(payload.awards)) {
    throw new Error("The Drops workspace returned an incomplete response.")
  }
  return { enabled: payload.enabled, email_enabled: payload.email_enabled === true, gifts: payload.gifts as DropGift[], awards: payload.awards as Award[] }
}

function detailRows(payload: Record<string, unknown>): [string, string][] {
  const source = record(payload.details ?? payload.detail ?? payload.claim ?? payload.award ?? payload)
  const combined = { ...source, ...record(source.recipient), ...record(source.claim_details ?? source.claim_payload) }
  const delivery = record(combined.delivery_address ?? combined.deliveryAddress)
  const address = safeText(combined.delivery_address || combined.deliveryAddress || combined.address) || [
    safeText(delivery.line1 ?? delivery.street), safeText(delivery.line2), safeText(delivery.city), safeText(delivery.state), safeText(delivery.postcode),
  ].filter(Boolean).join(", ")
  const values: [string, string][] = [
    ["Name", safeText(combined.recipient_name || combined.full_name || combined.fullName || combined.name)],
    ["Email", safeText(combined.recipient_email || combined.email)],
    ["Phone", safeText(combined.recipient_phone || combined.phone || combined.contact_phone || combined.phone_number || combined.phoneNumber || combined.contact)],
    ["Delivery address", address],
    ["Delivery notes", safeText(combined.delivery_notes || combined.deliveryNotes || combined.instructions)],
    ["Network", safeText(combined.network)],
    ["Bank name", safeText(combined.bank_name || combined.bankName)],
    ["Account name", safeText(combined.account_name || combined.accountName)],
    ["Account number", populated(combined.account_number || combined.accountNumber)],
  ]
  return values.filter(([, value]) => Boolean(value))
}

export default function DropsAdminPage() {
  const pathname = usePathname()
  const embedded = pathname === "/admin"
  const Container = embedded ? "section" : "main"
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [denied, setDenied] = useState(false)
  const [refreshing, setRefreshing] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [flash, setFlash] = useState<Flash | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [draft, setDraft] = useState<GiftDraft>(INITIAL_GIFT)
  const [recipient, setRecipient] = useState("")
  const [selectedGiftId, setSelectedGiftId] = useState("")
  const [mode, setMode] = useState<"manual" | "activity">("manual")
  const [awardFilter, setAwardFilter] = useState<"all" | "pending" | "fulfilled">("all")
  const [details, setDetails] = useState<{ awardId: string; rows: [string, string][] } | null>(null)
  const [notificationMemory, setNotificationMemory] = useState<Map<string, string>>(new Map())
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const initialFocus = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const inputFile = useRef<HTMLInputElement>(null)
  const giftTitle = useRef<HTMLInputElement>(null)
  const hold = useRef(false)
  const loadRequest = useRef(0)

  function removeSensitiveState() {
    setDetails(null)
    setRecipient("")
    setConfirm(null)
  }

  function storeNotificationState(awardId: string, state: string) {
    setNotificationMemory((current) => new Map(current).set(awardId, state))
  }

  function accessDenied() {
    loadRequest.current += 1
    setDenied(true)
    setSnapshot(null)
    setNotificationMemory(new Map())
    setRefreshing(false)
    setLoadError("")
    setFlash(null)
    removeSensitiveState()
  }

  async function load() {
    const request = ++loadRequest.current
    setRefreshing(true)
    setLoadError("")
    try {
      const next = parseSnapshot(await callDrops("/api/admin/drops"))
      if (request !== loadRequest.current) return
      setDenied(false)
      setSnapshot(next)
    } catch (error) {
      if (request !== loadRequest.current) return
      if (isAccessError(error)) {
        accessDenied()
        return
      }
      setLoadError(errorMessage(error, "Could not load the Drops workspace."))
    } finally {
      if (request === loadRequest.current) setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
    return () => { loadRequest.current += 1 }
    // Load once; manual refresh and confirmed mutations request fresh state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    function hidePrivateInformation() {
      if (document.visibilityState !== "hidden") return
      setDetails(null)
      setConfirm((current) => current?.type === "notify" ? null : current)
    }
    document.addEventListener("visibilitychange", hidePrivateInformation)
    return () => document.removeEventListener("visibilitychange", hidePrivateInformation)
  }, [])

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (confirm && !element.open) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      element.showModal()
      initialFocus.current?.focus()
    }
    if (!confirm && element.open) {
      element.close()
      returnFocus.current?.focus()
      returnFocus.current = null
    }
  }, [confirm])

  async function mutate(key: string, payload: Record<string, unknown>, success: string, after?: (data: Record<string, unknown>) => void, notify = false) {
    if (hold.current) return
    hold.current = true
    setBusy(key)
    setFlash(null)
    try {
      const data = await callDrops(notify ? "/api/admin/drops/notify" : "/api/admin/drops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (notify && (data.accepted !== true || data.state !== "sent")) {
        throw new Error("The provider outcome could not be confirmed. Do not send this notification again.")
      }
      after?.(data)
      if (key !== "details") {
        setFlash({ text: safeText(data.message) || success, tone: "success" })
        await load()
      }
    } catch (error) {
      if (isAccessError(error)) accessDenied()
      else {
        // For unclear transport failures, do not offer a repeat send in this
        // session. The server also blocks duplicate attempts.
        if (notify && typeof payload.award_id === "string" && (
          !(error instanceof DropsApiError) ||
          TERMINAL_NOTIFICATION_CODES.has(error.code)
        )) storeNotificationState(payload.award_id, "unknown")
        setFlash({ text: errorMessage(error, "The request could not be completed."), tone: "error" })
      }
    } finally {
      hold.current = false
      setBusy(null)
    }
  }

  async function prepareNotification(award: Award) {
    if (hold.current) return
    hold.current = true
    setBusy("notification-preview")
    setDetails(null)
    setFlash(null)
    try {
      const payload = await callDrops(`/api/admin/drops/notify?award_id=${encodeURIComponent(award.id)}`)
      const preview: NotificationPreview = {
        award_id: safeText(payload.award_id),
        to: safeText(payload.to),
        from: safeText(payload.from),
        reply_to: safeText(payload.reply_to),
        subject: safeText(payload.subject),
        body: typeof payload.body === "string" ? payload.body : "",
        preview_token: safeText(payload.preview_token),
        expires_at: safeText(payload.expires_at),
      }
      const expiry = Date.parse(preview.expires_at)
      if (preview.award_id !== award.id || !preview.to || !preview.subject || !preview.body || !preview.preview_token || !Number.isFinite(expiry) || expiry <= Date.now()) {
        throw new Error("Could not verify the notification draft. No email was sent.")
      }
      setConfirm({ type: "notify", award, preview })
    } catch (error) {
      if (isAccessError(error)) accessDenied()
      else {
        const code = error instanceof DropsApiError ? error.code : ""
        if (TERMINAL_NOTIFICATION_CODES.has(code)) storeNotificationState(award.id, "attempted")
        setFlash({ text: errorMessage(error, "The notification draft could not be prepared."), tone: "error" })
      }
    } finally {
      hold.current = false
      setBusy(null)
    }
  }

  async function uploadImage(file?: File) {
    if (!file || uploading || busy) return
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setFlash({ text: "Choose a JPEG, PNG, WebP or GIF image.", tone: "error" })
      if (inputFile.current) inputFile.current.value = ""
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setFlash({ text: "Choose an image no larger than 5 MB.", tone: "error" })
      if (inputFile.current) inputFile.current.value = ""
      return
    }
    setFlash(null)
    setUploading(true)
    try {
      const uploaded = await uploadToMediaStorage(file, "advert")
      const url = imageUrl(uploaded.url)
      if (!url) throw new Error("The upload did not return a public HTTPS image URL.")
      setDraft((current) => ({ ...current, image_url: url }))
      setFlash({ text: "Image uploaded. Save the gift to attach it.", tone: "success" })
    } catch (error) {
      setFlash({ text: errorMessage(error, "Could not upload the image."), tone: "error" })
    } finally {
      setUploading(false)
      if (inputFile.current) inputFile.current.value = ""
    }
  }

  function createGift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (uploading) return
    const title = draft.title.trim()
    const description = draft.description.trim()
    const sponsor = draft.sponsor.trim()
    const quantity = Number(draft.quantity)
    const link = draft.image_url.trim()
    if (!title || !description || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000 || (link && (!imageUrl(link) || imageUrl(link).length > 1200)) || (draft.kind === "sponsored" && !sponsor)) {
      setFlash({ text: "Enter a title, description, a positive whole quantity and a valid TobixFuoye HTTPS image link if used. Sponsored gifts need a sponsor name.", tone: "error" })
      return
    }
    void mutate("create", {
      action: "create", title, description, kind: draft.kind, image_url: link ? imageUrl(link) : null,
      sponsor: sponsor || null, quantity,
    }, "Gift added to Drops inventory.", () => setDraft(INITIAL_GIFT))
  }

  function openAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!snapshot?.enabled || !assignableGifts.some((gift) => gift.id === selectedGiftId)) return
    const email = recipient.trim()
    if (mode === "manual" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return
    setConfirm({ type: "assign", giftId: selectedGiftId, mode, email: mode === "manual" ? email : "" })
  }

  function confirmNow() {
    if (!confirm || busy) return
    const action = confirm
    setConfirm(null)
    setDetails(null)
    if (action.type === "enable") {
      void mutate("settings", { action: "settings", enabled: action.enabled }, action.enabled ? "Drops are enabled." : "New Drops are paused.")
    } else if (action.type === "email_settings") {
      void mutate("settings", { action: "settings", email_enabled: action.enabled }, action.enabled ? "Optional award emails enabled. Nothing was sent." : "Award emails paused.")
    } else if (action.type === "gift_status") {
      void mutate("gift_status", { action: "gift_status", gift_id: action.gift.id, is_active: action.active }, action.active ? "Gift listing is active." : "Gift listing is paused.", () => {
        if (!action.active && selectedGiftId === action.gift.id) setSelectedGiftId("")
      })
    } else if (action.type === "assign") {
      void mutate("assign", {
        action: "assign", gift_id: action.giftId, mode: action.mode,
        ...(action.mode === "manual" ? { email: action.email } : {}),
      }, "Gift assigned. No email was sent.", () => {
        setRecipient("")
        setAwardFilter("all")
      })
    } else if (action.type === "fulfill") {
      void mutate("fulfill", { action: "fulfill", award_id: action.award.id }, "Fulfillment recorded. No payment or delivery was initiated.")
    } else {
      if (Date.parse(action.preview.expires_at) <= Date.now()) {
        setFlash({ text: "The notification preview expired. Open a new preview before sending. Nothing was sent.", tone: "error" })
        return
      }
      void mutate("notify", {
        award_id: action.award.id, approved: true, preview_token: action.preview.preview_token,
      }, "Accepted by email provider. Delivery is not confirmed.", () => storeNotificationState(action.award.id, "sent"), true)
    }
  }

  function revealAward(awardId: string) {
    if (details?.awardId === awardId) {
      setDetails(null)
      return
    }
    setDetails(null)
    void mutate("details", { action: "details", award_id: awardId }, "", (data) => {
      setDetails({ awardId, rows: detailRows(data) })
    })
  }

  const gifts = snapshot?.gifts ?? []
  const awards = snapshot?.awards ?? []
  const giftById = new Map(gifts.map((gift) => [gift.id, gift]))
  const assignedByGift = awards.reduce((current, award) => {
    current.set(award.gift_id, (current.get(award.gift_id) ?? 0) + (award.status === "cancelled" ? 0 : 1))
    return current
  }, new Map<string, number>())
  const available = (gift: DropGift) => Math.max(0, gift.remaining ?? (gift.quantity - (gift.awarded_count ?? assignedByGift.get(gift.id) ?? 0)))
  const assignableGifts = gifts.filter((gift) => gift.is_active && available(gift) > 0)
  const filteredAwards = awards.filter((award) => awardFilter === "all" || (awardFilter === "fulfilled" ? isFulfilled(award) : !isFulfilled(award) && award.status !== "cancelled"))
  const pendingCount = awards.filter((award) => !isFulfilled(award) && award.status !== "cancelled").length
  const draftImage = imageUrl(draft.image_url)
  const selectedGift = giftById.get(selectedGiftId)
  const activeDialogTitle = confirm?.type === "enable" ? (confirm.enabled ? "Enable Drops?" : "Pause new Drops?") :
    confirm?.type === "email_settings" ? (confirm.enabled ? "Enable optional emails?" : "Pause optional emails?") : confirm?.type === "assign" ? "Assign this gift?" : confirm?.type === "gift_status" ? (confirm.active ? "Activate this gift?" : "Pause this listing?") :
    confirm?.type === "fulfill" ? "Record fulfillment?" : "Review email notification"

  return (
    <Container className={embedded ? "min-w-0 text-slate-50" : "min-h-screen bg-[#080d17] text-slate-50"}>
      <div className={embedded ? "min-w-0 pb-8" : "mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6 lg:pt-8"}>
        {!embedded && <Link href="/admin" className={secondary}>
          <ArrowLeft size={16} aria-hidden="true" /> Admin workspaces
        </Link>}

        <section className="mt-4 overflow-hidden rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-[#102739] via-[#101b2b] to-[#0a1522] p-5 sm:p-7" aria-labelledby="drops-heading">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-lg">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.19em] text-cyan-200">
                <Gift size={17} aria-hidden="true" /> Student engagement
              </p>
              {embedded ? <h2 id="drops-heading" className="mt-2 text-2xl font-bold tracking-tight">Manage Drops</h2> : <h1 id="drops-heading" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Drops</h1>}
              <p className={`mt-2 ${muted}`}>Manage inventory, assign gifts and record what has been delivered. Students don’t need to complete a task to receive a Drop.</p>
            </div>
            {snapshot && (
              <div className="flex max-w-full flex-wrap items-center gap-2">
                <span className={`rounded-full border px-3 py-2 text-xs font-bold ${snapshot.enabled ? "border-cyan-300/30 bg-cyan-300/10 text-cyan-100" : "border-amber-200/25 bg-amber-200/10 text-amber-100"}`}>
                  {snapshot.enabled ? "Drops enabled" : "Drops paused"}
                </span>
                <button type="button" className={secondary} disabled={Boolean(busy) || refreshing} onClick={() => setConfirm({ type: "enable", enabled: !snapshot.enabled })}>
                  {snapshot.enabled ? "Pause Drops" : "Enable Drops"}
                </button>
              </div>
            )}
          </div>
          {snapshot && (
            <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { label: "Gift listings", number: gifts.length },
                { label: "Available units", number: assignableGifts.reduce((total, gift) => total + available(gift), 0) },
                { label: "Awaiting fulfillment", number: pendingCount },
              ].map((item) => (
                <div key={item.label} className="min-w-0 rounded-xl border border-white/10 bg-slate-950/35 p-2.5 sm:p-4">
                  <p className="break-words text-[11px] font-medium text-slate-300 sm:text-xs">{item.label}</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-cyan-100 sm:text-2xl">{item.number}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {denied ? (
          <div role="alert" className="mt-5 rounded-xl border border-amber-300/30 bg-amber-200/10 p-4 text-sm text-amber-100">
            An active admin session is required to manage Drops. <Link className="font-bold underline" href="/auth/login">Sign in</Link>
          </div>
        ) : (
          <>
            {refreshing && !snapshot && <p role="status" className="mt-6 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-sm text-slate-200"><Loader2 size={17} className="animate-spin" aria-hidden="true" /> Loading Drops workspace…</p>}
            {loadError && (
              <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300/25 bg-rose-400/10 p-3 text-sm text-rose-100">
                <p>{snapshot ? "Showing the last loaded data. " : ""}{loadError}</p>
                <button type="button" className={secondary} onClick={() => void load()} disabled={refreshing}>Retry</button>
              </div>
            )}
            {flash && (
              <div role={flash.tone === "error" ? "alert" : "status"} className={`mt-4 flex items-start justify-between gap-3 rounded-xl border px-3 py-2 text-sm ${flash.tone === "error" ? "border-rose-300/25 bg-rose-400/10 text-rose-100" : "border-cyan-300/25 bg-cyan-300/10 text-cyan-100"}`}>
                <p className="flex min-h-11 items-center gap-2 break-words">
                  {flash.tone === "error" ? <AlertCircle size={17} aria-hidden="true" className="shrink-0" /> : <CheckCircle2 size={17} aria-hidden="true" className="shrink-0" />}
                  {flash.text}
                </p>
                <button type="button" className={secondary} onClick={() => setFlash(null)} aria-label="Dismiss status"><X size={16} aria-hidden="true" /></button>
              </div>
            )}
            {snapshot && (
              <div className="mt-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/55 px-3 py-2">
                  <p className="flex items-center gap-2 text-xs font-medium text-slate-200"><ShieldCheck size={16} className="shrink-0 text-cyan-300" aria-hidden="true" /> Recipient details stay hidden until you request them.</p>
                  <button type="button" className={secondary} disabled={refreshing || Boolean(busy)} onClick={() => { setDetails(null); void load() }}>
                    <RefreshCw size={15} className={refreshing ? "motion-safe:animate-spin" : undefined} aria-hidden="true" /> {refreshing ? "Refreshing…" : "Refresh"}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/55 p-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-bold text-slate-100">
                      <Mail size={16} className="shrink-0 text-cyan-300" aria-hidden="true" />
                      Optional award emails: {snapshot.email_enabled ? "Enabled" : "Paused"}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">Separate from in-app Drops. Every email requires review and explicit approval for one eligible student.</p>
                  </div>
                  <button type="button" className={secondary} disabled={Boolean(busy) || refreshing} onClick={() => setConfirm({ type: "email_settings", enabled: !snapshot.email_enabled })}>
                    {snapshot.email_enabled ? "Pause award emails" : "Enable award emails"}
                  </button>
                </div>

                <div className="grid min-w-0 gap-5 lg:grid-cols-2">
                  <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/55 p-4 sm:p-5" aria-labelledby="inventory-heading">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 id="inventory-heading" className="flex items-center gap-2 text-lg font-bold"><Package size={19} className="text-cyan-300" aria-hidden="true" /> Gift inventory</h2>
                        <p className={`mt-1 ${muted}`}>Create a gift listing or check the remaining quantity.</p>
                      </div>
                      <button type="button" className={secondary} onClick={() => giftTitle.current?.focus()}><Plus size={17} aria-hidden="true" /> Add gift</button>
                    </div>
                    {gifts.length === 0 ? (
                      <p className="mt-4 rounded-xl border border-dashed border-slate-700 p-3 text-sm text-slate-300">No gifts yet. Add a listing to start building inventory.</p>
                    ) : (
                      <ul className="mt-4 max-h-[25rem] space-y-2 overflow-y-auto overscroll-contain pr-1">
                        {gifts.map((gift) => (
                          <li key={gift.id} className="flex min-w-0 gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-3">
                            {imageUrl(gift.image_url ?? "") ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={imageUrl(gift.image_url ?? "")} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                            ) : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300"><Gift size={18} aria-hidden="true" /></span>}
                            <div className="min-w-0 flex-1">
                              <p className="break-words text-sm font-semibold">{gift.title}</p>
                              <p className="mt-1 break-words text-xs text-slate-300">{KINDS[gift.kind] ?? "Gift"}{gift.sponsor ? ` · ${gift.sponsor}` : ""}</p>
                              <p className="mt-1 text-xs text-cyan-100">{gift.is_active ? `${available(gift)} of ${gift.quantity} available` : "Inactive"}</p>
                              <button type="button" className={`${secondary} mt-2`} disabled={Boolean(busy)} onClick={() => setConfirm({ type: "gift_status", gift, active: !gift.is_active })}>
                                {gift.is_active ? "Pause listing" : "Activate listing"}
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/55 p-4 sm:p-5" aria-labelledby="assignment-heading">
                    <h2 id="assignment-heading" className="flex items-center gap-2 text-lg font-bold"><Users size={19} className="text-cyan-300" aria-hidden="true" /> Assign a gift</h2>
                    <p className={`mt-1 ${muted}`}>Choose a specific registered student or let the server select an eligible student using activity already on TobixFuoye.</p>
                    {!snapshot.enabled && <p className="mt-3 rounded-xl border border-amber-200/20 bg-amber-200/10 p-3 text-sm text-amber-100">Drops are paused. You can prepare gifts and review existing awards, but no new assignments can be made.</p>}
                    <form className="mt-4 space-y-4" onSubmit={openAssignment}>
                      <label className="block text-sm font-semibold text-slate-200">
                        Gift
                        <select aria-label="Gift to assign" className={fieldClass} value={selectedGiftId} onChange={(event) => setSelectedGiftId(event.target.value)} required disabled={!snapshot.enabled || Boolean(busy)}>
                          <option value="">Choose an available gift</option>
                          {assignableGifts.map((gift) => <option key={gift.id} value={gift.id}>{gift.title} ({available(gift)} available)</option>)}
                        </select>
                      </label>
                      <fieldset disabled={!snapshot.enabled || Boolean(busy)} className="grid gap-2 sm:grid-cols-2">
                        <legend className="mb-2 text-sm font-semibold text-slate-200">Selection method</legend>
                        {([
                          ["manual", "Pick by email"],
                          ["activity", "Select by activity"],
                        ] as const).map(([value, label]) => (
                          <label key={value} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${mode === value ? "border-cyan-300/45 bg-cyan-300/10 text-cyan-100" : "border-slate-700 text-slate-200"}`}>
                            <input type="radio" name="recipient-mode" value={value} checked={mode === value} onChange={() => { setMode(value); setRecipient("") }} className="h-4 w-4 accent-cyan-300" />
                            {label}
                          </label>
                        ))}
                      </fieldset>
                      {mode === "manual" ? (
                        <label className="block text-sm font-semibold text-slate-200">
                          Student’s registered email
                          <input type="email" className={fieldClass} value={recipient} onChange={(event) => setRecipient(event.target.value)} autoComplete="off" spellCheck={false} required maxLength={254} placeholder="student@example.com" disabled={!snapshot.enabled || Boolean(busy)} />
                        </label>
                      ) : <p className={muted}>Eligibility and activity checks run on the server. No student task or email is created by this assignment.</p>}
                      <button type="submit" className={primary} disabled={!snapshot.enabled || !selectedGift?.is_active || !available(selectedGift) || Boolean(busy)}>Review assignment</button>
                    </form>
                  </section>
                </div>

                <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/55 p-4 sm:p-5" aria-labelledby="gift-form-heading">
                  <h2 id="gift-form-heading" className="flex items-center gap-2 text-lg font-bold"><Plus size={19} className="text-cyan-300" aria-hidden="true" /> New gift listing</h2>
                  <p className={`mt-1 ${muted}`}>Listings and images can be shown to students. Do not include recipient information or private sponsor contacts.</p>
                  <form className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2" onSubmit={createGift}>
                    <label className="block text-sm font-semibold text-slate-200">Title<input ref={giftTitle} type="text" className={fieldClass} maxLength={120} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required placeholder="e.g. Study essentials pack" /></label>
                    <label className="block text-sm font-semibold text-slate-200">Gift type<select className={fieldClass} value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value as GiftKind })}>{Object.entries(KINDS).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}</select></label>
                    <label className="block text-sm font-semibold text-slate-200 sm:col-span-2">Description<textarea className={`${fieldClass} min-h-24 resize-y`} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} maxLength={1200} required placeholder="What the student will receive, and any relevant terms" /><span className="mt-1 block text-xs font-normal text-slate-300">{moneyHelp[draft.kind]}</span></label>
                    <label className="block text-sm font-semibold text-slate-200">Quantity<input type="number" inputMode="numeric" min={1} max={1000} step={1} className={fieldClass} value={draft.quantity} onChange={(event) => setDraft({ ...draft, quantity: event.target.value })} required /></label>
                    <label className="block text-sm font-semibold text-slate-200">Sponsor {draft.kind !== "sponsored" && <span className="font-normal text-slate-400">(optional)</span>}<input type="text" className={fieldClass} maxLength={120} value={draft.sponsor} onChange={(event) => setDraft({ ...draft, sponsor: event.target.value })} required={draft.kind === "sponsored"} placeholder="Organisation name" /></label>
                    <div className="min-w-0 space-y-2 rounded-xl border border-slate-800 bg-slate-950/30 p-3 sm:col-span-2">
                      <label className="block text-sm font-semibold text-slate-200">TobixFuoye image link <span className="font-normal text-slate-400">(optional)</span><input type="text" inputMode="url" spellCheck={false} className={fieldClass} maxLength={1200} value={draft.image_url} onChange={(event) => setDraft({ ...draft, image_url: event.target.value })} placeholder="https://tobixfuoye.com.ng/…" disabled={uploading} /></label>
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <input ref={inputFile} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" tabIndex={-1} onChange={(event) => void uploadImage(event.target.files?.[0])} />
                        <button type="button" className={secondary} onClick={() => inputFile.current?.click()} disabled={uploading || Boolean(busy)}>{uploading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Upload size={16} aria-hidden="true" />} {uploading ? "Uploading…" : "Upload image"}</button>
                        <span className="text-xs text-slate-300">Up to 5 MB. Use a public gift image.</span>
                      </div>
                      {draftImage && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={draftImage} alt="Gift image preview" referrerPolicy="no-referrer" className="mt-2 h-20 w-24 rounded-lg border border-slate-700 object-cover" />
                      )}
                    </div>
                    <div className="sm:col-span-2"><button type="submit" className={primary} disabled={uploading || Boolean(busy)}><ImageIcon size={16} aria-hidden="true" /> {busy === "create" ? "Adding…" : "Add to inventory"}</button></div>
                  </form>
                </section>

                <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/55 p-4 sm:p-5" aria-labelledby="awards-heading">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2 id="awards-heading" className="flex items-center gap-2 text-lg font-bold"><Wallet size={19} className="text-cyan-300" aria-hidden="true" /> Awards and fulfillment</h2>
                      <p className={`mt-1 ${muted}`}>Record only what has already been delivered or paid outside this console.</p>
                    </div>
                    <label className="block text-xs font-semibold text-slate-200">
                      Show
                      <select className={fieldClass} value={awardFilter} onChange={(event) => { setAwardFilter(event.target.value as typeof awardFilter); setDetails(null) }}>
                        <option value="all">All awards</option><option value="pending">Not fulfilled</option><option value="fulfilled">Fulfilled</option>
                      </select>
                    </label>
                  </div>
                  {filteredAwards.length === 0 ? <p className="mt-4 rounded-xl border border-dashed border-slate-700 p-3 text-sm text-slate-300">No awards match this view.</p> : (
                    <ul className="mt-4 grid gap-3 md:grid-cols-2">
                      {filteredAwards.map((award) => {
                        const gift = giftById.get(award.gift_id)
                        const fulfilled = isFulfilled(award)
                        const cancelled = award.status === "cancelled"
                        const claimed = award.status === "claimed" || Boolean(award.claimed_at)
                        const mailStatus = notificationMemory.get(award.id) ?? notificationState(award)
                        const notifyBlocked = TERMINAL_NOTIFICATION.has(mailStatus)
                        const visible = details?.awardId === award.id
                        const date = formatTime(award.assigned_at ?? award.created_at)
                        return (
                          <li key={award.id} className="min-w-0 rounded-xl border border-slate-800 bg-slate-950/45 p-3">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="break-words font-semibold">{gift?.title ?? award.title ?? "Student gift"}</p>
                                <p className="mt-1 break-words text-sm text-slate-300">{recipientLabel(award)}{date ? ` · ${date} WAT` : ""}</p>
                                {(award.mode || award.selection_mode) && <p className="mt-1 text-xs text-slate-400">{(award.mode ?? award.selection_mode) === "activity" ? "Activity selection" : "Manual selection"}</p>}
                              </div>
                              <span className={`shrink-0 rounded-full border px-2 py-1 text-xs font-bold ${fulfilled ? "border-cyan-200/30 bg-cyan-200/10 text-cyan-100" : "border-slate-600 bg-slate-800 text-slate-200"}`}>{fulfilled ? "Fulfilled" : cancelled ? "Cancelled" : claimed ? "Claimed" : "Awaiting claim"}</span>
                            </div>
                            {visible && (
                              <div className="mt-3 rounded-xl border border-cyan-300/25 bg-cyan-300/10 p-3">
                                <p className="text-xs font-semibold text-cyan-100">Private · use only to fulfill this award</p>
                                {details.rows.length ? (
                                  <dl className="mt-2 space-y-2">
                                    {details.rows.map(([label, value]) => <div key={label}><dt className="text-xs text-slate-300">{label}</dt><dd className="break-all text-sm text-white">{value}</dd></div>)}
                                  </dl>
                                ) : <p className="mt-2 text-sm text-slate-200">No fulfillment details are on file.</p>}
                              </div>
                            )}
                            <div className="mt-3 flex flex-wrap gap-2">
                              {claimed && !fulfilled && !cancelled && (
                                <button type="button" className={secondary} disabled={Boolean(busy)} onClick={() => revealAward(award.id)}>
                                  {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />} {visible ? "Hide details" : "View details"}
                                </button>
                              )}
                              {!fulfilled && !cancelled && <button type="button" className={secondary} disabled={Boolean(busy) || !claimed} title={claimed ? undefined : "The student must claim this Drop first"} onClick={() => setConfirm({ type: "fulfill", award })}>Record fulfillment</button>}
                              {!cancelled && (
                                <button type="button" className={secondary} disabled={Boolean(busy) || notifyBlocked || !snapshot.enabled || !snapshot.email_enabled} title={!snapshot.enabled || !snapshot.email_enabled ? "Enable Drops and award emails before opening a preview" : undefined} onClick={() => void prepareNotification(award)}>
                                  <Mail size={16} aria-hidden="true" /> {mailStatus === "sent" ? "Email accepted" : notifyBlocked ? "Notification attempted" : "Preview email"}
                                </button>
                              )}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="drop-action-heading"
        aria-describedby="drop-action-instructions"
        className="fixed m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-[#0c1727] p-5 text-white shadow-2xl backdrop:bg-slate-950/80"
        onCancel={(event) => { event.preventDefault(); setConfirm(null) }}
      >
        <h2 id="drop-action-heading" className="flex items-center gap-2 text-lg font-bold"><Sparkles size={19} className="text-cyan-300" aria-hidden="true" /> {activeDialogTitle}</h2>
        <div id="drop-action-instructions" className={`mt-3 space-y-2 ${muted}`}>
          {confirm?.type === "enable" && (
            <p>{confirm.enabled ? "Eligible assigned students can see and claim their Drops, including the claim pop-up. Turning this on will not assign gifts, send emails or make payments." : "New assignments, student claims and the claim pop-up will stop. Existing award records remain available to admins."}</p>
          )}
          {confirm?.type === "email_settings" && (
            <p>{confirm.enabled ? "Admins will be able to review and separately approve one email per award while Drops is on. Student notification preferences still apply. Turning this on sends nothing." : "No new award emails can be sent. In-app claims and any existing notification records are unchanged."}</p>
          )}
          {confirm?.type === "gift_status" && (
            <p>{confirm.active ? <>Activate <strong>{confirm.gift.title}</strong> for assignment when Drops are enabled. This will not assign or email anyone.</> :
              <>Pause <strong>{confirm.gift.title}</strong>. It will no longer be available for new assignments or claims. Existing award records stay in the console.</>}</p>
          )}
          {confirm?.type === "assign" && (
            <>
              <p><strong>{giftById.get(confirm.giftId)?.title ?? "Gift"}</strong> will be assigned {confirm.mode === "manual" ? <>to <strong className="break-all">{confirm.email}</strong> if eligible</> : "to one eligible student selected by the server"}.</p>
              <p>This action does not send an email, initiate payment or arrange delivery.</p>
            </>
          )}
          {confirm?.type === "fulfill" && <p>Confirm only if <strong>{giftById.get(confirm.award.gift_id)?.title ?? "this gift"}</strong> has already been fulfilled. This updates the record only. It will not make a payment, add airtime or data, send a package, or email the student.</p>}
          {confirm?.type === "notify" && (
            <>
              <p>Review this exact message. Approval sends one email to the recipient below only. The in-app Drop does not depend on email.</p>
              <dl className="rounded-lg border border-slate-700 bg-slate-950/50 p-3 text-sm">
                <div className="break-all"><dt className="inline font-bold text-slate-100">To: </dt><dd className="inline">{confirm.preview.to}</dd></div>
                {confirm.preview.from && <div className="break-all"><dt className="inline font-bold text-slate-100">From: </dt><dd className="inline">{confirm.preview.from}</dd></div>}
                {confirm.preview.reply_to && <div className="break-all"><dt className="inline font-bold text-slate-100">Reply-To: </dt><dd className="inline">{confirm.preview.reply_to}</dd></div>}
                <div className="break-words"><dt className="inline font-bold text-slate-100">Subject: </dt><dd className="inline">{confirm.preview.subject}</dd></div>
              </dl>
              <pre className="max-h-52 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-slate-700 bg-slate-950/55 p-3 font-sans text-sm text-slate-200">{confirm.preview.body}</pre>
            </>
          )}
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button ref={initialFocus} type="button" className={secondary} onClick={() => setConfirm(null)}>Cancel</button>
          <button type="button" className={primary} disabled={Boolean(busy)} onClick={confirmNow}>{confirm?.type === "notify" ? "Approve and send" : confirm?.type === "fulfill" ? "Mark fulfilled" : "Confirm"}</button>
        </div>
      </dialog>
    </Container>
  )
}
