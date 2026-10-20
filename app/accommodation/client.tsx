"use client"

import { useState, useRef, useEffect, useCallback, useMemo } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import React from "react"
import {
  MapPin,
  Wifi,
  Zap,
  Droplets,
  ShieldCheck,
  UtensilsCrossed,
  MessageCircle,
  X,
  Send,
  Bot,
  Home,
  Search,
  Filter,
  History,
  Images,
  Video,
  Users,
  Camera,
  Loader2,
  CheckCircle2,
  Megaphone,
  ArrowRight,
  Ticket,
  AlertTriangle,
  Copy,
  ExternalLink,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Bus,
  Sparkles,
  Star,
  Play,
} from "lucide-react"
import Link from "next/link"
import IkehAdBanner from "@/components/ikeh-ad-banner"
import { KorapayAccommodationPayment } from "@/components/korapay-accommodation-payment"
import { createClient } from "@/lib/supabase/client"
import { EmailGateModal } from "@/components/email-gate-modal"
import { ensureProfile, hasStoredEmail, getLocalUserInfo, linkSessionToProfile, trackAIConversation } from "@/lib/user-profile"
import { CAMPUSES, getCampus, type CampusId } from "@/lib/fuoye-data"
import { getAccommodationPreferences, saveAccommodationPreferences, type AccommodationPreferences } from "@/lib/accommodation-preferences"
import { ListerChatView } from "./lister-chat-view"
"use client"

import { useState, useRef, useEffect, useCallback, useMemo } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import React from "react"
import {
  MapPin,
  Wifi,
  Zap,
  Droplets,
  ShieldCheck,
  UtensilsCrossed,
  MessageCircle,
  X,
  Send,
  Bot,
  Home,
  Search,
  Filter,
  History,
  Images,
  Video,
  Users,
  Camera,
  Loader2,
  CheckCircle2,
  Megaphone,
  ArrowRight,
  Ticket,
  AlertTriangle,
  Copy,
  ExternalLink,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Bus,
  Sparkles,
  Star,
  Play,
} from "lucide-react"
import Link from "next/link"
import IkehAdBanner from "@/components/ikeh-ad-banner"
import { KorapayAccommodationPayment } from "@/components/korapay-accommodation-payment"
import { createClient } from "@/lib/supabase/client"
import { EmailGateModal } from "@/components/email-gate-modal"
import { ensureProfile, hasStoredEmail, getLocalUserInfo, linkSessionToProfile, trackAIConversation } from "@/lib/user-profile"
import { CAMPUSES, getCampus, type CampusId } from "@/lib/fuoye-data"
import { getAccommodationPreferences, saveAccommodationPreferences, type AccommodationPreferences } from "@/lib/accommodation-preferences"
import { ListerChatView } from "./lister-chat-view"

interface Accommodation {
  id: string
  name: string
  location: string
  type: string
  min_price: number
  max_price: number
  rooms_available: number
  amenities: string[]
  description: string
  image_url: string
  image_urls: string[] | null
  video_url: string | null
  landlord_whatsapp: string
  is_available: boolean
  ai_rules: string | null
  campus: string | null
  area: string | null
  high_transport: boolean | null
  distance_from_campus?: string
  is_verified?: boolean
}

const amenityIcons: Record<string, React.ReactNode> = {
  Wifi: <Wifi size={13} />,
  Electricity: <Zap size={13} />,
  Water: <Droplets size={13} />,
  Security: <ShieldCheck size={13} />,
  Kitchen: <UtensilsCrossed size={13} />,
}

const SUGGESTIONS = [
  "What is the best price you can offer?",
  "Show me photos and videos of this place",
  "Tell me about this place",
]

function scoreAccommodation(listing: Accommodation, preferences: AccommodationPreferences) {
  let score = 0
  const reasons: string[] = []
  const budgetMin = preferences.budgetMin ?? 0
  const budgetMax = preferences.budgetMax
  if (typeof budgetMax === "number" && budgetMax > 0) {
    if (listing.min_price <= budgetMax && listing.max_price >= budgetMin) {
      score += 30
      reasons.push("within your budget")
    }
  } else {
    score += 20
  }
  if (preferences.roomType && preferences.roomType !== "any") {
    const requestedType = preferences.roomType.toLocaleLowerCase().replace(/[_-]/g, " ")
    const listingType = listing.type.toLocaleLowerCase().replace(/[_-]/g, " ")
    if (listingType.includes(requestedType) || requestedType.includes(listingType)) {
      score += 20
      reasons.push("matches your room type")
    }
  } else {
    score += 10
  }
  if (preferences.area?.trim()) {
    const preferredArea = preferences.area.trim().toLocaleLowerCase()
    const listingArea = `${listing.area ?? ""} ${listing.location}`.toLocaleLowerCase()
    if (listingArea.includes(preferredArea) || Boolean(listing.area && preferredArea.includes(listing.area.toLocaleLowerCase()))) {
      score += 20
      reasons.push("near your preferred area")
    }
  } else {
    score += 10
  }
  const requiredAmenities = preferences.amenities ?? []
  if (requiredAmenities.length) {
    const matchedAmenities = requiredAmenities.filter(amenity =>
      listing.amenities?.some(item => item.toLocaleLowerCase() === amenity.toLocaleLowerCase()),
    )
    score += Math.round((matchedAmenities.length / requiredAmenities.length) * 20)
    if (matchedAmenities.length) reasons.push(`${matchedAmenities.length} preferred feature${matchedAmenities.length === 1 ? "" : "s"}`)
  } else {
    score += 10
  }
  if (preferences.campus && (listing.campus ?? "oye") === preferences.campus) {
    score += 10
    reasons.push("at your preferred campus")
  }
  return { score, reasons }
}

function getVideoEmbedUrl(url: string) {
  try {
    const parsed = new URL(url)
    if (parsed.hostname === "youtu.be") {
      const id = parsed.pathname.slice(1)
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null
    }
    if (parsed.hostname.endsWith("youtube.com") || parsed.hostname.endsWith("youtube-nocookie.com")) {
      const id = parsed.searchParams.get("v") || parsed.pathname.match(/\/embed\/([^/?]+)/)?.[1]
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null
    }
    if (parsed.hostname === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean).pop()
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null
    }
    if (parsed.hostname === "player.vimeo.com") return url
  } catch {
    return null
  }
  return null
}

/**
 * Robust stream sanitizer: filters out any internal reasoning, chain-of-thought, 
 * or planning text lines (e.g. "We need to...", "Let's craft...", "The listing price...") 
 * while letting the actual user-facing response stream through smoothly.
 */
function cleanAssistantText(rawText: string): string {
  if (!rawText) return ""

  const lines = rawText.split("\n")
  const filteredLines: string[] = []
  let isThinkingBlock = false

  for (const line of lines) {
    const trimmed = line.trim()

    // Detect indicators of internal AI planning/monologue lines
    if (
      trimmed.startsWith("We need to") ||
      trimmed.startsWith("The user") ||
      trimmed.startsWith("This listing") ||
      trimmed.startsWith("The listing") ||
      trimmed.startsWith("We must") ||
      trimmed.startsWith("So best price") ||
      trimmed.startsWith("Need to") ||
      trimmed.startsWith("Also need") ||
      trimmed.startsWith("The name") ||
      trimmed.startsWith("Let's craft") ||
      trimmed.startsWith("Let's do") ||
      trimmed.startsWith("Probably ask") ||
      trimmed.startsWith("However we") ||
      trimmed.startsWith("Provide breakdown") ||
      trimmed.startsWith("Include tag") ||
      trimmed.startsWith("Ensure 2-4") ||
      trimmed.startsWith("We have maybe") ||
      trimmed.startsWith("According to") ||
      trimmed.startsWith("Phase")
    ) {
      isThinkingBlock = true
      continue
    }

    // If inside a thinking block, check if we've reached the start of the real user-facing response
    if (isThinkingBlock) {
      if (
        trimmed.startsWith("The best") ||
        trimmed.startsWith("Hey") ||
        trimmed.startsWith("Hello") ||
        trimmed.startsWith("Hi") ||
        trimmed.startsWith("₦") ||
        trimmed.startsWith("NGN") ||
        trimmed.startsWith("Deal confirmed")
      ) {
        isThinkingBlock = false
      } else {
        continue
      }
    }

    if (!isThinkingBlock) {
      filteredLines.push(line)
    }
  }

  const result = filteredLines.join("\n").trim()
  // If the model output was entirely a thinking block, return empty string until it starts streaming real text
  return result.includes("We need to") ? "" : result
}

function MatchNotificationCard({
  type,
  data,
  sessionId,
  accommodationId,
}: {
  type: "match_found" | "match_proposal" | "match_confirmed" | "match_split"
  data: Record<string, string>
  sessionId: string
  accommodationId: string
}) {
  const [loading, setLoading] = useState(false)
  const [outcome, setOutcome] = useState<string | null>(null)

  async function handleConsent(decision: "agreed" | "disagreed") {
    if (!data.seeker_id || !data.partner_id) return
    setLoading(true)
    try {
      const res = await fetch("/api/accommodation/roommate-consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seekerId: data.seeker_id,
          partnerId: data.partner_id,
          accommodationId,
          sessionId,
          decision,
        }),
      })
      const json = await res.json()
      setOutcome(json.outcome ?? decision)
    } catch {
      setOutcome("error")
    } finally {
      setLoading(false)
    }
  }

  if (type === "match_confirmed") {
    return (
      <div className="mt-3 mb-1 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 max-w-[300px]">
        <div className="flex items-center gap-2 mb-1">
          <Users size={14} className="text-emerald-400" />
          <span className="text-emerald-400 font-semibold text-xs uppercase tracking-wide">Match Confirmed</span>
        </div>
        <p className="text-slate-300 text-xs leading-relaxed mt-1">
          {data.message ?? "Both of you agreed! Our team will reach out with contact details shortly."}
        </p>
      </div>
    )
  }

  if (type === "match_split") {
    return (
      <div className="mt-3 mb-1 rounded-xl border border-slate-600/30 bg-slate-800/40 px-4 py-3 max-w-[300px]">
        <div className="flex items-center gap-2 mb-1">
          <Users size={14} className="text-slate-400" />
          <span className="text-slate-400 font-semibold text-xs uppercase tracking-wide">Match Declined</span>
        </div>
        <p className="text-slate-400 text-xs leading-relaxed mt-1">
          {data.reason ?? "The match was declined. You are back in the pool and may be matched with someone else."}
        </p>
      </div>
    )
  }

  const isProposal = type === "match_proposal"
  const title = isProposal ? "Roommate Interested in You" : "Roommate Match Found"
  const borderColor = isProposal ? "border-amber-500/30" : "border-cyan-500/30"
  const bgColor = isProposal ? "bg-amber-500/5" : "bg-cyan-500/5"
  const iconColor = isProposal ? "text-amber-400" : "text-cyan-400"
  const labelColor = isProposal ? "text-amber-400" : "text-cyan-400"

  return (
    <div className={`mt-3 mb-1 rounded-xl border ${borderColor} ${bgColor} px-4 py-3 max-w-[300px]`}>
      <div className="flex items-center gap-2 mb-2">
        <Users size={14} className={iconColor} />
        <span className={`${labelColor} font-semibold text-xs uppercase tracking-wide`}>{title}</span>
      </div>
      <div className="space-y-1 mb-3">
        {data.partner_gender && <p className="text-slate-300 text-xs">Gender: <span className="text-slate-200 font-medium">{data.partner_gender}</span></p>}
        {data.partner_level && <p className="text-slate-300 text-xs">Level: <span className="text-slate-200 font-medium">{data.partner_level}</span></p>}
        {data.partner_faculty && <p className="text-slate-300 text-xs">Faculty: <span className="text-slate-200 font-medium">{data.partner_faculty}</span></p>}
        {data.partner_tribe && <p className="text-slate-300 text-xs">Tribe: <span className="text-slate-200 font-medium">{data.partner_tribe}</span></p>}
        {data.partner_religion && <p className="text-slate-300 text-xs">Religion: <span className="text-slate-200 font-medium">{data.partner_religion}</span></p>}
      </div>
      {outcome ? (
        <p className={`text-xs font-medium ${outcome === "agreed" || outcome === "both_agreed" || outcome === "waiting" ? "text-emerald-400" : "text-slate-400"}`}>
          {outcome === "both_agreed" ? "Both agreed! Team will contact you soon." :
           outcome === "waiting" ? "Your agreement was sent. Waiting for their response." :
           outcome === "split" ? "Match declined. You are back in the pool." :
           outcome === "error" ? "Something went wrong. Please try again." :
           `Response: ${outcome}`}
        </p>
      ) : (
        <div className="flex gap-2">
          <button
            onClick={() => handleConsent("agreed")}
            disabled={loading}
            className="flex-1 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-medium py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? "..." : "Agree"}
          </button>
          <button
            onClick={() => handleConsent("disagreed")}
            disabled={loading}
            className="flex-1 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-medium py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? "..." : "Disagree"}
          </button>
        </div>
      )}
    </div>
  )
}

function VerificationUploadCard({
  sessionId,
  accommodationId,
  onUploaded,
}: {
  sessionId: string
  accommodationId: string
  onUploaded: (url: string) => void
}) {
  const [uploading, setUploading] = useState(false)
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image.")
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Image must be under 8MB.")
      return
    }
    setError(null)
    setUploading(true)
    try {
      const form = new FormData()
      form.append("file", file)
      form.append("sessionId", sessionId)
      form.append("accommodationId", accommodationId)
      const res = await fetch("/api/accommodation/upload-verification", {
        method: "POST",
        body: form,
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.url) {
        setError(json.error ?? `Upload failed (${res.status || "network"}). Please try again.`)
        return
      }
      setUploadedUrl(json.url)
      onUploaded(json.url)
    } catch {
      setError("Could not reach the upload service. Check your connection and try again.")
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  if (uploadedUrl) {
    return (
      <div className="mt-3 mb-1 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 max-w-[280px]">
        <div className="flex items-center gap-2 mb-2">
          <CheckCircle2 size={14} className="text-emerald-400" />
          <span className="text-emerald-400 font-semibold text-xs uppercase tracking-wide">
            Photo received
          </span>
        </div>
        <img
          src={uploadedUrl || "/placeholder.svg"}
          alt="Your verification selfie"
          className="rounded-lg w-full h-32 object-cover border border-emerald-500/20"
        />
        <p className="text-slate-400 text-[11px] mt-2 leading-relaxed">
          Saved. TobixAI will use this to confirm your booking is really yours.
        </p>
      </div>
    )
  }

  return (
    <div className="mt-3 mb-1 rounded-xl border border-cyan-500/30 bg-cyan-500/5 px-4 py-3 max-w-[300px]">
      <div className="flex items-center gap-2 mb-1.5">
        <Camera size={14} className="text-cyan-400" />
        <span className="text-cyan-400 font-semibold text-xs uppercase tracking-wide">
          Upload your selfie
        </span>
      </div>
      <p className="text-slate-300 text-xs leading-relaxed mb-2">
        Attach a clear, recent photo of yourself. This locks the booking to
        you so no one else can claim your code.
      </p>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
        }}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="w-full bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-medium py-2 rounded-lg transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {uploading ? (
          <>
            <Loader2 size={12} className="animate-spin" />
            Uploading…
          </>
        ) : (
          <>
            <Camera size={12} />
            Choose photo
          </>
        )}
      </button>
      {error && <p className="text-rose-400 text-[11px] mt-2">{error}</p>}
    </div>
  )
}

function VerificationReceivedChip({ url }: { url: string }) {
  return (
    <span className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium px-2 py-1 rounded-lg">
      <img
        src={url || "/placeholder.svg"}
        alt="Verification photo"
        className="w-6 h-6 rounded-full object-cover border border-emerald-500/30"
      />
      Photo uploaded for verification
    </span>
  )
}

function renderInlineWithLinks(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = linkRe.exec(text)) !== null) {
    if (m.index > last) out.push(<span key={`${keyPrefix}-t-${i}`}>{text.slice(last, m.index)}</span>)
    out.push(
      <a
        key={`${keyPrefix}-a-${i}`}
        href={m[2]}
        target="_blank"
        rel="noopener noreferrer"
        className="text-cyan-400 underline decoration-cyan-400/40 hover:decoration-cyan-400 font-medium"
      >
        {m[1]}
      </a>,
    )
    last = m.index + m[0].length
    i++
  }
  if (last < text.length) out.push(<span key={`${keyPrefix}-t-end`}>{text.slice(last)}</span>)
  return out
}

type CodeStatus =
  | { status: "pending"; missing: string[] }
  | {
      status: "ready"
      code: string
      groupCode: string
      url: string
      sharePrice: number
      totalPrice: number
      maxOccupants: number
  verifiedByName: string
  payerEmail: string
  paymentStatus: "unpaid" | "paid" | "expired"
    }
  | { status: "expired"; code: string }
  | { status: "error"; error: string }

const codeStatusCache = new Map<string, { ts: number; data: CodeStatus }>()

function fetchCodeStatus(sessionId: string, accommodationId: string): Promise<CodeStatus> {
  const key = `${sessionId}:${accommodationId}`
  return fetch("/api/accommodation/code-status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, accommodationId }),
  })
    .then(async (res) => {
      const json = (await res.json().catch(() => ({}))) as Partial<CodeStatus> & { error?: string }
      if (!res.ok || json.status === undefined) {
        return { status: "error", error: json.error || "Could not load code" } as CodeStatus
      }
      const data = json as CodeStatus
      codeStatusCache.set(key, { ts: Date.now(), data })
      return data
    })
    .catch(() => ({ status: "error", error: "Network error" }) as CodeStatus)
}

function AgreementCodeSticker({
  sessionId,
  accommodationId,
}: {
  sessionId: string
  accommodationId: string
}) {
  const [data, setData] = useState<CodeStatus | null>(() => {
    const cached = codeStatusCache.get(`${sessionId}:${accommodationId}`)
    return cached && Date.now() - cached.ts < 4000 ? cached.data : null
  })
  const [copied, setCopied] = useState(false)
  const errorRetries = useRef(0)

  const refresh = useCallback(() => {
    fetchCodeStatus(sessionId, accommodationId).then(setData)
  }, [sessionId, accommodationId])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    if (data?.status !== "pending") return
    const id = setInterval(refresh, 6000)
    return () => clearInterval(id)
  }, [data?.status, refresh])

  if (!data) {
    return (
      <span className="my-2 inline-flex items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-800/60 px-3 py-2 text-xs text-slate-400">
        <Loader2 size={14} className="animate-spin text-cyan-400" />
        Resolving your agreement code…
      </span>
    )
  }

  if (data.status === "error") {
    return (
      <span className="my-2 inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
        <AlertTriangle size={14} />
        {data.error}
        <button type="button" onClick={refresh} className="ml-1 underline">Retry</button>
      </span>
    )
  }

  if (data.status === "pending") {
    return (
      <div className="my-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 max-w-[320px]">
        <div className="flex items-center gap-2 mb-1">
          <Ticket size={14} className="text-amber-300" />
          <span className="text-amber-300 text-[11px] font-semibold uppercase tracking-wide">Code pending</span>
        </div>
        <p className="text-amber-100/90 text-xs leading-relaxed">I&apos;ll lock in your code once I have:</p>
        <ul className="mt-1.5 space-y-1">
          {data.missing.map((m) => (
            <li key={m} className="flex items-start gap-1.5 text-[11px] text-amber-100/80">
              <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              <span>{m}</span>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  if (data.status === "expired") {
    return (
      <div className="my-2 rounded-xl border border-slate-600/60 bg-slate-800/60 px-3 py-2.5 max-w-[320px]">
        <div className="flex items-center gap-2 mb-1">
          <Ticket size={14} className="text-slate-400" />
          <span className="text-slate-400 text-[11px] font-semibold uppercase tracking-wide">Code expired</span>
        </div>
        <p className="text-slate-300 text-xs">Your previous code <span className="font-mono text-slate-200">{data.code}</span> has expired.</p>
      </div>
    )
  }

  return (
    <div className="my-2 rounded-xl border border-cyan-500/40 bg-gradient-to-br from-cyan-500/10 to-cyan-500/5 px-3 py-2.5 max-w-[320px]">
      <div className="flex items-center gap-2 mb-1.5">
        <Ticket size={14} className="text-cyan-400" />
        <span className="text-cyan-400 text-[11px] font-semibold uppercase tracking-wide">Agreement code</span>
        {data.paymentStatus === "paid" && (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            <CheckCircle2 size={10} /> Paid
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-base font-bold text-slate-100 tracking-wider">{data.code}</span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(data.code)
            setCopied(true)
            setTimeout(() => setCopied(false), 1600)
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-600/60 bg-slate-800/60 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
        >
          {copied ? <CheckCircle2 size={11} className="text-emerald-400" /> : <Copy size={11} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {data.sharePrice > 0 && (
        <p className="mt-1 text-[11px] text-slate-400">
          Share: <span className="text-slate-200 font-semibold">₦{data.sharePrice.toLocaleString()}</span>
        </p>
      )}
      <a
        href={data.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 transition-colors"
      >
        Open booking page <ExternalLink size={11} />
      </a>
      <div className="mt-3 border-t border-cyan-500/20 pt-3">
        <KorapayAccommodationPayment personCode={data.code} payerEmail={data.payerEmail} payerName={data.verifiedByName} source="web_chat" />
      </div>
    </div>
  )
}

function renderMessageContent(
  text: string,
  sessionId: string,
  accommodationId: string,
  onVerificationUploaded?: (url: string) => void,
) {
  const specialTagPatterns = [
    { regex: /\[MATCH_FOUND:\s*(\{[\s\S]*?\})\]/, type: "match_found" as const },
    { regex: /\[MATCH_PROPOSAL:\s*(\{[\s\S]*?\})\]/, type: "match_proposal" as const },
    { regex: /\[MATCH_CONFIRMED:\s*(\{[\s\S]*?\})\]/, type: "match_confirmed" as const },
    { regex: /\[MATCH_SPLIT:\s*(\{[\s\S]*?\})\]/, type: "match_split" as const },
  ]

  for (const { regex, type } of specialTagPatterns) {
    const match = text.match(regex)
    if (match) {
      let data: Record<string, string> = {}
      try { data = JSON.parse(match[1]) } catch {}
      const beforeText = text.slice(0, match.index ?? 0).trim()
      const afterText = text.slice((match.index ?? 0) + match[0].length).trim()
      return [
        beforeText && <span key="before">{beforeText}</span>,
        <MatchNotificationCard key="card" type={type} data={data} sessionId={sessionId} accommodationId={accommodationId} />,
        afterText && <span key="after">{afterText}</span>,
      ].filter(Boolean)
    }
  }

  const roommateProfileRegex = /\[ROOMMATE_PROFILE:\s*(\{[^\]]*\})\]/
  const parts = text.split(roommateProfileRegex)
  const elements: React.ReactNode[] = []
  let codeStickersRendered = 0

  parts.forEach((part, partIdx) => {
    if (partIdx % 2 === 1) {
      let name = "You"
      try {
        const p = JSON.parse(part)
        name = p.full_name || "You"
      } catch {}
      elements.push(
        <div key={`rmcard-${partIdx}`} className="mt-3 mb-1 rounded-xl border border-cyan-500/30 bg-cyan-500/5 px-4 py-3 max-w-[260px]">
          <div className="flex items-center gap-2 mb-1">
            <Users size={14} className="text-cyan-400" />
            <span className="text-cyan-400 font-semibold text-xs uppercase tracking-wide">Roommate Registered</span>
          </div>
          <p className="text-slate-300 text-sm font-medium">{name}</p>
        </div>
      )
      return
    }

    const lines = part.split("\n")
    lines.forEach((line, i) => {
      const mediaMatch = line.match(/\[(IMAGE|VIDEO):\s*(https?:\/\/[^\]]+)\]/i)
      const verifyRequest = line.trim() === "[REQUEST_VERIFICATION_IMAGE]"
      if (mediaMatch) {
        const before = line.slice(0, mediaMatch.index).trim()
        const after = line.slice((mediaMatch.index ?? 0) + mediaMatch[0].length).trim()
        if (before) elements.push(<span key={`media-before-${partIdx}-${i}`}>{renderInlineWithLinks(before, `media-before-${partIdx}-${i}`)} </span>)
        if (mediaMatch[1].toUpperCase() === "IMAGE") {
          elements.push(<img key={`img-${partIdx}-${i}`} src={mediaMatch[2]} alt="Property" className="mt-2 mb-1 w-full max-w-[260px] rounded-xl border border-slate-700/50 object-cover" />)
        } else {
          elements.push(<video key={`vid-${partIdx}-${i}`} src={mediaMatch[2]} controls playsInline preload="metadata" className="mt-2 mb-1 w-full max-w-[260px] rounded-xl border border-slate-700/50" />)
        }
        if (after) elements.push(<span key={`media-after-${partIdx}-${i}`}> {renderInlineWithLinks(after, `media-after-${partIdx}-${i}`)}</span>)
      } else if (verifyRequest) {
        elements.push(
          <VerificationUploadCard
            key={`vcard-${partIdx}-${i}`}
            sessionId={sessionId}
            accommodationId={accommodationId}
            onUploaded={(url) => onVerificationUploaded?.(url)}
          />,
        )
      } else if (/\[GENERATE_CODE(?:_URL)?\]/.test(line)) {
        const stripped = line
          .replace(/\[([^\]]+)\]\(\[GENERATE_CODE_URL\]\)/g, "")
          .replace(/\s*[—-]\s*\[GENERATE_CODE_URL\]/g, "")
          .replace(/\[GENERATE_CODE_URL\]/g, "")
          .replace(/\[GENERATE_CODE\]/g, "")
          .trim()
        if (stripped) {
          elements.push(<span key={`ln-${partIdx}-${i}-text`}>{renderInlineWithLinks(stripped, `ln-${partIdx}-${i}`)}{"\n"}</span>)
        }
        if (codeStickersRendered === 0) {
          elements.push(
            <AgreementCodeSticker
              key={`code-${partIdx}-${i}`}
              sessionId={sessionId}
              accommodationId={accommodationId}
            />,
          )
          codeStickersRendered++
        }
      } else {
        const inline = renderInlineWithLinks(line, `ln-${partIdx}-${i}`)
        elements.push(
          <span key={`ln-${partIdx}-${i}`}>
            {inline}
            {i < lines.length - 1 ? "\n" : ""}
          </span>,
        )
      }
    })
  })

  return elements
}

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return crypto.randomUUID()
  try {
    const storage = window.localStorage
    let id = storage.getItem("tobixai_session")
    if (!id) {
      id = crypto.randomUUID()
      storage.setItem("tobixai_session", id)
    }
    return id
  } catch {
    return crypto.randomUUID()
  }
}

interface PendingMatch {
  seeker_id: string
  partner_id: string
  accommodation_id: string
  type: "match_found" | "match_proposal"
  partner_faculty: string
  partner_level: string
  partner_gender: string
  partner_tribe: string
  partner_religion: string
  user_consent: string
  partner_consent: string
  has_chat_message: boolean
  chat_id: string | null
}

interface UnmatchNotice {
  seeker_id: string
  accommodation_id: string | null
  accommodation_name: string | null
  reason: string
  unmatched_at: string
}

export default function AccommodationClient({
  accommodations,
}: {
  accommodations: Accommodation[]
}) {
  const [liveListings, setLiveListings] = useState<Accommodation[]>(accommodations)
  const [selectedListing, setSelectedListing] = useState<Accommodation | null>(null)
  const [detailsListing, setDetailsListing] = useState<Accommodation | null>(null)
  const [detailsMediaIndex, setDetailsMediaIndex] = useState(0)
  const [recommendationPreferences, setRecommendationPreferences] = useState<AccommodationPreferences | null>(null)
  const [showSmartPicks, setShowSmartPicks] = useState(false)
  const [surprisePickId, setSurprisePickId] = useState<string | null>(null)
  const [aiRecommendations, setAiRecommendations] = useState<Array<{ listing: Accommodation; reason: string }> | null>(null)
  const [aiRecommendationsLoading, setAiRecommendationsLoading] = useState(false)
  const [aiRecommendationsError, setAiRecommendationsError] = useState<string | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("All")
  const [campusFilter, setCampusFilter] = useState<CampusId>("oye")
  const [areaFilter, setAreaFilter] = useState("All")
  const [priceRange, setPriceRange] = useState<[number, number]>([
    0,
    Math.max(500000, ...accommodations.map(listing => listing.max_price)),
  ])
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([])
  const [distanceFilter, setDistanceFilter] = useState("All")
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [inputText, setInputText] = useState("")
  const [sessionId] = useState<string>(() => getOrCreateSessionId())
  const [profileName, setProfileName] = useState(() => getLocalUserInfo()?.name?.trim() ?? "")
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => {
    const name = getLocalUserInfo()?.name?.trim() ?? ""
    if (name) setProfileName(name)
    setRecommendationPreferences(getAccommodationPreferences())
    void ensureProfile()
  }, [])

  const [historyPanelOpen, setHistoryPanelOpen] = useState(false)
  const [pastSessions, setPastSessions] = useState<{ id: string; accommodation_id: string; accommodation_name: string; messages: unknown[]; updated_at: string }[]>([])
  const [pastSessionsLoading, setPastSessionsLoading] = useState(false)
  const [pendingMatch, setPendingMatch] = useState<PendingMatch | null>(null)
  const [hasAiNotification, setHasAiNotification] = useState(false)
  const [unmatchNotice, setUnmatchNotice] = useState<UnmatchNotice | null>(null)
  const [rateLimitError, setRateLimitError] = useState<string | null>(null)
  const [showEmailGate, setShowEmailGate] = useState(false)
  const [pendingChatListing, setPendingChatListing] = useState<Accommodation | null>(null)
  const [agentPhase, setAgentPhase] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const selectedListingRef = useRef<Accommodation | null>(null)
  selectedListingRef.current = selectedListing

  const { messages, sendMessage, setMessages, status, error: chatError } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/accommodation/negotiate",
      prepareSendMessagesRequest: ({ messages }) => ({
        body: {
          messages,
          accommodationId: selectedListingRef.current?.id,
          sessionId,
          profileName,
        },
      }),
    }),
  })

  const isStreaming = status === "streaming" || status === "submitted"
  const availableListings = useMemo(
    () => liveListings.filter(listing => listing.is_available && listing.rooms_available > 0),
    [liveListings],
  )

  const types = useMemo(
    () => ["All", ...Array.from(new Set(availableListings.map((a) => a.type)))],
    [availableListings],
  )

  const allAmenities = useMemo(
    () => Array.from(new Set(availableListings.flatMap((a) => a.amenities ?? []))),
    [availableListings],
  )

  const campusCounts = useMemo(
    () =>
      CAMPUSES.reduce<Record<CampusId, number>>(
        (acc, c) => {
          acc[c.id] = availableListings.filter((a) => (a.campus ?? "oye") === c.id).length
          return acc
        },
        { oye: 0, ikole: 0 },
      ),
    [availableListings],
  )

  const areaOptions = useMemo(
    () => ["All", ...(getCampus(campusFilter)?.areas ?? [])],
    [campusFilter],
  )

  const allPrices = useMemo(
    () => availableListings.flatMap((a) => [a.min_price, a.max_price]).filter(Boolean),
    [availableListings],
  )

  const minAvailablePrice = Math.min(...allPrices, 0)
  const maxAvailablePrice = Math.max(...allPrices, 500000)

  const filtered = useMemo(() => {
    return availableListings.filter((a) => {
      const matchSearch =
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.location.toLowerCase().includes(search.toLowerCase()) ||
        (a.area ?? "").toLowerCase().includes(search.toLowerCase())
      const matchCampus = (a.campus ?? "oye") === campusFilter
      const matchArea = areaFilter === "All" || a.area === areaFilter
      const matchType = typeFilter === "All" || a.type === typeFilter

      const matchPrice =
        (a.min_price >= priceRange[0] && a.min_price <= priceRange[1]) ||
        (a.max_price >= priceRange[0] && a.max_price <= priceRange[1]) ||
        (a.min_price <= priceRange[0] && a.max_price >= priceRange[1])

      const matchAmenities =
        selectedAmenities.length === 0 ||
        selectedAmenities.every((amenity) => a.amenities?.includes(amenity))

      const matchDistance =
        distanceFilter === "All" ||
        (a.distance_from_campus ?? "") === distanceFilter

      return matchSearch && matchCampus && matchArea && matchType && matchPrice && matchAmenities && matchDistance
    })
  }, [areaFilter, availableListings, campusFilter, distanceFilter, priceRange, search, selectedAmenities, typeFilter])

  const smartRecommendations = useMemo(() => {
    const preferences = recommendationPreferences ?? {
      campus: campusFilter,
      budgetMin: priceRange[0],
      budgetMax: priceRange[1],
      roomType: typeFilter === "All" ? undefined : typeFilter,
      area: areaFilter === "All" ? undefined : areaFilter,
      amenities: selectedAmenities,
    }
    return availableListings
      .map(listing => ({ listing, ...scoreAccommodation(listing, preferences) }))
      .sort((a, b) => b.score - a.score || a.listing.name.localeCompare(b.listing.name))
      .slice(0, 3)
  }, [areaFilter, availableListings, campusFilter, priceRange, recommendationPreferences, selectedAmenities, typeFilter])

  const surprisePick = useMemo(
    () => availableListings.find(listing => listing.id === surprisePickId) ?? null,
    [availableListings, surprisePickId],
  )

  const listingMedia = (listing: Accommodation) => [
    ...(listing.image_urls ?? []).filter(Boolean),
    ...(listing.image_url && !(listing.image_urls ?? []).includes(listing.image_url) ? [listing.image_url] : []),
    ...(listing.video_url ? [listing.video_url] : []),
  ]
  const listingCover = (listing: Accommodation) => listing.image_url || listing.image_urls?.find(Boolean) || ""

  function surpriseMe() {
    const candidates = filtered
    if (!candidates.length) return
    const differentCandidates = candidates.filter(listing => listing.id !== surprisePickId)
    const pool = differentCandidates.length ? differentCandidates : candidates
    setSurprisePickId(pool[Math.floor(Math.random() * pool.length)].id)
    setShowSmartPicks(true)
  }

  function useSavedPreferences() {
    const preferences = getAccommodationPreferences()
    if (!preferences) return
    setRecommendationPreferences(preferences)
    if (preferences.campus) setCampusFilter(preferences.campus)
    if (typeof preferences.budgetMax === "number") {
      setPriceRange([preferences.budgetMin ?? 0, Math.max(preferences.budgetMin ?? 0, preferences.budgetMax)])
    }
    if (preferences.roomType && preferences.roomType !== "any") {
      const matchingType = types.find(type => type.toLocaleLowerCase().includes(preferences.roomType!.replace(/[_-]/g, " ").toLocaleLowerCase()))
      if (matchingType) setTypeFilter(matchingType)
    }
    if (preferences.area) {
      const matchingArea = getCampus(preferences.campus ?? campusFilter)?.areas.find(area =>
        area.toLocaleLowerCase() === preferences.area?.toLocaleLowerCase(),
      )
      if (matchingArea) setAreaFilter(matchingArea)
    }
    if (preferences.amenities?.length) setSelectedAmenities(preferences.amenities)
    setShowSmartPicks(true)
    document.getElementById("listings")?.scrollIntoView({ behavior: "smooth" })
  }

  function saveCurrentPreferences() {
    const preferences: AccommodationPreferences = {
      campus: campusFilter,
      budgetMin: priceRange[0],
      budgetMax: priceRange[1],
      roomType: typeFilter === "All" ? undefined : typeFilter,
      area: areaFilter === "All" ? undefined : areaFilter,
      amenities: selectedAmenities,
    }
    saveAccommodationPreferences(preferences)
    setRecommendationPreferences(preferences)
  }

  async function requestAiRecommendations() {
    const preferences = recommendationPreferences ?? getAccommodationPreferences() ?? {
      campus: campusFilter,
      budgetMin: priceRange[0],
      budgetMax: priceRange[1],
      roomType: typeFilter === "All" ? undefined : typeFilter,
      area: areaFilter === "All" ? undefined : areaFilter,
      amenities: selectedAmenities,
    }
    const profile = getLocalUserInfo()
    setRecommendationPreferences(preferences)
    setAiRecommendations(null)
    setAiRecommendationsError(null)
    setAiRecommendationsLoading(true)

    try {
      const response = await fetch("/api/accommodation/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          preferences,
          profile: {
            faculty: profile?.faculty,
            level: profile?.level,
          },
        }),
      })
      const contentType = response.headers.get("content-type") ?? ""
      if (!contentType.toLowerCase().includes("application/json")) {
        if (response.status === 404) {
          throw new Error("The TobixAI shortlist service is not available on this site version yet. Deploy the latest app version, then try again.")
        }
        throw new Error(`TobixAI returned an unexpected response (HTTP ${response.status}). Please try again later.`)
      }
      let result: unknown
      try {
        result = await response.json()
      } catch {
        throw new Error("TobixAI returned an unreadable response. Please try again later.")
      }
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && typeof result.error === "string"
          ? result.error
          : "TobixAI could not prepare suggestions. Please try again."
        throw new Error(message)
      }
      if (!result || typeof result !== "object" || !("recommendations" in result) || !Array.isArray(result.recommendations)) {
        throw new Error("TobixAI returned an invalid response. Please try again.")
      }
      const suggestions = result.recommendations.flatMap((item: unknown) => {
        if (!item || typeof item !== "object" || !("id" in item) || !("reason" in item)) return []
        if (typeof item.id !== "string" || typeof item.reason !== "string") return []
        const listing = availableListings.find(candidate => String(candidate.id) === item.id)
        return listing ? [{ listing, reason: item.reason }] : []
      })
      setAiRecommendations(suggestions)
    } catch (error) {
      setAiRecommendationsError(error instanceof Error ? error.message : "TobixAI could not prepare suggestions. Please try again.")
    } finally {
      setAiRecommendationsLoading(false)
    }
  }

  useEffect(() => {
    if (!detailsListing) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDetailsListing(null)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [detailsListing])

  useEffect(() => {
    if (!chatError) return
    const msg = String((chatError as { message?: string })?.message ?? chatError)
    if (msg.includes("429") || msg.toLowerCase().includes("limit")) {
      setRateLimitError("You have reached today's chat limit (30 messages). Come back tomorrow.")
    }
  }, [chatError])

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel("accommodations-realtime")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "accommodations" },
        (payload) => {
          const updated = payload.new as Accommodation
          setLiveListings((prev) =>
            prev.map((a) => (a.id === updated.id ? { ...a, rooms_available: updated.rooms_available, is_available: updated.is_available } : a)),
          )
          setSelectedListing((prev) => (prev && prev.id === updated.id ? { ...prev, rooms_available: updated.rooms_available, is_available: updated.is_available } : prev))
        },
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  const chatOpenRef = useRef(false)
  chatOpenRef.current = chatOpen
  const selectedListingIdRef = useRef<string | undefined>(undefined)
  selectedListingIdRef.current = selectedListing?.id

  useEffect(() => {
    if (!sessionId) return
    const supabase = createClient()
    const channel = supabase
      .channel(`chat-history-${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "chat_histories",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const row = payload.new as { accommodation_id: string; messages: unknown[] }
          if (Array.isArray(row.messages)) {
            if (chatOpenRef.current && selectedListingIdRef.current === row.accommodation_id) {
              setMessages(row.messages as Parameters<typeof setMessages>[0])
            }
          }
        },
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [sessionId, setMessages])

  useEffect(() => {
    if (!sessionId) return
    const poll = () => {
      fetch(`/api/accommodation/pending-match?sessionId=${sessionId}`)
        .then((r) => r.json())
        .then(({ match, notice }) => {
          setPendingMatch(match ?? null)
          setUnmatchNotice(notice ?? null)
        })
        .catch(() => {})
    }
    poll()
    const interval = setInterval(poll, 30_000)
    return () => clearInterval(interval)
  }, [sessionId])

  async function dismissUnmatchNotice() {
    if (!unmatchNotice) return
    const seekerId = unmatchNotice.seeker_id
    setUnmatchNotice(null)
    try {
      await fetch("/api/accommodation/ack-notice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seekerId, sessionId }),
      })
    } catch {}
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function loadPastSessions() {
    setPastSessionsLoading(true)
    try {
      const res = await fetch(`/api/accommodation/history?sessionId=${sessionId}&list=true`)
      if (res.ok) {
        const { sessions } = await res.json()
        setPastSessions(sessions ?? [])
      }
    } catch {} finally {
      setPastSessionsLoading(false)
    }
  }

  async function loadChatHistory(listing: Accommodation) {
    setHistoryLoading(true)
    try {
      const res = await fetch(`/api/accommodation/history?sessionId=${sessionId}&accommodationId=${listing.id}`)
      if (res.ok) {
        const { messages: stored } = await res.json()
        if (stored && stored.length > 0) {
          setMessages(stored)
          return
        }
      }
    } catch {} finally {
      setHistoryLoading(false)
    }
    setMessages([])
  }

  async function openChat(listing: Accommodation) {
    setHasAiNotification(false)
    await ensureProfile()
    if (!hasStoredEmail()) {
      setPendingChatListing(listing)
      setShowEmailGate(true)
      return
    }

    setSelectedListing(listing)
    setInputText("")
    setChatOpen(true)
    await loadChatHistory(listing)

    linkSessionToProfile(sessionId)
    trackAIConversation()
  }

  async function handleEmailGateComplete() {
    await ensureProfile()
    const savedName = getLocalUserInfo()?.name?.trim()
    if (savedName) setProfileName(savedName)
    setShowEmailGate(false)
    if (pendingChatListing) {
      setSelectedListing(pendingChatListing)
      setInputText("")
      setChatOpen(true)
      await loadChatHistory(pendingChatListing)
      linkSessionToProfile(sessionId)
      trackAIConversation()
      setPendingChatListing(null)
    }
  }

  function closeChat() {
    setChatOpen(false)
    setSelectedListing(null)
    setMessages([])
    setInputText("")
    setAgentPhase(false)
    setPendingChatListing(null)
  }

  function handleSend(text: string) {
    if (!text.trim() || isStreaming || !selectedListing) return
    setRateLimitError(null)
    sendMessage({ text })
    setInputText("")
  }

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      {showEmailGate && (
        <EmailGateModal
          context="ai_chat"
          accommodationName={pendingChatListing?.name}
          onComplete={handleEmailGateComplete}
        />
      )}

      {/* Hero with live listing count & quick actions */}
      <section className="relative pt-24 pb-10 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(8,145,178,0.16),transparent_62%)] pointer-events-none" />
        <div className="max-w-4xl mx-auto relative text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-3.5 py-2 text-xs font-medium text-cyan-200">
            <Home size={13} />
            {availableListings.length} places to explore near FUOYE
          </div>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground md:text-6xl text-balance">
            Find a place that feels <span className="text-primary">right.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
            Browse on your own, get picks based on what matters to you, or ask TobixAI to help compare and negotiate. Choose the path that works for you.
          </p>

          <div className="mx-auto mt-7 grid max-w-5xl gap-3 text-left sm:grid-cols-2 lg:grid-cols-5">
            <a href="#listings" className="group flex min-h-[118px] flex-col rounded-2xl border border-slate-700/70 bg-slate-900/65 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-400/40 hover:bg-slate-900 motion-reduce:transform-none motion-reduce:transition-none">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300"><Search size={17} /></span>
              <span className="mt-3 text-sm font-semibold text-white">Browse places</span>
              <span className="mt-1 text-xs leading-5 text-slate-400">Explore and compare yourself</span>
            </a>
            <button type="button" onClick={() => { setShowSmartPicks(value => !value); if (!recommendationPreferences) setRecommendationPreferences(getAccommodationPreferences()) }} className="group flex min-h-[118px] flex-col rounded-2xl border border-cyan-400/30 bg-cyan-400/[0.07] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/55 hover:bg-cyan-400/[0.11] motion-reduce:transform-none motion-reduce:transition-none">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-200"><Sparkles size={17} /></span>
              <span className="mt-3 text-sm font-semibold text-white">Smart picks</span>
              <span className="mt-1 text-xs leading-5 text-slate-300">Fast, explainable preference matching</span>
            </button>
            <button type="button" onClick={() => { setShowSmartPicks(true); void requestAiRecommendations() }} className="group flex min-h-[118px] flex-col rounded-2xl border border-fuchsia-400/20 bg-fuchsia-400/[0.04] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-fuchsia-300/45 hover:bg-fuchsia-400/[0.08] motion-reduce:transform-none motion-reduce:transition-none">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fuchsia-400/10 text-fuchsia-200"><Bot size={17} /></span>
              <span className="mt-3 text-sm font-semibold text-white">AI shortlist</span>
              <span className="mt-1 text-xs leading-5 text-slate-400">Ask TobixAI to compare available places</span>
            </button>
            <button type="button" onClick={surpriseMe} className="group flex min-h-[118px] flex-col rounded-2xl border border-violet-400/20 bg-violet-400/[0.04] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-violet-300/45 hover:bg-violet-400/[0.08] motion-reduce:transform-none motion-reduce:transition-none">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-400/10 text-violet-200"><Star size={17} /></span>
              <span className="mt-3 text-sm font-semibold text-white">Surprise me</span>
              <span className="mt-1 text-xs leading-5 text-slate-400">Get a random available place</span>
            </button>
            <Link href="/accommodation/request" className="group flex min-h-[118px] flex-col rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.04] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300/45 hover:bg-emerald-400/[0.08] motion-reduce:transform-none motion-reduce:transition-none">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-200"><Megaphone size={17} /></span>
              <span className="mt-3 text-sm font-semibold text-white">Request a place</span>
              <span className="mt-1 text-xs leading-5 text-slate-400">Tell us what you need</span>
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link
              href="/accommodation/roommate"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-2.5 text-xs font-semibold text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
            >
              <Users size={14} /> Find a roommate
            </Link>
            <button
              onClick={() => {
                setHistoryPanelOpen(true)
                loadPastSessions()
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-2.5 text-xs font-semibold text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
            >
              <History size={14} /> Recent AI chats
            </button>
          </div>
        </div>
      </section>

      {showSmartPicks && (
        <section aria-labelledby="smart-picks-title" className="mx-auto mb-8 max-w-6xl px-4">
          <div className="overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#0c1b2b] via-[#0a1421] to-[#0b1220] p-5 shadow-xl shadow-cyan-950/10 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300"><Sparkles size={13} /> Personalized discovery</p>
                <h2 id="smart-picks-title" className="mt-2 text-xl font-semibold text-white sm:text-2xl">{surprisePick ? "A place picked for you" : "Good places to start"}</h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-400">
                  Browse independently, use the transparent preference ranking, or request a separate TobixAI shortlist. Negotiation remains optional.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={saveCurrentPreferences} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-3 text-xs font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:text-cyan-100"><CheckCircle2 size={14} /> Save these filters</button>
                {recommendationPreferences && <button type="button" onClick={useSavedPreferences} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-cyan-300/20 px-3 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-300/10"><Filter size={14} /> Apply saved filters</button>}
                <button type="button" onClick={surpriseMe} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-3 text-xs font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:text-white"><Star size={14} /> Pick another</button>
                <button type="button" aria-label="Close personalized suggestions" onClick={() => { setShowSmartPicks(false); setSurprisePickId(null) }} className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:text-white"><X size={15} /></button>
              </div>
            </div>
            {surprisePick ? (
              <div className="mt-5 grid gap-4 rounded-2xl border border-violet-300/20 bg-violet-300/[0.04] p-4 sm:grid-cols-[180px_1fr_auto] sm:items-center">
                <div className="h-32 overflow-hidden rounded-xl bg-slate-900">
                {listingCover(surprisePick) ? <img src={listingCover(surprisePick)} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-600"><Home size={28} /></div>}
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-200">Random available pick</p>
                  <h3 className="mt-1 text-lg font-semibold text-white">{surprisePick.name}</h3>
                  <p className="mt-1 text-xs text-slate-400">{surprisePick.location} · ₦{surprisePick.min_price.toLocaleString()}–₦{surprisePick.max_price.toLocaleString()} / year</p>
                </div>
                <button type="button" onClick={() => { setDetailsListing(surprisePick); setDetailsMediaIndex(0) }} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-violet-300 px-4 text-xs font-bold text-slate-950 transition hover:bg-violet-200">Explore place <ArrowRight size={14} /></button>
              </div>
            ) : smartRecommendations.length ? (
              <div className="mt-5 grid gap-3 md:grid-cols-3">
                {smartRecommendations.map(({ listing, score, reasons }, index) => (
                  <button key={listing.id} type="button" onClick={() => { setDetailsListing(listing); setDetailsMediaIndex(0) }} className="group overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-950/50 text-left transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/40 motion-reduce:transform-none motion-reduce:transition-none">
                    <div className="relative h-36 bg-slate-900">
                      {listingCover(listing) ? <img src={listingCover(listing)} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none" /> : <div className="flex h-full items-center justify-center text-slate-600"><Home size={28} /></div>}
                      <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-1 text-[10px] font-semibold text-cyan-200">Pick {index + 1} · {score}% fit</span>
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-white">{listing.name}</h3>
                      <p className="mt-1 text-xs text-slate-400">{listing.location} · {listing.type}</p>
                      <p className="mt-3 text-xs font-semibold text-cyan-200">₦{listing.min_price.toLocaleString()}–₦{listing.max_price.toLocaleString()} / year</p>
                      <p className="mt-2 min-h-8 text-[11px] leading-4 text-slate-500">{reasons.length ? reasons.join(" · ") : "Available near your selected campus"}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : <p className="mt-5 rounded-xl border border-slate-700/70 bg-slate-950/40 p-4 text-sm text-slate-400">No available places to recommend right now. Try the campus and budget filters or send a room request.</p>}
            <div className="mt-5 border-t border-slate-700/70 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">TobixAI shortlist</h3>
                  <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">When you ask, TobixAI receives your housing preferences, saved faculty/level as optional context, and public listing details. Rankings use housing fit. Your name, contact details, gender, documents, and uploads are not sent.</p>
                </div>
                <button type="button" onClick={() => void requestAiRecommendations()} disabled={aiRecommendationsLoading || availableListings.length === 0} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-fuchsia-300/30 bg-fuchsia-300/[0.08] px-4 text-xs font-semibold text-fuchsia-100 transition hover:bg-fuchsia-300/[0.14] disabled:cursor-not-allowed disabled:opacity-50">
                  {aiRecommendationsLoading ? <Loader2 size={14} className="animate-spin" /> : <Bot size={14} />}
                  {aiRecommendationsLoading ? "Finding matches…" : aiRecommendations ? "Refresh AI picks" : "Ask TobixAI"}
                </button>
              </div>
              {aiRecommendationsError && <p role="alert" className="mt-3 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-3 text-xs text-rose-200">{aiRecommendationsError}</p>}
              {aiRecommendationsLoading && <p role="status" className="mt-3 text-xs text-slate-400">Comparing available listings with the preferences you selected…</p>}
              {!aiRecommendationsLoading && aiRecommendations && aiRecommendations.length === 0 && <p className="mt-3 rounded-xl border border-slate-700/70 bg-slate-950/40 p-3 text-xs text-slate-400">TobixAI did not find a strong match. You can still browse every available listing or adjust your filters.</p>}
              {!aiRecommendationsLoading && Boolean(aiRecommendations?.length) && (
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  {aiRecommendations?.map(({ listing, reason }, index) => (
                    <button key={listing.id} type="button" onClick={() => { setDetailsListing(listing); setDetailsMediaIndex(0) }} className="group rounded-2xl border border-fuchsia-300/20 bg-slate-950/50 p-4 text-left transition hover:border-fuchsia-300/45">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-fuchsia-200">TobixAI suggestion {index + 1}</span>
                      <h4 className="mt-2 font-semibold text-white">{listing.name}</h4>
                      <p className="mt-1 text-xs text-slate-400">{listing.location} · {listing.type}</p>
                      <p className="mt-2 text-xs font-semibold text-cyan-200">₦{listing.min_price.toLocaleString()}–₦{listing.max_price.toLocaleString()} / year</p>
                      <p className="mt-2 text-xs leading-5 text-slate-400">{reason}</p>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-fuchsia-200">View full details <ArrowRight size={13} /></span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Unmatch and Pending Match Banners */}
      {unmatchNotice && (
        <section className="max-w-5xl mx-auto px-4 mb-4">
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 px-5 py-4">
            <div className="flex items-start gap-3">
              <Users size={18} className="text-amber-400 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-amber-400 font-semibold text-sm mb-1">Roommate Finder Notice</p>
                <p className="text-xs text-slate-300 leading-relaxed mb-2">{unmatchNotice.reason}</p>
                <button
                  onClick={dismissUnmatchNotice}
                  className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-medium px-4 py-1.5 rounded-lg transition-colors"
                >
                  Got it, dismiss
                </button>
              </div>
              <button onClick={dismissUnmatchNotice} className="text-slate-500 hover:text-slate-300 shrink-0">
                <X size={14} />
              </button>
            </div>
          </div>
        </section>
      )}

      {pendingMatch && pendingMatch.user_consent !== "agreed" && (
        <section className="max-w-5xl mx-auto px-4 mb-4">
          <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 px-5 py-4">
            <div className="flex items-start gap-3">
              <Users size={18} className="text-cyan-400 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-cyan-400 font-semibold text-sm mb-1">Roommate Match Found!</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-slate-300 mb-3">
                  {pendingMatch.partner_gender && <span>Gender: <span className="text-white font-medium">{pendingMatch.partner_gender}</span></span>}
                  {pendingMatch.partner_level && <span>Level: <span className="text-white font-medium">{pendingMatch.partner_level}</span></span>}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={async () => {
                      await fetch("/api/accommodation/roommate-consent", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          seekerId: pendingMatch.seeker_id,
                          partnerId: pendingMatch.partner_id,
                          accommodationId: pendingMatch.accommodation_id,
                          sessionId,
                          decision: "agreed",
                        }),
                      })
                      setPendingMatch(null)
                    }}
                    className="bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-medium px-4 py-1.5 rounded-lg transition-colors"
                  >
                    Agree to Match
                  </button>
                  <button
                    onClick={async () => {
                      await fetch("/api/accommodation/roommate-consent", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          seekerId: pendingMatch.seeker_id,
                          partnerId: pendingMatch.partner_id,
                          accommodationId: pendingMatch.accommodation_id,
                          sessionId,
                          decision: "disagreed",
                        }),
                      })
                      setPendingMatch(null)
                    }}
                    className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-medium px-4 py-1.5 rounded-lg transition-colors"
                  >
                    Decline
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Campus Tabs & Side-Scrolling Mobile Area Chips */}
      <section className="max-w-5xl mx-auto px-4 mb-5" id="listings">
        <div role="tablist" aria-label="Choose FUOYE campus" className="inline-flex w-full sm:w-auto rounded-xl border border-slate-700/60 bg-slate-900/60 p-1">
          {CAMPUSES.map((c) => {
            const active = campusFilter === c.id
            return (
              <button
                key={c.id}
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setCampusFilter(c.id)
                  setAreaFilter("All")
                }}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  active ? "bg-cyan-400 text-[#080d17]" : "text-slate-400 hover:text-white"
                }`}
              >
                {c.label}
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-[#080d17]/20 text-[#080d17]" : "bg-slate-700/60 text-slate-300"}`}>
                  {campusCounts[c.id]}
                </span>
              </button>
            )
          })}
        </div>

        {/* Swipeable area chips */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 shrink-0">
            <MapPin size={12} /> Area:
          </span>
          {areaOptions.map((area) => {
            const active = areaFilter === area
            return (
              <button
                key={area}
                onClick={() => setAreaFilter(area)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors shrink-0 ${
                  active
                    ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-300 shadow-sm"
                    : "border-slate-700/60 bg-slate-900/40 text-slate-400 hover:text-white hover:border-slate-600"
                }`}
              >
                {area}
              </button>
            )
          })}
        </div>
      </section>

      {/* Glass Search & Filter Toolbar */}
      <section className="max-w-5xl mx-auto px-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-700/60 bg-slate-900/80 p-3 backdrop-blur-md shadow-lg">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hostel name, street..."
              className="w-full rounded-xl border border-slate-700/60 bg-slate-950/60 px-4 py-2.5 pl-10 pr-9 text-base text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                <X size={14} />
              </button>
            )}
          </div>

          <div className="relative">
            <Filter size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full sm:w-auto bg-slate-950/60 border border-slate-700/60 text-white rounded-xl pl-10 pr-8 py-2.5 text-sm focus:outline-none focus:border-cyan-400/50 appearance-none cursor-pointer"
            >
              {types.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowAdvancedFilters((o) => !o)}
            className={`flex items-center justify-center gap-2 border rounded-xl px-4 py-2.5 text-sm transition-colors shrink-0 ${
              showAdvancedFilters || selectedAmenities.length > 0 || priceRange[0] > 0 || priceRange[1] < maxAvailablePrice || distanceFilter !== "All"
                ? "bg-cyan-500/15 border-cyan-400/50 text-cyan-300"
                : "bg-slate-950/60 border-slate-700/60 text-slate-300 hover:border-cyan-400/40"
            }`}
          >
            <SlidersHorizontal size={15} />
            Filters
            {(selectedAmenities.length > 0 || priceRange[0] > 0 || priceRange[1] < maxAvailablePrice || distanceFilter !== "All") && (
              <span className="bg-cyan-400 text-[#080d17] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {selectedAmenities.length + (priceRange[0] > 0 || priceRange[1] < maxAvailablePrice ? 1 : 0) + (distanceFilter !== "All" ? 1 : 0)}
              </span>
            )}
            {showAdvancedFilters ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {/* Places found count */}
        <div className="mt-3 flex items-center justify-between text-xs text-slate-400 px-1">
          <span>Showing <strong className="text-white font-semibold">{filtered.length}</strong> available place{filtered.length !== 1 ? "s" : ""}</span>
          {(selectedAmenities.length > 0 || priceRange[0] > 0 || priceRange[1] < maxAvailablePrice || distanceFilter !== "All" || search || typeFilter !== "All") && (
            <button
              onClick={() => {
                setSearch("")
                setTypeFilter("All")
                setAreaFilter("All")
                setPriceRange([0, maxAvailablePrice])
                setSelectedAmenities([])
                setDistanceFilter("All")
              }}
              className="text-cyan-400 hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Advanced Filters Drawer */}
        {showAdvancedFilters && (
          <div className="mt-3 bg-slate-900/90 border border-slate-700/60 rounded-2xl p-5 space-y-5 backdrop-blur-md shadow-xl">
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-white font-medium text-sm">Annual budget range</label>
                <span className="text-cyan-300 text-xs font-semibold tabular-nums">₦{priceRange[0].toLocaleString()} – ₦{priceRange[1].toLocaleString()}</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs text-slate-400">Minimum budget
                  <input type="range" min={minAvailablePrice} max={maxAvailablePrice} step={10000} value={Math.min(priceRange[0], maxAvailablePrice)} onChange={event => setPriceRange([Math.min(Number(event.target.value), priceRange[1]), priceRange[1]])} className="mt-2 h-2 w-full cursor-pointer accent-cyan-400" />
                </label>
                <label className="text-xs text-slate-400">Maximum budget
                  <input type="range" min={minAvailablePrice} max={maxAvailablePrice} step={10000} value={Math.min(priceRange[1], maxAvailablePrice)} onChange={event => setPriceRange([priceRange[0], Math.max(Number(event.target.value), priceRange[0])])} className="mt-2 h-2 w-full cursor-pointer accent-cyan-400" />
                </label>
              </div>
            </div>

            {allAmenities.length > 0 && (
              <div>
                <label className="text-white font-medium text-sm mb-3 block">Amenities</label>
                <div className="flex flex-wrap gap-2">
                  {allAmenities.map((amenity) => {
                    const isSelected = selectedAmenities.includes(amenity)
                    return (
                      <button
                        key={amenity}
                        onClick={() => {
                          setSelectedAmenities((prev) => isSelected ? prev.filter((a) => a !== amenity) : [...prev, amenity])
                        }}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                          isSelected
                            ? "bg-cyan-500/20 border border-cyan-400/50 text-cyan-300"
                            : "bg-slate-800/60 border border-slate-700/60 text-slate-400 hover:text-white"
                        }`}
                      >
                        {amenityIcons[amenity] || null}
                        {amenity}
                        {isSelected && <CheckCircle2 size={12} />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* My Chats panel */}
        {historyPanelOpen && (
          <div className="mt-4 bg-slate-900/90 border border-slate-700/60 rounded-2xl p-5 backdrop-blur-md">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-white font-semibold text-sm">Your Recent AI Chats</h3>
                <p className="text-slate-500 text-xs mt-0.5">Saved for easy access</p>
              </div>
              <button onClick={() => setHistoryPanelOpen(false)} className="text-slate-500 hover:text-white">
                <X size={16} />
              </button>
            </div>
            {pastSessionsLoading ? (
              <div className="flex gap-1 justify-center py-6">
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            ) : pastSessions.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-6">No recent chat sessions found.</p>
            ) : (
              <div className="space-y-2">
                {pastSessions.map((s) => {
                  const listing = liveListings.find((a) => a.id === s.accommodation_id)
                  return (
                    <div key={s.id} className="flex items-center justify-between gap-3 bg-slate-800/60 rounded-xl px-4 py-3 border border-slate-700/40">
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{s.accommodation_name}</p>
                        <p className="text-slate-500 text-xs">Updated {new Date(s.updated_at).toLocaleDateString()}</p>
                      </div>
                      {listing && (
                        <button
                          onClick={() => {
                            setHistoryPanelOpen(false)
                            openChat(listing)
                          }}
                          className="flex items-center gap-1.5 text-xs bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 px-3 py-1.5 rounded-lg transition-colors shrink-0 font-medium"
                        >
                          <MessageCircle size={12} /> Resume
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Ads & Promos */}
      <section className="max-w-5xl mx-auto px-4 mb-6">
        <IkehAdBanner variant="card" target="accommodation" adIndex={0} dismissKey="accom-card-ad" />
      </section>

      {/* Listing Cards Grid */}
      <section className="max-w-5xl mx-auto px-4 pb-24">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/50 px-5 py-16 text-center text-slate-400">
            <Home size={40} className="mx-auto mb-3 text-slate-600" />
            <p className="mb-1 text-sm font-medium text-slate-200">No places match those filters.</p>
            <p className="mx-auto mb-6 max-w-sm text-xs leading-5 text-slate-500">Try widening the budget, switching campus, or send a request and we’ll help find a fit.</p>
            <Link
              href="/accommodation/request"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-400 px-4 text-xs font-bold text-slate-950 transition hover:bg-cyan-300"
            >
              <Megaphone size={14} /> Send a room request
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filtered.map((listing) => (
              <article key={listing.id} className="group overflow-hidden rounded-3xl border border-slate-800 bg-[#0b1421] shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-0.5 hover:border-cyan-400/30 hover:shadow-cyan-950/15 motion-reduce:transform-none motion-reduce:transition-none">
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-900">
                  {listing.video_url ? (
                    getVideoEmbedUrl(listing.video_url) ? (
                      <iframe src={getVideoEmbedUrl(listing.video_url) ?? undefined} title={`${listing.name} video tour`} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                    ) : (
                      <video src={listing.video_url} controls playsInline preload="metadata" poster={listingCover(listing) || undefined} className="h-full w-full object-cover" aria-label={`${listing.name} video tour`} />
                    )
                  ) : listingCover(listing) ? (
                    <img src={listingCover(listing)} alt={`${listing.name} accommodation`} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.025] motion-reduce:transform-none motion-reduce:transition-none" />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-slate-600"><Home size={42} /></div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/70 to-transparent" />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                    <span className="rounded-full border border-white/10 bg-slate-950/80 px-3 py-1.5 text-[11px] font-semibold text-white">{listing.type}</span>
                    {listing.is_verified && <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/25 bg-emerald-950/80 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-200"><ShieldCheck size={12} /> Verified</span>}
                  </div>
                  <div className="absolute bottom-3 right-3">
                    {listing.rooms_available === 0 ? (
                      <span className="rounded-full bg-rose-500 px-3 py-1.5 text-[10px] font-bold text-white">Currently full</span>
                    ) : (
                      <span className="rounded-full border border-white/10 bg-slate-950/80 px-3 py-1.5 text-[10px] font-semibold text-cyan-100">{listing.rooms_available} available</span>
                    )}
                  </div>
                  {listing.video_url && <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-1.5 text-[10px] font-semibold text-white"><Play size={12} /> Video tour</span>}
                </div>
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold tracking-tight text-white">{listing.name}</h2>
                      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                        <MapPin size={13} className="shrink-0 text-cyan-300" /> {listing.location}
                        {listing.area && <span className="rounded-full bg-cyan-400/[0.08] px-2 py-0.5 text-[10px] font-medium text-cyan-200">{listing.area}</span>}
                      </p>
                    </div>
                    <p className="shrink-0 text-right">
                      <span className="block text-lg font-bold tabular-nums text-cyan-200">₦{listing.min_price.toLocaleString()}</span>
                      <span className="text-[10px] text-slate-500">to ₦{listing.max_price.toLocaleString()} / year</span>
                    </p>
                  </div>
                  {listing.description && <p className="mt-4 line-clamp-2 text-xs leading-5 text-slate-400">{listing.description}</p>}
                  <div className="mt-4 flex min-h-7 flex-wrap gap-1.5">
                    {listing.amenities?.slice(0, 5).map(amenity => (
                      <span key={amenity} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/60 bg-slate-900 px-2.5 py-1.5 text-[10px] text-slate-300">{amenityIcons[amenity] ?? null}{amenity}</span>
                    ))}
                    {(listing.amenities?.length ?? 0) > 5 && <span className="rounded-lg border border-slate-700/60 px-2.5 py-1.5 text-[10px] text-slate-400">+{listing.amenities.length - 5} more</span>}
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-800 pt-4">
                    <button type="button" onClick={() => { setDetailsListing(listing); setDetailsMediaIndex(0) }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition hover:border-cyan-300/35 hover:text-cyan-100">
                      <Images size={15} /> View details
                    </button>
                    <button type="button" onClick={() => openChat(listing)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-3 text-xs font-bold text-slate-950 transition hover:bg-cyan-300">
                      <MessageCircle size={15} /> Negotiate with AI
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {detailsListing && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget) setDetailsListing(null) }}>
          <section role="dialog" aria-modal="true" aria-labelledby="accommodation-details-title" className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-slate-700 bg-[#0a1320] shadow-2xl sm:rounded-3xl">
            <header className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-300">Explore this place</p>
                <h2 id="accommodation-details-title" className="mt-1 truncate text-lg font-semibold text-white">{detailsListing.name}</h2>
              </div>
              <button type="button" aria-label="Close accommodation details" onClick={() => setDetailsListing(null)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700 text-slate-300 transition hover:border-slate-500 hover:text-white"><X size={17} /></button>
            </header>
            <div className="grid min-h-0 overflow-y-auto lg:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-3 p-4 sm:p-6">
                {listingMedia(detailsListing).length ? (
                  <>
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-900">
                      {(() => {
                        const media = listingMedia(detailsListing)
                        const activeMedia = media[Math.min(detailsMediaIndex, media.length - 1)]
                        const isVideo = activeMedia === detailsListing.video_url
                        const embedUrl = isVideo ? getVideoEmbedUrl(activeMedia) : null
                        if (isVideo && embedUrl) return <iframe src={embedUrl} title={`${detailsListing.name} video tour`} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                        if (isVideo) return <video key={activeMedia} src={activeMedia} controls playsInline preload="metadata" poster={listingCover(detailsListing) || undefined} className="h-full w-full object-contain" />
                        return <img src={activeMedia} alt={`${detailsListing.name} photo ${detailsMediaIndex + 1}`} className="h-full w-full object-contain" />
                      })()}
                    </div>
                    {listingMedia(detailsListing).length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {listingMedia(detailsListing).map((media, index) => {
                          const isVideo = media === detailsListing.video_url
                          return <button key={`${media}-${index}`} type="button" onClick={() => setDetailsMediaIndex(index)} aria-label={isVideo ? "Show video tour" : `Show photo ${index + 1}`} aria-pressed={detailsMediaIndex === index} className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${detailsMediaIndex === index ? "border-cyan-300" : "border-transparent opacity-70 hover:opacity-100"}`}>
                            {isVideo ? <span className="flex h-full items-center justify-center bg-slate-800 text-cyan-200"><Video size={20} /></span> : <img src={media} alt="" className="h-full w-full object-cover" />}
                          </button>
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 text-slate-600"><Home size={44} /></div>
                )}
              </div>
              <div className="flex flex-col p-4 pt-0 sm:p-6 sm:pt-0 lg:pt-6">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200">{detailsListing.type}</span>
                  {detailsListing.is_verified && <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-200"><ShieldCheck size={13} /> Verified listing</span>}
                  {!detailsListing.is_verified && <span className="rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-3 py-1.5 text-xs text-amber-100">Verification not confirmed</span>}
                </div>
                <p className="mt-4 flex items-center gap-2 text-sm text-slate-300"><MapPin size={16} className="text-cyan-300" />{detailsListing.location}{detailsListing.area ? ` · ${detailsListing.area}` : ""}</p>
                <p className="mt-4 text-2xl font-bold tabular-nums text-cyan-200">₦{detailsListing.min_price.toLocaleString()} – ₦{detailsListing.max_price.toLocaleString()}<span className="ml-1 text-xs font-medium text-slate-400">/ year</span></p>
                {detailsListing.distance_from_campus && <p className="mt-2 text-xs text-slate-400">Distance to campus: {detailsListing.distance_from_campus}</p>}
                <div className="mt-5 border-t border-slate-800 pt-4">
                  <h3 className="text-sm font-semibold text-white">About this place</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-400">{detailsListing.description || "No additional description has been provided for this listing."}</p>
                </div>
                <div className="mt-5 border-t border-slate-800 pt-4">
                  <h3 className="text-sm font-semibold text-white">Amenities</h3>
                  {detailsListing.amenities?.length ? <div className="mt-3 flex flex-wrap gap-2">{detailsListing.amenities.map(amenity => <span key={amenity} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-300">{amenityIcons[amenity] ?? null}{amenity}</span>)}</div> : <p className="mt-2 text-xs text-slate-500">No amenities listed yet.</p>}
                </div>
                <div className="mt-auto grid gap-2 pt-6 sm:grid-cols-2">
                  <button type="button" onClick={() => { const listing = detailsListing; setDetailsListing(null); openChat(listing) }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"><MessageCircle size={16} /> Ask TobixAI</button>
                  <Link href="/accommodation/request" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-sm font-semibold text-slate-200 transition hover:border-cyan-300/35 hover:text-cyan-100"><Megaphone size={16} /> Request a place</Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Chat Window */}
      {chatOpen && selectedListing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-2 backdrop-blur-md sm:items-center sm:p-6">
          <div className="flex h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-slate-700/80 bg-[#0b1220]/95 shadow-2xl">
            <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                  <Bot size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-white">TobixAI Negotiation Assistant</p>
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">Live</span>
                  </div>
                  <p className="truncate text-[11px] text-slate-400">{selectedListing.name}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeChat}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition"
              >
                <X size={16} />
              </button>
            </header>

            {!agentPhase && (
              <div className="border-b border-slate-800 bg-slate-950/60 px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleSend(item)}
                      className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200 transition"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={`flex-1 overflow-y-auto px-3 py-4 sm:px-4 ${agentPhase ? "hidden" : ""}`}>
              {historyLoading ? (
                <div className="flex h-full items-center justify-center">
                  <Loader2 size={24} className="animate-spin text-cyan-400" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                    <Bot size={28} />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Let&apos;s negotiate!</h3>
                  <p className="mt-2 max-w-sm text-sm text-slate-400">Ask about pricing, roommate matching, or request photos/videos for {selectedListing.name}.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((m) => {
                    const rawText = typeof m.content === "string" ? m.content : m.parts?.map((p: any) => p.text).join("") ?? ""
                    const text = m.role === "assistant" ? cleanAssistantText(rawText) : rawText

                    return (
                      <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[84%] rounded-[22px] px-4 py-3 text-sm leading-relaxed shadow-sm ${
                          m.role === "user" ? "rounded-br-md bg-cyan-400 text-slate-950 font-medium" : "rounded-bl-md border border-slate-700 bg-slate-800 text-slate-100"
                        }`}>
                          {m.role === "assistant"
                            ? renderMessageContent(text, sessionId, selectedListing.id, (url) => sendMessage({ text: `[VERIFICATION_IMAGE_RECEIVED: ${url}]` }))
                            : text}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSend(inputText)
              }}
              className="border-t border-slate-800 bg-slate-950 px-3 py-3 sm:px-4"
            >
              <div className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 p-2">
                <input
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type your message..."
                  disabled={isStreaming}
                  className="h-11 flex-1 border-0 bg-transparent px-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isStreaming || !inputText.trim()}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

interface Accommodation {
  id: string
  name: string
  location: string
  type: string
  min_price: number
  max_price: number
  rooms_available: number
  amenities: string[]
  description: string
  image_url: string
  image_urls: string[] | null
  video_url: string | null
  landlord_whatsapp: string
  is_available: boolean
  ai_rules: string | null
  campus: string | null
  area: string | null
  high_transport: boolean | null
  distance_from_campus?: string
  is_verified?: boolean
}

const amenityIcons: Record<string, React.ReactNode> = {
  Wifi: <Wifi size={13} />,
  Electricity: <Zap size={13} />,
  Water: <Droplets size={13} />,
  Security: <ShieldCheck size={13} />,
  Kitchen: <UtensilsCrossed size={13} />,
}

const SUGGESTIONS = [
  "What is the best price you can offer?",
  "Show me photos and videos of this place",
  "Tell me about this place",
]

function scoreAccommodation(listing: Accommodation, preferences: AccommodationPreferences) {
  let score = 0
  const reasons: string[] = []
  const budgetMin = preferences.budgetMin ?? 0
  const budgetMax = preferences.budgetMax
  if (typeof budgetMax === "number" && budgetMax > 0) {
    if (listing.min_price <= budgetMax && listing.max_price >= budgetMin) {
      score += 30
      reasons.push("within your budget")
    }
  } else {
    score += 20
  }
  if (preferences.roomType && preferences.roomType !== "any") {
    const requestedType = preferences.roomType.toLocaleLowerCase().replace(/[_-]/g, " ")
    const listingType = listing.type.toLocaleLowerCase().replace(/[_-]/g, " ")
    if (listingType.includes(requestedType) || requestedType.includes(listingType)) {
      score += 20
      reasons.push("matches your room type")
    }
  } else {
    score += 10
  }
  if (preferences.area?.trim()) {
    const preferredArea = preferences.area.trim().toLocaleLowerCase()
    const listingArea = `${listing.area ?? ""} ${listing.location}`.toLocaleLowerCase()
    if (listingArea.includes(preferredArea) || Boolean(listing.area && preferredArea.includes(listing.area.toLocaleLowerCase()))) {
      score += 20
      reasons.push("near your preferred area")
    }
  } else {
    score += 10
  }
  const requiredAmenities = preferences.amenities ?? []
  if (requiredAmenities.length) {
    const matchedAmenities = requiredAmenities.filter(amenity =>
      listing.amenities?.some(item => item.toLocaleLowerCase() === amenity.toLocaleLowerCase()),
    )
    score += Math.round((matchedAmenities.length / requiredAmenities.length) * 20)
    if (matchedAmenities.length) reasons.push(`${matchedAmenities.length} preferred feature${matchedAmenities.length === 1 ? "" : "s"}`)
  } else {
    score += 10
  }
  if (preferences.campus && (listing.campus ?? "oye") === preferences.campus) {
    score += 10
    reasons.push("at your preferred campus")
  }
  return { score, reasons }
}

function getVideoEmbedUrl(url: string) {
  try {
    const parsed = new URL(url)
    if (parsed.hostname === "youtu.be") {
      const id = parsed.pathname.slice(1)
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null
    }
    if (parsed.hostname.endsWith("youtube.com") || parsed.hostname.endsWith("youtube-nocookie.com")) {
      const id = parsed.searchParams.get("v") || parsed.pathname.match(/\/embed\/([^/?]+)/)?.[1]
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null
    }
    if (parsed.hostname === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean).pop()
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null
    }
    if (parsed.hostname === "player.vimeo.com") return url
  } catch {
    return null
  }
  return null
}

/**
 * Robust stream sanitizer: filters out any internal reasoning, chain-of-thought, 
 * or planning text lines (e.g. "We need to...", "Let's craft...", "The listing price...") 
 * while letting the actual user-facing response stream through smoothly.
 */
function cleanAssistantText(rawText: string): string {
  if (!rawText) return ""

  const lines = rawText.split("\n")
  const filteredLines: string[] = []
  let isThinkingBlock = false

  for (const line of lines) {
    const trimmed = line.trim()

    // Detect indicators of internal AI planning/monologue lines
    if (
      trimmed.startsWith("We need to") ||
      trimmed.startsWith("The user") ||
      trimmed.startsWith("This listing") ||
      trimmed.startsWith("The listing") ||
      trimmed.startsWith("We must") ||
      trimmed.startsWith("So best price") ||
      trimmed.startsWith("Need to") ||
      trimmed.startsWith("Also need") ||
      trimmed.startsWith("The name") ||
      trimmed.startsWith("Let's craft") ||
      trimmed.startsWith("Let's do") ||
      trimmed.startsWith("Probably ask") ||
      trimmed.startsWith("However we") ||
      trimmed.startsWith("Provide breakdown") ||
      trimmed.startsWith("Include tag") ||
      trimmed.startsWith("Ensure 2-4") ||
      trimmed.startsWith("We have maybe") ||
      trimmed.startsWith("According to") ||
      trimmed.startsWith("Phase")
    ) {
      isThinkingBlock = true
      continue
    }

    // If inside a thinking block, check if we've reached the start of the real user-facing response
    if (isThinkingBlock) {
      if (
        trimmed.startsWith("The best") ||
        trimmed.startsWith("Hey") ||
        trimmed.startsWith("Hello") ||
        trimmed.startsWith("Hi") ||
        trimmed.startsWith("₦") ||
        trimmed.startsWith("NGN") ||
        trimmed.startsWith("Deal confirmed")
      ) {
        isThinkingBlock = false
      } else {
        continue
      }
    }

    if (!isThinkingBlock) {
      filteredLines.push(line)
    }
  }

  const result = filteredLines.join("\n").trim()
  // If the model output was entirely a thinking block, return empty string until it starts streaming real text
  return result.includes("We need to") ? "" : result
}

function MatchNotificationCard({
  type,
  data,
  sessionId,
  accommodationId,
}: {
  type: "match_found" | "match_proposal" | "match_confirmed" | "match_split"
  data: Record<string, string>
  sessionId: string
  accommodationId: string
}) {
  const [loading, setLoading] = useState(false)
  const [outcome, setOutcome] = useState<string | null>(null)

  async function handleConsent(decision: "agreed" | "disagreed") {
    if (!data.seeker_id || !data.partner_id) return
    setLoading(true)
    try {
      const res = await fetch("/api/accommodation/roommate-consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seekerId: data.seeker_id,
          partnerId: data.partner_id,
          accommodationId,
          sessionId,
          decision,
        }),
      })
      const json = await res.json()
      setOutcome(json.outcome ?? decision)
    } catch {
      setOutcome("error")
    } finally {
      setLoading(false)
    }
  }

  if (type === "match_confirmed") {
    return (
      <div className="mt-3 mb-1 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 max-w-[300px]">
        <div className="flex items-center gap-2 mb-1">
          <Users size={14} className="text-emerald-400" />
          <span className="text-emerald-400 font-semibold text-xs uppercase tracking-wide">Match Confirmed</span>
        </div>
        <p className="text-slate-300 text-xs leading-relaxed mt-1">
          {data.message ?? "Both of you agreed! Our team will reach out with contact details shortly."}
        </p>
      </div>
    )
  }

  if (type === "match_split") {
    return (
      <div className="mt-3 mb-1 rounded-xl border border-slate-600/30 bg-slate-800/40 px-4 py-3 max-w-[300px]">
        <div className="flex items-center gap-2 mb-1">
          <Users size={14} className="text-slate-400" />
          <span className="text-slate-400 font-semibold text-xs uppercase tracking-wide">Match Declined</span>
        </div>
        <p className="text-slate-400 text-xs leading-relaxed mt-1">
          {data.reason ?? "The match was declined. You are back in the pool and may be matched with someone else."}
        </p>
      </div>
    )
  }

  const isProposal = type === "match_proposal"
  const title = isProposal ? "Roommate Interested in You" : "Roommate Match Found"
  const borderColor = isProposal ? "border-amber-500/30" : "border-cyan-500/30"
  const bgColor = isProposal ? "bg-amber-500/5" : "bg-cyan-500/5"
  const iconColor = isProposal ? "text-amber-400" : "text-cyan-400"
  const labelColor = isProposal ? "text-amber-400" : "text-cyan-400"

  return (
    <div className={`mt-3 mb-1 rounded-xl border ${borderColor} ${bgColor} px-4 py-3 max-w-[300px]`}>
      <div className="flex items-center gap-2 mb-2">
        <Users size={14} className={iconColor} />
        <span className={`${labelColor} font-semibold text-xs uppercase tracking-wide`}>{title}</span>
      </div>
      <div className="space-y-1 mb-3">
        {data.partner_gender && <p className="text-slate-300 text-xs">Gender: <span className="text-slate-200 font-medium">{data.partner_gender}</span></p>}
        {data.partner_level && <p className="text-slate-300 text-xs">Level: <span className="text-slate-200 font-medium">{data.partner_level}</span></p>}
        {data.partner_faculty && <p className="text-slate-300 text-xs">Faculty: <span className="text-slate-200 font-medium">{data.partner_faculty}</span></p>}
        {data.partner_tribe && <p className="text-slate-300 text-xs">Tribe: <span className="text-slate-200 font-medium">{data.partner_tribe}</span></p>}
        {data.partner_religion && <p className="text-slate-300 text-xs">Religion: <span className="text-slate-200 font-medium">{data.partner_religion}</span></p>}
      </div>
      {outcome ? (
        <p className={`text-xs font-medium ${outcome === "agreed" || outcome === "both_agreed" || outcome === "waiting" ? "text-emerald-400" : "text-slate-400"}`}>
          {outcome === "both_agreed" ? "Both agreed! Team will contact you soon." :
           outcome === "waiting" ? "Your agreement was sent. Waiting for their response." :
           outcome === "split" ? "Match declined. You are back in the pool." :
           outcome === "error" ? "Something went wrong. Please try again." :
           `Response: ${outcome}`}
        </p>
      ) : (
        <div className="flex gap-2">
          <button
            onClick={() => handleConsent("agreed")}
            disabled={loading}
            className="flex-1 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-medium py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? "..." : "Agree"}
          </button>
          <button
            onClick={() => handleConsent("disagreed")}
            disabled={loading}
            className="flex-1 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-medium py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? "..." : "Disagree"}
          </button>
        </div>
      )}
    </div>
  )
}

function VerificationUploadCard({
  sessionId,
  accommodationId,
  onUploaded,
}: {
  sessionId: string
  accommodationId: string
  onUploaded: (url: string) => void
}) {
  const [uploading, setUploading] = useState(false)
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image.")
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Image must be under 8MB.")
      return
    }
    setError(null)
    setUploading(true)
    try {
      const form = new FormData()
      form.append("file", file)
      form.append("sessionId", sessionId)
      form.append("accommodationId", accommodationId)
      const res = await fetch("/api/accommodation/upload-verification", {
        method: "POST",
        body: form,
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.url) {
        setError(json.error ?? `Upload failed (${res.status || "network"}). Please try again.`)
        return
      }
      setUploadedUrl(json.url)
      onUploaded(json.url)
    } catch {
      setError("Could not reach the upload service. Check your connection and try again.")
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  if (uploadedUrl) {
    return (
      <div className="mt-3 mb-1 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 max-w-[280px]">
        <div className="flex items-center gap-2 mb-2">
          <CheckCircle2 size={14} className="text-emerald-400" />
          <span className="text-emerald-400 font-semibold text-xs uppercase tracking-wide">
            Photo received
          </span>
        </div>
        <img
          src={uploadedUrl || "/placeholder.svg"}
          alt="Your verification selfie"
          className="rounded-lg w-full h-32 object-cover border border-emerald-500/20"
        />
        <p className="text-slate-400 text-[11px] mt-2 leading-relaxed">
          Saved. TobixAI will use this to confirm your booking is really yours.
        </p>
      </div>
    )
  }

  return (
    <div className="mt-3 mb-1 rounded-xl border border-cyan-500/30 bg-cyan-500/5 px-4 py-3 max-w-[300px]">
      <div className="flex items-center gap-2 mb-1.5">
        <Camera size={14} className="text-cyan-400" />
        <span className="text-cyan-400 font-semibold text-xs uppercase tracking-wide">
          Upload your selfie
        </span>
      </div>
      <p className="text-slate-300 text-xs leading-relaxed mb-2">
        Attach a clear, recent photo of yourself. This locks the booking to
        you so no one else can claim your code.
      </p>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
        }}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="w-full bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-medium py-2 rounded-lg transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {uploading ? (
          <>
            <Loader2 size={12} className="animate-spin" />
            Uploading…
          </>
        ) : (
          <>
            <Camera size={12} />
            Choose photo
          </>
        )}
      </button>
      {error && <p className="text-rose-400 text-[11px] mt-2">{error}</p>}
    </div>
  )
}

function VerificationReceivedChip({ url }: { url: string }) {
  return (
    <span className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium px-2 py-1 rounded-lg">
      <img
        src={url || "/placeholder.svg"}
        alt="Verification photo"
        className="w-6 h-6 rounded-full object-cover border border-emerald-500/30"
      />
      Photo uploaded for verification
    </span>
  )
}

function renderInlineWithLinks(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = linkRe.exec(text)) !== null) {
    if (m.index > last) out.push(<span key={`${keyPrefix}-t-${i}`}>{text.slice(last, m.index)}</span>)
    out.push(
      <a
        key={`${keyPrefix}-a-${i}`}
        href={m[2]}
        target="_blank"
        rel="noopener noreferrer"
        className="text-cyan-400 underline decoration-cyan-400/40 hover:decoration-cyan-400 font-medium"
      >
        {m[1]}
      </a>,
    )
    last = m.index + m[0].length
    i++
  }
  if (last < text.length) out.push(<span key={`${keyPrefix}-t-end`}>{text.slice(last)}</span>)
  return out
}

type CodeStatus =
  | { status: "pending"; missing: string[] }
  | {
      status: "ready"
      code: string
      groupCode: string
      url: string
      sharePrice: number
      totalPrice: number
      maxOccupants: number
  verifiedByName: string
  payerEmail: string
  paymentStatus: "unpaid" | "paid" | "expired"
    }
  | { status: "expired"; code: string }
  | { status: "error"; error: string }

const codeStatusCache = new Map<string, { ts: number; data: CodeStatus }>()

function fetchCodeStatus(sessionId: string, accommodationId: string): Promise<CodeStatus> {
  const key = `${sessionId}:${accommodationId}`
  return fetch("/api/accommodation/code-status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, accommodationId }),
  })
    .then(async (res) => {
      const json = (await res.json().catch(() => ({}))) as Partial<CodeStatus> & { error?: string }
      if (!res.ok || json.status === undefined) {
        return { status: "error", error: json.error || "Could not load code" } as CodeStatus
      }
      const data = json as CodeStatus
      codeStatusCache.set(key, { ts: Date.now(), data })
      return data
    })
    .catch(() => ({ status: "error", error: "Network error" }) as CodeStatus)
}

function AgreementCodeSticker({
  sessionId,
  accommodationId,
}: {
  sessionId: string
  accommodationId: string
}) {
  const [data, setData] = useState<CodeStatus | null>(() => {
    const cached = codeStatusCache.get(`${sessionId}:${accommodationId}`)
    return cached && Date.now() - cached.ts < 4000 ? cached.data : null
  })
  const [copied, setCopied] = useState(false)
  const errorRetries = useRef(0)

  const refresh = useCallback(() => {
    fetchCodeStatus(sessionId, accommodationId).then(setData)
  }, [sessionId, accommodationId])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    if (data?.status !== "pending") return
    const id = setInterval(refresh, 6000)
    return () => clearInterval(id)
  }, [data?.status, refresh])

  if (!data) {
    return (
      <span className="my-2 inline-flex items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-800/60 px-3 py-2 text-xs text-slate-400">
        <Loader2 size={14} className="animate-spin text-cyan-400" />
        Resolving your agreement code…
      </span>
    )
  }

  if (data.status === "error") {
    return (
      <span className="my-2 inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
        <AlertTriangle size={14} />
        {data.error}
        <button type="button" onClick={refresh} className="ml-1 underline">Retry</button>
      </span>
    )
  }

  if (data.status === "pending") {
    return (
      <div className="my-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 max-w-[320px]">
        <div className="flex items-center gap-2 mb-1">
          <Ticket size={14} className="text-amber-300" />
          <span className="text-amber-300 text-[11px] font-semibold uppercase tracking-wide">Code pending</span>
        </div>
        <p className="text-amber-100/90 text-xs leading-relaxed">I&apos;ll lock in your code once I have:</p>
        <ul className="mt-1.5 space-y-1">
          {data.missing.map((m) => (
            <li key={m} className="flex items-start gap-1.5 text-[11px] text-amber-100/80">
              <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              <span>{m}</span>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  if (data.status === "expired") {
    return (
      <div className="my-2 rounded-xl border border-slate-600/60 bg-slate-800/60 px-3 py-2.5 max-w-[320px]">
        <div className="flex items-center gap-2 mb-1">
          <Ticket size={14} className="text-slate-400" />
          <span className="text-slate-400 text-[11px] font-semibold uppercase tracking-wide">Code expired</span>
        </div>
        <p className="text-slate-300 text-xs">Your previous code <span className="font-mono text-slate-200">{data.code}</span> has expired.</p>
      </div>
    )
  }

  return (
    <div className="my-2 rounded-xl border border-cyan-500/40 bg-gradient-to-br from-cyan-500/10 to-cyan-500/5 px-3 py-2.5 max-w-[320px]">
      <div className="flex items-center gap-2 mb-1.5">
        <Ticket size={14} className="text-cyan-400" />
        <span className="text-cyan-400 text-[11px] font-semibold uppercase tracking-wide">Agreement code</span>
        {data.paymentStatus === "paid" && (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            <CheckCircle2 size={10} /> Paid
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-base font-bold text-slate-100 tracking-wider">{data.code}</span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(data.code)
            setCopied(true)
            setTimeout(() => setCopied(false), 1600)
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-600/60 bg-slate-800/60 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
        >
          {copied ? <CheckCircle2 size={11} className="text-emerald-400" /> : <Copy size={11} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {data.sharePrice > 0 && (
        <p className="mt-1 text-[11px] text-slate-400">
          Share: <span className="text-slate-200 font-semibold">₦{data.sharePrice.toLocaleString()}</span>
        </p>
      )}
      <a
        href={data.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 transition-colors"
      >
        Open booking page <ExternalLink size={11} />
      </a>
      <div className="mt-3 border-t border-cyan-500/20 pt-3">
        <KorapayAccommodationPayment personCode={data.code} payerEmail={data.payerEmail} payerName={data.verifiedByName} source="web_chat" />
      </div>
    </div>
  )
}

function renderMessageContent(
  text: string,
  sessionId: string,
  accommodationId: string,
  onVerificationUploaded?: (url: string) => void,
) {
  const specialTagPatterns = [
    { regex: /\[MATCH_FOUND:\s*(\{[\s\S]*?\})\]/, type: "match_found" as const },
    { regex: /\[MATCH_PROPOSAL:\s*(\{[\s\S]*?\})\]/, type: "match_proposal" as const },
    { regex: /\[MATCH_CONFIRMED:\s*(\{[\s\S]*?\})\]/, type: "match_confirmed" as const },
    { regex: /\[MATCH_SPLIT:\s*(\{[\s\S]*?\})\]/, type: "match_split" as const },
  ]

  for (const { regex, type } of specialTagPatterns) {
    const match = text.match(regex)
    if (match) {
      let data: Record<string, string> = {}
      try { data = JSON.parse(match[1]) } catch {}
      const beforeText = text.slice(0, match.index ?? 0).trim()
      const afterText = text.slice((match.index ?? 0) + match[0].length).trim()
      return [
        beforeText && <span key="before">{beforeText}</span>,
        <MatchNotificationCard key="card" type={type} data={data} sessionId={sessionId} accommodationId={accommodationId} />,
        afterText && <span key="after">{afterText}</span>,
      ].filter(Boolean)
    }
  }

  const roommateProfileRegex = /\[ROOMMATE_PROFILE:\s*(\{[^\]]*\})\]/
  const parts = text.split(roommateProfileRegex)
  const elements: React.ReactNode[] = []
  let codeStickersRendered = 0

  parts.forEach((part, partIdx) => {
    if (partIdx % 2 === 1) {
      let name = "You"
      try {
        const p = JSON.parse(part)
        name = p.full_name || "You"
      } catch {}
      elements.push(
        <div key={`rmcard-${partIdx}`} className="mt-3 mb-1 rounded-xl border border-cyan-500/30 bg-cyan-500/5 px-4 py-3 max-w-[260px]">
          <div className="flex items-center gap-2 mb-1">
            <Users size={14} className="text-cyan-400" />
            <span className="text-cyan-400 font-semibold text-xs uppercase tracking-wide">Roommate Registered</span>
          </div>
          <p className="text-slate-300 text-sm font-medium">{name}</p>
        </div>
      )
      return
    }

    const lines = part.split("\n")
    lines.forEach((line, i) => {
      const mediaMatch = line.match(/\[(IMAGE|VIDEO):\s*(https?:\/\/[^\]]+)\]/i)
      const verifyRequest = line.trim() === "[REQUEST_VERIFICATION_IMAGE]"
      if (mediaMatch) {
        const before = line.slice(0, mediaMatch.index).trim()
        const after = line.slice((mediaMatch.index ?? 0) + mediaMatch[0].length).trim()
        if (before) elements.push(<span key={`media-before-${partIdx}-${i}`}>{renderInlineWithLinks(before, `media-before-${partIdx}-${i}`)} </span>)
        if (mediaMatch[1].toUpperCase() === "IMAGE") {
          elements.push(<img key={`img-${partIdx}-${i}`} src={mediaMatch[2]} alt="Property" className="mt-2 mb-1 w-full max-w-[260px] rounded-xl border border-slate-700/50 object-cover" />)
        } else {
          elements.push(<video key={`vid-${partIdx}-${i}`} src={mediaMatch[2]} controls playsInline preload="metadata" className="mt-2 mb-1 w-full max-w-[260px] rounded-xl border border-slate-700/50" />)
        }
        if (after) elements.push(<span key={`media-after-${partIdx}-${i}`}> {renderInlineWithLinks(after, `media-after-${partIdx}-${i}`)}</span>)
      } else if (verifyRequest) {
        elements.push(
          <VerificationUploadCard
            key={`vcard-${partIdx}-${i}`}
            sessionId={sessionId}
            accommodationId={accommodationId}
            onUploaded={(url) => onVerificationUploaded?.(url)}
          />,
        )
      } else if (/\[GENERATE_CODE(?:_URL)?\]/.test(line)) {
        const stripped = line
          .replace(/\[([^\]]+)\]\(\[GENERATE_CODE_URL\]\)/g, "")
          .replace(/\s*[—-]\s*\[GENERATE_CODE_URL\]/g, "")
          .replace(/\[GENERATE_CODE_URL\]/g, "")
          .replace(/\[GENERATE_CODE\]/g, "")
          .trim()
        if (stripped) {
          elements.push(<span key={`ln-${partIdx}-${i}-text`}>{renderInlineWithLinks(stripped, `ln-${partIdx}-${i}`)}{"\n"}</span>)
        }
        if (codeStickersRendered === 0) {
          elements.push(
            <AgreementCodeSticker
              key={`code-${partIdx}-${i}`}
              sessionId={sessionId}
              accommodationId={accommodationId}
            />,
          )
          codeStickersRendered++
        }
      } else {
        const inline = renderInlineWithLinks(line, `ln-${partIdx}-${i}`)
        elements.push(
          <span key={`ln-${partIdx}-${i}`}>
            {inline}
            {i < lines.length - 1 ? "\n" : ""}
          </span>,
        )
      }
    })
  })

  return elements
}

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return crypto.randomUUID()
  try {
    const storage = window.localStorage
    let id = storage.getItem("tobixai_session")
    if (!id) {
      id = crypto.randomUUID()
      storage.setItem("tobixai_session", id)
    }
    return id
  } catch {
    return crypto.randomUUID()
  }
}

interface PendingMatch {
  seeker_id: string
  partner_id: string
  accommodation_id: string
  type: "match_found" | "match_proposal"
  partner_faculty: string
  partner_level: string
  partner_gender: string
  partner_tribe: string
  partner_religion: string
  user_consent: string
  partner_consent: string
  has_chat_message: boolean
  chat_id: string | null
}

interface UnmatchNotice {
  seeker_id: string
  accommodation_id: string | null
  accommodation_name: string | null
  reason: string
  unmatched_at: string
}

export default function AccommodationClient({
  accommodations,
}: {
  accommodations: Accommodation[]
}) {
  const [liveListings, setLiveListings] = useState<Accommodation[]>(accommodations)
  const [selectedListing, setSelectedListing] = useState<Accommodation | null>(null)
  const [detailsListing, setDetailsListing] = useState<Accommodation | null>(null)
  const [detailsMediaIndex, setDetailsMediaIndex] = useState(0)
  const [recommendationPreferences, setRecommendationPreferences] = useState<AccommodationPreferences | null>(null)
  const [showSmartPicks, setShowSmartPicks] = useState(false)
  const [surprisePickId, setSurprisePickId] = useState<string | null>(null)
  const [aiRecommendations, setAiRecommendations] = useState<Array<{ listing: Accommodation; reason: string }> | null>(null)
  const [aiRecommendationsLoading, setAiRecommendationsLoading] = useState(false)
  const [aiRecommendationsError, setAiRecommendationsError] = useState<string | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("All")
  const [campusFilter, setCampusFilter] = useState<CampusId>("oye")
  const [areaFilter, setAreaFilter] = useState("All")
  const [priceRange, setPriceRange] = useState<[number, number]>([
    0,
    Math.max(500000, ...accommodations.map(listing => listing.max_price)),
  ])
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([])
  const [distanceFilter, setDistanceFilter] = useState("All")
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [inputText, setInputText] = useState("")
  const [sessionId] = useState<string>(() => getOrCreateSessionId())
  const [profileName, setProfileName] = useState(() => getLocalUserInfo()?.name?.trim() ?? "")
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => {
    const name = getLocalUserInfo()?.name?.trim() ?? ""
    if (name) setProfileName(name)
    setRecommendationPreferences(getAccommodationPreferences())
    void ensureProfile()
  }, [])

  const [historyPanelOpen, setHistoryPanelOpen] = useState(false)
  const [pastSessions, setPastSessions] = useState<{ id: string; accommodation_id: string; accommodation_name: string; messages: unknown[]; updated_at: string }[]>([])
  const [pastSessionsLoading, setPastSessionsLoading] = useState(false)
  const [pendingMatch, setPendingMatch] = useState<PendingMatch | null>(null)
  const [hasAiNotification, setHasAiNotification] = useState(false)
  const [unmatchNotice, setUnmatchNotice] = useState<UnmatchNotice | null>(null)
  const [rateLimitError, setRateLimitError] = useState<string | null>(null)
  const [showEmailGate, setShowEmailGate] = useState(false)
  const [pendingChatListing, setPendingChatListing] = useState<Accommodation | null>(null)
  const [agentPhase, setAgentPhase] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const selectedListingRef = useRef<Accommodation | null>(null)
  selectedListingRef.current = selectedListing

  const { messages, sendMessage, setMessages, status, error: chatError } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/accommodation/negotiate",
      prepareSendMessagesRequest: ({ messages }) => ({
        body: {
          messages,
          accommodationId: selectedListingRef.current?.id,
          sessionId,
          profileName,
        },
      }),
    }),
  })

  const isStreaming = status === "streaming" || status === "submitted"
  const availableListings = useMemo(
    () => liveListings.filter(listing => listing.is_available && listing.rooms_available > 0),
    [liveListings],
  )

  const types = useMemo(
    () => ["All", ...Array.from(new Set(availableListings.map((a) => a.type)))],
    [availableListings],
  )

  const allAmenities = useMemo(
    () => Array.from(new Set(availableListings.flatMap((a) => a.amenities ?? []))),
    [availableListings],
  )

  const campusCounts = useMemo(
    () =>
      CAMPUSES.reduce<Record<CampusId, number>>(
        (acc, c) => {
          acc[c.id] = availableListings.filter((a) => (a.campus ?? "oye") === c.id).length
          return acc
        },
        { oye: 0, ikole: 0 },
      ),
    [availableListings],
  )

  const areaOptions = useMemo(
    () => ["All", ...(getCampus(campusFilter)?.areas ?? [])],
    [campusFilter],
  )

  const allPrices = useMemo(
    () => availableListings.flatMap((a) => [a.min_price, a.max_price]).filter(Boolean),
    [availableListings],
  )

  const minAvailablePrice = Math.min(...allPrices, 0)
  const maxAvailablePrice = Math.max(...allPrices, 500000)

  const filtered = useMemo(() => {
    return availableListings.filter((a) => {
      const matchSearch =
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.location.toLowerCase().includes(search.toLowerCase()) ||
        (a.area ?? "").toLowerCase().includes(search.toLowerCase())
      const matchCampus = (a.campus ?? "oye") === campusFilter
      const matchArea = areaFilter === "All" || a.area === areaFilter
      const matchType = typeFilter === "All" || a.type === typeFilter

      const matchPrice =
        (a.min_price >= priceRange[0] && a.min_price <= priceRange[1]) ||
        (a.max_price >= priceRange[0] && a.max_price <= priceRange[1]) ||
        (a.min_price <= priceRange[0] && a.max_price >= priceRange[1])

      const matchAmenities =
        selectedAmenities.length === 0 ||
        selectedAmenities.every((amenity) => a.amenities?.includes(amenity))

      const matchDistance =
        distanceFilter === "All" ||
        (a.distance_from_campus ?? "") === distanceFilter

      return matchSearch && matchCampus && matchArea && matchType && matchPrice && matchAmenities && matchDistance
    })
  }, [areaFilter, availableListings, campusFilter, distanceFilter, priceRange, search, selectedAmenities, typeFilter])

  const smartRecommendations = useMemo(() => {
    const preferences = recommendationPreferences ?? {
      campus: campusFilter,
      budgetMin: priceRange[0],
      budgetMax: priceRange[1],
      roomType: typeFilter === "All" ? undefined : typeFilter,
      area: areaFilter === "All" ? undefined : areaFilter,
      amenities: selectedAmenities,
    }
    return availableListings
      .map(listing => ({ listing, ...scoreAccommodation(listing, preferences) }))
      .sort((a, b) => b.score - a.score || a.listing.name.localeCompare(b.listing.name))
      .slice(0, 3)
  }, [areaFilter, availableListings, campusFilter, priceRange, recommendationPreferences, selectedAmenities, typeFilter])

  const surprisePick = useMemo(
    () => availableListings.find(listing => listing.id === surprisePickId) ?? null,
    [availableListings, surprisePickId],
  )

  const listingMedia = (listing: Accommodation) => [
    ...(listing.image_urls ?? []).filter(Boolean),
    ...(listing.image_url && !(listing.image_urls ?? []).includes(listing.image_url) ? [listing.image_url] : []),
    ...(listing.video_url ? [listing.video_url] : []),
  ]
  const listingCover = (listing: Accommodation) => listing.image_url || listing.image_urls?.find(Boolean) || ""

  function surpriseMe() {
    const candidates = filtered
    if (!candidates.length) return
    const differentCandidates = candidates.filter(listing => listing.id !== surprisePickId)
    const pool = differentCandidates.length ? differentCandidates : candidates
    setSurprisePickId(pool[Math.floor(Math.random() * pool.length)].id)
    setShowSmartPicks(true)
  }

  function useSavedPreferences() {
    const preferences = getAccommodationPreferences()
    if (!preferences) return
    setRecommendationPreferences(preferences)
    if (preferences.campus) setCampusFilter(preferences.campus)
    if (typeof preferences.budgetMax === "number") {
      setPriceRange([preferences.budgetMin ?? 0, Math.max(preferences.budgetMin ?? 0, preferences.budgetMax)])
    }
    if (preferences.roomType && preferences.roomType !== "any") {
      const matchingType = types.find(type => type.toLocaleLowerCase().includes(preferences.roomType!.replace(/[_-]/g, " ").toLocaleLowerCase()))
      if (matchingType) setTypeFilter(matchingType)
    }
    if (preferences.area) {
      const matchingArea = getCampus(preferences.campus ?? campusFilter)?.areas.find(area =>
        area.toLocaleLowerCase() === preferences.area?.toLocaleLowerCase(),
      )
      if (matchingArea) setAreaFilter(matchingArea)
    }
    if (preferences.amenities?.length) setSelectedAmenities(preferences.amenities)
    setShowSmartPicks(true)
    document.getElementById("listings")?.scrollIntoView({ behavior: "smooth" })
  }

  function saveCurrentPreferences() {
    const preferences: AccommodationPreferences = {
      campus: campusFilter,
      budgetMin: priceRange[0],
      budgetMax: priceRange[1],
      roomType: typeFilter === "All" ? undefined : typeFilter,
      area: areaFilter === "All" ? undefined : areaFilter,
      amenities: selectedAmenities,
    }
    saveAccommodationPreferences(preferences)
    setRecommendationPreferences(preferences)
  }

  async function requestAiRecommendations() {
    const preferences = recommendationPreferences ?? getAccommodationPreferences() ?? {
      campus: campusFilter,
      budgetMin: priceRange[0],
      budgetMax: priceRange[1],
      roomType: typeFilter === "All" ? undefined : typeFilter,
      area: areaFilter === "All" ? undefined : areaFilter,
      amenities: selectedAmenities,
    }
    const profile = getLocalUserInfo()
    setRecommendationPreferences(preferences)
    setAiRecommendations(null)
    setAiRecommendationsError(null)
    setAiRecommendationsLoading(true)

    try {
      const response = await fetch("/api/accommodation/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          preferences,
          profile: {
            faculty: profile?.faculty,
            level: profile?.level,
          },
        }),
      })
      const result: unknown = await response.json()
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && typeof result.error === "string"
          ? result.error
          : "TobixAI could not prepare suggestions. Please try again."
        throw new Error(message)
      }
      if (!result || typeof result !== "object" || !("recommendations" in result) || !Array.isArray(result.recommendations)) {
        throw new Error("TobixAI returned an invalid response. Please try again.")
      }
      const suggestions = result.recommendations.flatMap((item: unknown) => {
        if (!item || typeof item !== "object" || !("id" in item) || !("reason" in item)) return []
        if (typeof item.id !== "string" || typeof item.reason !== "string") return []
        const listing = availableListings.find(candidate => String(candidate.id) === item.id)
        return listing ? [{ listing, reason: item.reason }] : []
      })
      setAiRecommendations(suggestions)
    } catch (error) {
      setAiRecommendationsError(error instanceof Error ? error.message : "TobixAI could not prepare suggestions. Please try again.")
    } finally {
      setAiRecommendationsLoading(false)
    }
  }

  useEffect(() => {
    if (!detailsListing) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDetailsListing(null)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [detailsListing])

  useEffect(() => {
    if (!chatError) return
    const msg = String((chatError as { message?: string })?.message ?? chatError)
    if (msg.includes("429") || msg.toLowerCase().includes("limit")) {
      setRateLimitError("You have reached today's chat limit (30 messages). Come back tomorrow.")
    }
  }, [chatError])

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel("accommodations-realtime")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "accommodations" },
        (payload) => {
          const updated = payload.new as Accommodation
          setLiveListings((prev) =>
            prev.map((a) => (a.id === updated.id ? { ...a, rooms_available: updated.rooms_available, is_available: updated.is_available } : a)),
          )
          setSelectedListing((prev) => (prev && prev.id === updated.id ? { ...prev, rooms_available: updated.rooms_available, is_available: updated.is_available } : prev))
        },
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  const chatOpenRef = useRef(false)
  chatOpenRef.current = chatOpen
  const selectedListingIdRef = useRef<string | undefined>(undefined)
  selectedListingIdRef.current = selectedListing?.id

  useEffect(() => {
    if (!sessionId) return
    const supabase = createClient()
    const channel = supabase
      .channel(`chat-history-${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "chat_histories",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const row = payload.new as { accommodation_id: string; messages: unknown[] }
          if (Array.isArray(row.messages)) {
            if (chatOpenRef.current && selectedListingIdRef.current === row.accommodation_id) {
              setMessages(row.messages as Parameters<typeof setMessages>[0])
            }
          }
        },
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [sessionId, setMessages])

  useEffect(() => {
    if (!sessionId) return
    const poll = () => {
      fetch(`/api/accommodation/pending-match?sessionId=${sessionId}`)
        .then((r) => r.json())
        .then(({ match, notice }) => {
          setPendingMatch(match ?? null)
          setUnmatchNotice(notice ?? null)
        })
        .catch(() => {})
    }
    poll()
    const interval = setInterval(poll, 30_000)
    return () => clearInterval(interval)
  }, [sessionId])

  async function dismissUnmatchNotice() {
    if (!unmatchNotice) return
    const seekerId = unmatchNotice.seeker_id
    setUnmatchNotice(null)
    try {
      await fetch("/api/accommodation/ack-notice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seekerId, sessionId }),
      })
    } catch {}
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function loadPastSessions() {
    setPastSessionsLoading(true)
    try {
      const res = await fetch(`/api/accommodation/history?sessionId=${sessionId}&list=true`)
      if (res.ok) {
        const { sessions } = await res.json()
        setPastSessions(sessions ?? [])
      }
    } catch {} finally {
      setPastSessionsLoading(false)
    }
  }

  async function loadChatHistory(listing: Accommodation) {
    setHistoryLoading(true)
    try {
      const res = await fetch(`/api/accommodation/history?sessionId=${sessionId}&accommodationId=${listing.id}`)
      if (res.ok) {
        const { messages: stored } = await res.json()
        if (stored && stored.length > 0) {
          setMessages(stored)
          return
        }
      }
    } catch {} finally {
      setHistoryLoading(false)
    }
    setMessages([])
  }

  async function openChat(listing: Accommodation) {
    setHasAiNotification(false)
    await ensureProfile()
    if (!hasStoredEmail()) {
      setPendingChatListing(listing)
      setShowEmailGate(true)
      return
    }

    setSelectedListing(listing)
    setInputText("")
    setChatOpen(true)
    await loadChatHistory(listing)

    linkSessionToProfile(sessionId)
    trackAIConversation()
  }

  async function handleEmailGateComplete() {
    await ensureProfile()
    const savedName = getLocalUserInfo()?.name?.trim()
    if (savedName) setProfileName(savedName)
    setShowEmailGate(false)
    if (pendingChatListing) {
      setSelectedListing(pendingChatListing)
      setInputText("")
      setChatOpen(true)
      await loadChatHistory(pendingChatListing)
      linkSessionToProfile(sessionId)
      trackAIConversation()
      setPendingChatListing(null)
    }
  }

  function closeChat() {
    setChatOpen(false)
    setSelectedListing(null)
    setMessages([])
    setInputText("")
    setAgentPhase(false)
    setPendingChatListing(null)
  }

  function handleSend(text: string) {
    if (!text.trim() || isStreaming || !selectedListing) return
    setRateLimitError(null)
    sendMessage({ text })
    setInputText("")
  }

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      {showEmailGate && (
        <EmailGateModal
          context="ai_chat"
          accommodationName={pendingChatListing?.name}
          onComplete={handleEmailGateComplete}
        />
      )}

      {/* Hero with live listing count & quick actions */}
      <section className="relative pt-24 pb-10 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(8,145,178,0.16),transparent_62%)] pointer-events-none" />
        <div className="max-w-4xl mx-auto relative text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-3.5 py-2 text-xs font-medium text-cyan-200">
            <Home size={13} />
            {availableListings.length} places to explore near FUOYE
          </div>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground md:text-6xl text-balance">
            Find a place that feels <span className="text-primary">right.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
            Browse on your own, get picks based on what matters to you, or ask TobixAI to help compare and negotiate. Choose the path that works for you.
          </p>

          <div className="mx-auto mt-7 grid max-w-5xl gap-3 text-left sm:grid-cols-2 lg:grid-cols-5">
            <a href="#listings" className="group flex min-h-[118px] flex-col rounded-2xl border border-slate-700/70 bg-slate-900/65 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-400/40 hover:bg-slate-900 motion-reduce:transform-none motion-reduce:transition-none">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300"><Search size={17} /></span>
              <span className="mt-3 text-sm font-semibold text-white">Browse places</span>
              <span className="mt-1 text-xs leading-5 text-slate-400">Explore and compare yourself</span>
            </a>
            <button type="button" onClick={() => { setShowSmartPicks(value => !value); if (!recommendationPreferences) setRecommendationPreferences(getAccommodationPreferences()) }} className="group flex min-h-[118px] flex-col rounded-2xl border border-cyan-400/30 bg-cyan-400/[0.07] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/55 hover:bg-cyan-400/[0.11] motion-reduce:transform-none motion-reduce:transition-none">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-200"><Sparkles size={17} /></span>
              <span className="mt-3 text-sm font-semibold text-white">Smart picks</span>
              <span className="mt-1 text-xs leading-5 text-slate-300">Fast, explainable preference matching</span>
            </button>
            <button type="button" onClick={() => { setShowSmartPicks(true); void requestAiRecommendations() }} className="group flex min-h-[118px] flex-col rounded-2xl border border-fuchsia-400/20 bg-fuchsia-400/[0.04] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-fuchsia-300/45 hover:bg-fuchsia-400/[0.08] motion-reduce:transform-none motion-reduce:transition-none">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fuchsia-400/10 text-fuchsia-200"><Bot size={17} /></span>
              <span className="mt-3 text-sm font-semibold text-white">AI shortlist</span>
              <span className="mt-1 text-xs leading-5 text-slate-400">Ask TobixAI to compare available places</span>
            </button>
            <button type="button" onClick={surpriseMe} className="group flex min-h-[118px] flex-col rounded-2xl border border-violet-400/20 bg-violet-400/[0.04] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-violet-300/45 hover:bg-violet-400/[0.08] motion-reduce:transform-none motion-reduce:transition-none">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-400/10 text-violet-200"><Star size={17} /></span>
              <span className="mt-3 text-sm font-semibold text-white">Surprise me</span>
              <span className="mt-1 text-xs leading-5 text-slate-400">Get a random available place</span>
            </button>
            <Link href="/accommodation/request" className="group flex min-h-[118px] flex-col rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.04] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300/45 hover:bg-emerald-400/[0.08] motion-reduce:transform-none motion-reduce:transition-none">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-200"><Megaphone size={17} /></span>
              <span className="mt-3 text-sm font-semibold text-white">Request a place</span>
              <span className="mt-1 text-xs leading-5 text-slate-400">Tell us what you need</span>
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link
              href="/accommodation/roommate"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-2.5 text-xs font-semibold text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
            >
              <Users size={14} /> Find a roommate
            </Link>
            <button
              onClick={() => {
                setHistoryPanelOpen(true)
                loadPastSessions()
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-2.5 text-xs font-semibold text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
            >
              <History size={14} /> Recent AI chats
            </button>
          </div>
        </div>
      </section>

      {showSmartPicks && (
        <section aria-labelledby="smart-picks-title" className="mx-auto mb-8 max-w-6xl px-4">
          <div className="overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#0c1b2b] via-[#0a1421] to-[#0b1220] p-5 shadow-xl shadow-cyan-950/10 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300"><Sparkles size={13} /> Personalized discovery</p>
                <h2 id="smart-picks-title" className="mt-2 text-xl font-semibold text-white sm:text-2xl">{surprisePick ? "A place picked for you" : "Good places to start"}</h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-400">
                  Browse independently, use the transparent preference ranking, or request a separate TobixAI shortlist. Negotiation remains optional.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={saveCurrentPreferences} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-3 text-xs font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:text-cyan-100"><CheckCircle2 size={14} /> Save these filters</button>
                {recommendationPreferences && <button type="button" onClick={useSavedPreferences} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-cyan-300/20 px-3 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-300/10"><Filter size={14} /> Apply saved filters</button>}
                <button type="button" onClick={surpriseMe} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-3 text-xs font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:text-white"><Star size={14} /> Pick another</button>
                <button type="button" aria-label="Close personalized suggestions" onClick={() => { setShowSmartPicks(false); setSurprisePickId(null) }} className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:text-white"><X size={15} /></button>
              </div>
            </div>
            {surprisePick ? (
              <div className="mt-5 grid gap-4 rounded-2xl border border-violet-300/20 bg-violet-300/[0.04] p-4 sm:grid-cols-[180px_1fr_auto] sm:items-center">
                <div className="h-32 overflow-hidden rounded-xl bg-slate-900">
                {listingCover(surprisePick) ? <img src={listingCover(surprisePick)} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-600"><Home size={28} /></div>}
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-200">Random available pick</p>
                  <h3 className="mt-1 text-lg font-semibold text-white">{surprisePick.name}</h3>
                  <p className="mt-1 text-xs text-slate-400">{surprisePick.location} · ₦{surprisePick.min_price.toLocaleString()}–₦{surprisePick.max_price.toLocaleString()} / year</p>
                </div>
                <button type="button" onClick={() => { setDetailsListing(surprisePick); setDetailsMediaIndex(0) }} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-violet-300 px-4 text-xs font-bold text-slate-950 transition hover:bg-violet-200">Explore place <ArrowRight size={14} /></button>
              </div>
            ) : smartRecommendations.length ? (
              <div className="mt-5 grid gap-3 md:grid-cols-3">
                {smartRecommendations.map(({ listing, score, reasons }, index) => (
                  <button key={listing.id} type="button" onClick={() => { setDetailsListing(listing); setDetailsMediaIndex(0) }} className="group overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-950/50 text-left transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/40 motion-reduce:transform-none motion-reduce:transition-none">
                    <div className="relative h-36 bg-slate-900">
                      {listingCover(listing) ? <img src={listingCover(listing)} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none" /> : <div className="flex h-full items-center justify-center text-slate-600"><Home size={28} /></div>}
                      <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-1 text-[10px] font-semibold text-cyan-200">Pick {index + 1} · {score}% fit</span>
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-white">{listing.name}</h3>
                      <p className="mt-1 text-xs text-slate-400">{listing.location} · {listing.type}</p>
                      <p className="mt-3 text-xs font-semibold text-cyan-200">₦{listing.min_price.toLocaleString()}–₦{listing.max_price.toLocaleString()} / year</p>
                      <p className="mt-2 min-h-8 text-[11px] leading-4 text-slate-500">{reasons.length ? reasons.join(" · ") : "Available near your selected campus"}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : <p className="mt-5 rounded-xl border border-slate-700/70 bg-slate-950/40 p-4 text-sm text-slate-400">No available places to recommend right now. Try the campus and budget filters or send a room request.</p>}
            <div className="mt-5 border-t border-slate-700/70 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">TobixAI shortlist</h3>
                  <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">When you ask, TobixAI receives your housing preferences, saved faculty/level as optional context, and public listing details. Rankings use housing fit. Your name, contact details, gender, documents, and uploads are not sent.</p>
                </div>
                <button type="button" onClick={() => void requestAiRecommendations()} disabled={aiRecommendationsLoading || availableListings.length === 0} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-fuchsia-300/30 bg-fuchsia-300/[0.08] px-4 text-xs font-semibold text-fuchsia-100 transition hover:bg-fuchsia-300/[0.14] disabled:cursor-not-allowed disabled:opacity-50">
                  {aiRecommendationsLoading ? <Loader2 size={14} className="animate-spin" /> : <Bot size={14} />}
                  {aiRecommendationsLoading ? "Finding matches…" : aiRecommendations ? "Refresh AI picks" : "Ask TobixAI"}
                </button>
              </div>
              {aiRecommendationsError && <p role="alert" className="mt-3 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-3 text-xs text-rose-200">{aiRecommendationsError}</p>}
              {aiRecommendationsLoading && <p role="status" className="mt-3 text-xs text-slate-400">Comparing available listings with the preferences you selected…</p>}
              {!aiRecommendationsLoading && aiRecommendations && aiRecommendations.length === 0 && <p className="mt-3 rounded-xl border border-slate-700/70 bg-slate-950/40 p-3 text-xs text-slate-400">TobixAI did not find a strong match. You can still browse every available listing or adjust your filters.</p>}
              {!aiRecommendationsLoading && Boolean(aiRecommendations?.length) && (
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  {aiRecommendations?.map(({ listing, reason }, index) => (
                    <button key={listing.id} type="button" onClick={() => { setDetailsListing(listing); setDetailsMediaIndex(0) }} className="group rounded-2xl border border-fuchsia-300/20 bg-slate-950/50 p-4 text-left transition hover:border-fuchsia-300/45">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-fuchsia-200">TobixAI suggestion {index + 1}</span>
                      <h4 className="mt-2 font-semibold text-white">{listing.name}</h4>
                      <p className="mt-1 text-xs text-slate-400">{listing.location} · {listing.type}</p>
                      <p className="mt-2 text-xs font-semibold text-cyan-200">₦{listing.min_price.toLocaleString()}–₦{listing.max_price.toLocaleString()} / year</p>
                      <p className="mt-2 text-xs leading-5 text-slate-400">{reason}</p>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-fuchsia-200">View full details <ArrowRight size={13} /></span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Unmatch and Pending Match Banners */}
      {unmatchNotice && (
        <section className="max-w-5xl mx-auto px-4 mb-4">
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 px-5 py-4">
            <div className="flex items-start gap-3">
              <Users size={18} className="text-amber-400 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-amber-400 font-semibold text-sm mb-1">Roommate Finder Notice</p>
                <p className="text-xs text-slate-300 leading-relaxed mb-2">{unmatchNotice.reason}</p>
                <button
                  onClick={dismissUnmatchNotice}
                  className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-medium px-4 py-1.5 rounded-lg transition-colors"
                >
                  Got it, dismiss
                </button>
              </div>
              <button onClick={dismissUnmatchNotice} className="text-slate-500 hover:text-slate-300 shrink-0">
                <X size={14} />
              </button>
            </div>
          </div>
        </section>
      )}

      {pendingMatch && pendingMatch.user_consent !== "agreed" && (
        <section className="max-w-5xl mx-auto px-4 mb-4">
          <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 px-5 py-4">
            <div className="flex items-start gap-3">
              <Users size={18} className="text-cyan-400 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-cyan-400 font-semibold text-sm mb-1">Roommate Match Found!</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-slate-300 mb-3">
                  {pendingMatch.partner_gender && <span>Gender: <span className="text-white font-medium">{pendingMatch.partner_gender}</span></span>}
                  {pendingMatch.partner_level && <span>Level: <span className="text-white font-medium">{pendingMatch.partner_level}</span></span>}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={async () => {
                      await fetch("/api/accommodation/roommate-consent", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          seekerId: pendingMatch.seeker_id,
                          partnerId: pendingMatch.partner_id,
                          accommodationId: pendingMatch.accommodation_id,
                          sessionId,
                          decision: "agreed",
                        }),
                      })
                      setPendingMatch(null)
                    }}
                    className="bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-medium px-4 py-1.5 rounded-lg transition-colors"
                  >
                    Agree to Match
                  </button>
                  <button
                    onClick={async () => {
                      await fetch("/api/accommodation/roommate-consent", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          seekerId: pendingMatch.seeker_id,
                          partnerId: pendingMatch.partner_id,
                          accommodationId: pendingMatch.accommodation_id,
                          sessionId,
                          decision: "disagreed",
                        }),
                      })
                      setPendingMatch(null)
                    }}
                    className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-medium px-4 py-1.5 rounded-lg transition-colors"
                  >
                    Decline
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Campus Tabs & Side-Scrolling Mobile Area Chips */}
      <section className="max-w-5xl mx-auto px-4 mb-5" id="listings">
        <div role="tablist" aria-label="Choose FUOYE campus" className="inline-flex w-full sm:w-auto rounded-xl border border-slate-700/60 bg-slate-900/60 p-1">
          {CAMPUSES.map((c) => {
            const active = campusFilter === c.id
            return (
              <button
                key={c.id}
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setCampusFilter(c.id)
                  setAreaFilter("All")
                }}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  active ? "bg-cyan-400 text-[#080d17]" : "text-slate-400 hover:text-white"
                }`}
              >
                {c.label}
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-[#080d17]/20 text-[#080d17]" : "bg-slate-700/60 text-slate-300"}`}>
                  {campusCounts[c.id]}
                </span>
              </button>
            )
          })}
        </div>

        {/* Swipeable area chips */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 shrink-0">
            <MapPin size={12} /> Area:
          </span>
          {areaOptions.map((area) => {
            const active = areaFilter === area
            return (
              <button
                key={area}
                onClick={() => setAreaFilter(area)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors shrink-0 ${
                  active
                    ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-300 shadow-sm"
                    : "border-slate-700/60 bg-slate-900/40 text-slate-400 hover:text-white hover:border-slate-600"
                }`}
              >
                {area}
              </button>
            )
          })}
        </div>
      </section>

      {/* Glass Search & Filter Toolbar */}
      <section className="max-w-5xl mx-auto px-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-700/60 bg-slate-900/80 p-3 backdrop-blur-md shadow-lg">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hostel name, street..."
              className="w-full rounded-xl border border-slate-700/60 bg-slate-950/60 px-4 py-2.5 pl-10 pr-9 text-base text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                <X size={14} />
              </button>
            )}
          </div>

          <div className="relative">
            <Filter size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full sm:w-auto bg-slate-950/60 border border-slate-700/60 text-white rounded-xl pl-10 pr-8 py-2.5 text-sm focus:outline-none focus:border-cyan-400/50 appearance-none cursor-pointer"
            >
              {types.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowAdvancedFilters((o) => !o)}
            className={`flex items-center justify-center gap-2 border rounded-xl px-4 py-2.5 text-sm transition-colors shrink-0 ${
              showAdvancedFilters || selectedAmenities.length > 0 || priceRange[0] > 0 || priceRange[1] < maxAvailablePrice || distanceFilter !== "All"
                ? "bg-cyan-500/15 border-cyan-400/50 text-cyan-300"
                : "bg-slate-950/60 border-slate-700/60 text-slate-300 hover:border-cyan-400/40"
            }`}
          >
            <SlidersHorizontal size={15} />
            Filters
            {(selectedAmenities.length > 0 || priceRange[0] > 0 || priceRange[1] < maxAvailablePrice || distanceFilter !== "All") && (
              <span className="bg-cyan-400 text-[#080d17] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {selectedAmenities.length + (priceRange[0] > 0 || priceRange[1] < maxAvailablePrice ? 1 : 0) + (distanceFilter !== "All" ? 1 : 0)}
              </span>
            )}
            {showAdvancedFilters ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {/* Places found count */}
        <div className="mt-3 flex items-center justify-between text-xs text-slate-400 px-1">
          <span>Showing <strong className="text-white font-semibold">{filtered.length}</strong> available place{filtered.length !== 1 ? "s" : ""}</span>
          {(selectedAmenities.length > 0 || priceRange[0] > 0 || priceRange[1] < maxAvailablePrice || distanceFilter !== "All" || search || typeFilter !== "All") && (
            <button
              onClick={() => {
                setSearch("")
                setTypeFilter("All")
                setAreaFilter("All")
                setPriceRange([0, maxAvailablePrice])
                setSelectedAmenities([])
                setDistanceFilter("All")
              }}
              className="text-cyan-400 hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Advanced Filters Drawer */}
        {showAdvancedFilters && (
          <div className="mt-3 bg-slate-900/90 border border-slate-700/60 rounded-2xl p-5 space-y-5 backdrop-blur-md shadow-xl">
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-white font-medium text-sm">Annual budget range</label>
                <span className="text-cyan-300 text-xs font-semibold tabular-nums">₦{priceRange[0].toLocaleString()} – ₦{priceRange[1].toLocaleString()}</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs text-slate-400">Minimum budget
                  <input type="range" min={minAvailablePrice} max={maxAvailablePrice} step={10000} value={Math.min(priceRange[0], maxAvailablePrice)} onChange={event => setPriceRange([Math.min(Number(event.target.value), priceRange[1]), priceRange[1]])} className="mt-2 h-2 w-full cursor-pointer accent-cyan-400" />
                </label>
                <label className="text-xs text-slate-400">Maximum budget
                  <input type="range" min={minAvailablePrice} max={maxAvailablePrice} step={10000} value={Math.min(priceRange[1], maxAvailablePrice)} onChange={event => setPriceRange([priceRange[0], Math.max(Number(event.target.value), priceRange[0])])} className="mt-2 h-2 w-full cursor-pointer accent-cyan-400" />
                </label>
              </div>
            </div>

            {allAmenities.length > 0 && (
              <div>
                <label className="text-white font-medium text-sm mb-3 block">Amenities</label>
                <div className="flex flex-wrap gap-2">
                  {allAmenities.map((amenity) => {
                    const isSelected = selectedAmenities.includes(amenity)
                    return (
                      <button
                        key={amenity}
                        onClick={() => {
                          setSelectedAmenities((prev) => isSelected ? prev.filter((a) => a !== amenity) : [...prev, amenity])
                        }}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                          isSelected
                            ? "bg-cyan-500/20 border border-cyan-400/50 text-cyan-300"
                            : "bg-slate-800/60 border border-slate-700/60 text-slate-400 hover:text-white"
                        }`}
                      >
                        {amenityIcons[amenity] || null}
                        {amenity}
                        {isSelected && <CheckCircle2 size={12} />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* My Chats panel */}
        {historyPanelOpen && (
          <div className="mt-4 bg-slate-900/90 border border-slate-700/60 rounded-2xl p-5 backdrop-blur-md">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-white font-semibold text-sm">Your Recent AI Chats</h3>
                <p className="text-slate-500 text-xs mt-0.5">Saved for easy access</p>
              </div>
              <button onClick={() => setHistoryPanelOpen(false)} className="text-slate-500 hover:text-white">
                <X size={16} />
              </button>
            </div>
            {pastSessionsLoading ? (
              <div className="flex gap-1 justify-center py-6">
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            ) : pastSessions.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-6">No recent chat sessions found.</p>
            ) : (
              <div className="space-y-2">
                {pastSessions.map((s) => {
                  const listing = liveListings.find((a) => a.id === s.accommodation_id)
                  return (
                    <div key={s.id} className="flex items-center justify-between gap-3 bg-slate-800/60 rounded-xl px-4 py-3 border border-slate-700/40">
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{s.accommodation_name}</p>
                        <p className="text-slate-500 text-xs">Updated {new Date(s.updated_at).toLocaleDateString()}</p>
                      </div>
                      {listing && (
                        <button
                          onClick={() => {
                            setHistoryPanelOpen(false)
                            openChat(listing)
                          }}
                          className="flex items-center gap-1.5 text-xs bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 px-3 py-1.5 rounded-lg transition-colors shrink-0 font-medium"
                        >
                          <MessageCircle size={12} /> Resume
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Ads & Promos */}
      <section className="max-w-5xl mx-auto px-4 mb-6">
        <IkehAdBanner variant="card" target="accommodation" adIndex={0} dismissKey="accom-card-ad" />
      </section>

      {/* Listing Cards Grid */}
      <section className="max-w-5xl mx-auto px-4 pb-24">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/50 px-5 py-16 text-center text-slate-400">
            <Home size={40} className="mx-auto mb-3 text-slate-600" />
            <p className="mb-1 text-sm font-medium text-slate-200">No places match those filters.</p>
            <p className="mx-auto mb-6 max-w-sm text-xs leading-5 text-slate-500">Try widening the budget, switching campus, or send a request and we’ll help find a fit.</p>
            <Link
              href="/accommodation/request"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-400 px-4 text-xs font-bold text-slate-950 transition hover:bg-cyan-300"
            >
              <Megaphone size={14} /> Send a room request
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filtered.map((listing) => (
              <article key={listing.id} className="group overflow-hidden rounded-3xl border border-slate-800 bg-[#0b1421] shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-0.5 hover:border-cyan-400/30 hover:shadow-cyan-950/15 motion-reduce:transform-none motion-reduce:transition-none">
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-900">
                  {listing.video_url ? (
                    getVideoEmbedUrl(listing.video_url) ? (
                      <iframe src={getVideoEmbedUrl(listing.video_url) ?? undefined} title={`${listing.name} video tour`} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                    ) : (
                      <video src={listing.video_url} controls playsInline preload="metadata" poster={listingCover(listing) || undefined} className="h-full w-full object-cover" aria-label={`${listing.name} video tour`} />
                    )
                  ) : listingCover(listing) ? (
                    <img src={listingCover(listing)} alt={`${listing.name} accommodation`} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.025] motion-reduce:transform-none motion-reduce:transition-none" />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-slate-600"><Home size={42} /></div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/70 to-transparent" />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                    <span className="rounded-full border border-white/10 bg-slate-950/80 px-3 py-1.5 text-[11px] font-semibold text-white">{listing.type}</span>
                    {listing.is_verified && <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/25 bg-emerald-950/80 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-200"><ShieldCheck size={12} /> Verified</span>}
                  </div>
                  <div className="absolute bottom-3 right-3">
                    {listing.rooms_available === 0 ? (
                      <span className="rounded-full bg-rose-500 px-3 py-1.5 text-[10px] font-bold text-white">Currently full</span>
                    ) : (
                      <span className="rounded-full border border-white/10 bg-slate-950/80 px-3 py-1.5 text-[10px] font-semibold text-cyan-100">{listing.rooms_available} available</span>
                    )}
                  </div>
                  {listing.video_url && <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-1.5 text-[10px] font-semibold text-white"><Play size={12} /> Video tour</span>}
                </div>
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold tracking-tight text-white">{listing.name}</h2>
                      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                        <MapPin size={13} className="shrink-0 text-cyan-300" /> {listing.location}
                        {listing.area && <span className="rounded-full bg-cyan-400/[0.08] px-2 py-0.5 text-[10px] font-medium text-cyan-200">{listing.area}</span>}
                      </p>
                    </div>
                    <p className="shrink-0 text-right">
                      <span className="block text-lg font-bold tabular-nums text-cyan-200">₦{listing.min_price.toLocaleString()}</span>
                      <span className="text-[10px] text-slate-500">to ₦{listing.max_price.toLocaleString()} / year</span>
                    </p>
                  </div>
                  {listing.description && <p className="mt-4 line-clamp-2 text-xs leading-5 text-slate-400">{listing.description}</p>}
                  <div className="mt-4 flex min-h-7 flex-wrap gap-1.5">
                    {listing.amenities?.slice(0, 5).map(amenity => (
                      <span key={amenity} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/60 bg-slate-900 px-2.5 py-1.5 text-[10px] text-slate-300">{amenityIcons[amenity] ?? null}{amenity}</span>
                    ))}
                    {(listing.amenities?.length ?? 0) > 5 && <span className="rounded-lg border border-slate-700/60 px-2.5 py-1.5 text-[10px] text-slate-400">+{listing.amenities.length - 5} more</span>}
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-800 pt-4">
                    <button type="button" onClick={() => { setDetailsListing(listing); setDetailsMediaIndex(0) }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition hover:border-cyan-300/35 hover:text-cyan-100">
                      <Images size={15} /> View details
                    </button>
                    <button type="button" onClick={() => openChat(listing)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-3 text-xs font-bold text-slate-950 transition hover:bg-cyan-300">
                      <MessageCircle size={15} /> Negotiate with AI
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {detailsListing && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget) setDetailsListing(null) }}>
          <section role="dialog" aria-modal="true" aria-labelledby="accommodation-details-title" className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-slate-700 bg-[#0a1320] shadow-2xl sm:rounded-3xl">
            <header className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-300">Explore this place</p>
                <h2 id="accommodation-details-title" className="mt-1 truncate text-lg font-semibold text-white">{detailsListing.name}</h2>
              </div>
              <button type="button" aria-label="Close accommodation details" onClick={() => setDetailsListing(null)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700 text-slate-300 transition hover:border-slate-500 hover:text-white"><X size={17} /></button>
            </header>
            <div className="grid min-h-0 overflow-y-auto lg:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-3 p-4 sm:p-6">
                {listingMedia(detailsListing).length ? (
                  <>
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-900">
                      {(() => {
                        const media = listingMedia(detailsListing)
                        const activeMedia = media[Math.min(detailsMediaIndex, media.length - 1)]
                        const isVideo = activeMedia === detailsListing.video_url
                        const embedUrl = isVideo ? getVideoEmbedUrl(activeMedia) : null
                        if (isVideo && embedUrl) return <iframe src={embedUrl} title={`${detailsListing.name} video tour`} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                        if (isVideo) return <video key={activeMedia} src={activeMedia} controls playsInline preload="metadata" poster={listingCover(detailsListing) || undefined} className="h-full w-full object-contain" />
                        return <img src={activeMedia} alt={`${detailsListing.name} photo ${detailsMediaIndex + 1}`} className="h-full w-full object-contain" />
                      })()}
                    </div>
                    {listingMedia(detailsListing).length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {listingMedia(detailsListing).map((media, index) => {
                          const isVideo = media === detailsListing.video_url
                          return <button key={`${media}-${index}`} type="button" onClick={() => setDetailsMediaIndex(index)} aria-label={isVideo ? "Show video tour" : `Show photo ${index + 1}`} aria-pressed={detailsMediaIndex === index} className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${detailsMediaIndex === index ? "border-cyan-300" : "border-transparent opacity-70 hover:opacity-100"}`}>
                            {isVideo ? <span className="flex h-full items-center justify-center bg-slate-800 text-cyan-200"><Video size={20} /></span> : <img src={media} alt="" className="h-full w-full object-cover" />}
                          </button>
                        })}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 text-slate-600"><Home size={44} /></div>
                )}
              </div>
              <div className="flex flex-col p-4 pt-0 sm:p-6 sm:pt-0 lg:pt-6">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200">{detailsListing.type}</span>
                  {detailsListing.is_verified && <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-200"><ShieldCheck size={13} /> Verified listing</span>}
                  {!detailsListing.is_verified && <span className="rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-3 py-1.5 text-xs text-amber-100">Verification not confirmed</span>}
                </div>
                <p className="mt-4 flex items-center gap-2 text-sm text-slate-300"><MapPin size={16} className="text-cyan-300" />{detailsListing.location}{detailsListing.area ? ` · ${detailsListing.area}` : ""}</p>
                <p className="mt-4 text-2xl font-bold tabular-nums text-cyan-200">₦{detailsListing.min_price.toLocaleString()} – ₦{detailsListing.max_price.toLocaleString()}<span className="ml-1 text-xs font-medium text-slate-400">/ year</span></p>
                {detailsListing.distance_from_campus && <p className="mt-2 text-xs text-slate-400">Distance to campus: {detailsListing.distance_from_campus}</p>}
                <div className="mt-5 border-t border-slate-800 pt-4">
                  <h3 className="text-sm font-semibold text-white">About this place</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-400">{detailsListing.description || "No additional description has been provided for this listing."}</p>
                </div>
                <div className="mt-5 border-t border-slate-800 pt-4">
                  <h3 className="text-sm font-semibold text-white">Amenities</h3>
                  {detailsListing.amenities?.length ? <div className="mt-3 flex flex-wrap gap-2">{detailsListing.amenities.map(amenity => <span key={amenity} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-300">{amenityIcons[amenity] ?? null}{amenity}</span>)}</div> : <p className="mt-2 text-xs text-slate-500">No amenities listed yet.</p>}
                </div>
                <div className="mt-auto grid gap-2 pt-6 sm:grid-cols-2">
                  <button type="button" onClick={() => { const listing = detailsListing; setDetailsListing(null); openChat(listing) }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"><MessageCircle size={16} /> Ask TobixAI</button>
                  <Link href="/accommodation/request" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-sm font-semibold text-slate-200 transition hover:border-cyan-300/35 hover:text-cyan-100"><Megaphone size={16} /> Request a place</Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Chat Window */}
      {chatOpen && selectedListing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-2 backdrop-blur-md sm:items-center sm:p-6">
          <div className="flex h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-slate-700/80 bg-[#0b1220]/95 shadow-2xl">
            <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                  <Bot size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-white">TobixAI Negotiation Assistant</p>
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">Live</span>
                  </div>
                  <p className="truncate text-[11px] text-slate-400">{selectedListing.name}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeChat}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition"
              >
                <X size={16} />
              </button>
            </header>

            {!agentPhase && (
              <div className="border-b border-slate-800 bg-slate-950/60 px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleSend(item)}
                      className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200 transition"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={`flex-1 overflow-y-auto px-3 py-4 sm:px-4 ${agentPhase ? "hidden" : ""}`}>
              {historyLoading ? (
                <div className="flex h-full items-center justify-center">
                  <Loader2 size={24} className="animate-spin text-cyan-400" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                    <Bot size={28} />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Let&apos;s negotiate!</h3>
                  <p className="mt-2 max-w-sm text-sm text-slate-400">Ask about pricing, roommate matching, or request photos/videos for {selectedListing.name}.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((m) => {
                    const rawText = typeof m.content === "string" ? m.content : m.parts?.map((p: any) => p.text).join("") ?? ""
                    const text = m.role === "assistant" ? cleanAssistantText(rawText) : rawText

                    return (
                      <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[84%] rounded-[22px] px-4 py-3 text-sm leading-relaxed shadow-sm ${
                          m.role === "user" ? "rounded-br-md bg-cyan-400 text-slate-950 font-medium" : "rounded-bl-md border border-slate-700 bg-slate-800 text-slate-100"
                        }`}>
                          {m.role === "assistant"
                            ? renderMessageContent(text, sessionId, selectedListing.id, (url) => sendMessage({ text: `[VERIFICATION_IMAGE_RECEIVED: ${url}]` }))
                            : text}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSend(inputText)
              }}
              className="border-t border-slate-800 bg-slate-950 px-3 py-3 sm:px-4"
            >
              <div className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 p-2">
                <input
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type your message..."
                  disabled={isStreaming}
                  className="h-11 flex-1 border-0 bg-transparent px-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isStreaming || !inputText.trim()}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
