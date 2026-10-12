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
} from "lucide-react"
import Link from "next/link"
import IkehAdBanner from "@/components/ikeh-ad-banner"
import { KorapayAccommodationPayment } from "@/components/korapay-accommodation-payment"
import { createClient } from "@/lib/supabase/client"
import { EmailGateModal } from "@/components/email-gate-modal"
import { ensureProfile, hasStoredEmail, getLocalUserInfo, linkSessionToProfile, trackAIConversation } from "@/lib/user-profile"
import { CAMPUSES, getCampus, type CampusId } from "@/lib/fuoye-data"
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
  const [chatOpen, setChatOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("All")
  const [campusFilter, setCampusFilter] = useState<CampusId>("oye")
  const [areaFilter, setAreaFilter] = useState("All")
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 500000])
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

  const types = useMemo(
    () => ["All", ...Array.from(new Set(liveListings.map((a) => a.type)))],
    [liveListings],
  )

  const allAmenities = useMemo(
    () => Array.from(new Set(liveListings.flatMap((a) => a.amenities ?? []))),
    [liveListings],
  )

  const campusCounts = useMemo(
    () =>
      CAMPUSES.reduce<Record<CampusId, number>>(
        (acc, c) => {
          acc[c.id] = liveListings.filter((a) => (a.campus ?? "oye") === c.id).length
          return acc
        },
        { oye: 0, ikole: 0 },
      ),
    [liveListings],
  )

  const areaOptions = useMemo(
    () => ["All", ...(getCampus(campusFilter)?.areas ?? [])],
    [campusFilter],
  )

  const allPrices = useMemo(
    () => liveListings.flatMap((a) => [a.min_price, a.max_price]).filter(Boolean),
    [liveListings],
  )

  const minAvailablePrice = Math.min(...allPrices, 0)
  const maxAvailablePrice = Math.max(...allPrices, 500000)

  const filtered = useMemo(() => {
    return liveListings.filter((a) => {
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
  }, [areaFilter, campusFilter, distanceFilter, liveListings, priceRange, search, selectedAmenities, typeFilter])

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
        <div className="absolute inset-0 bg-gradient-to-b from-cyan-950/20 to-transparent pointer-events-none" />
        <div className="max-w-4xl mx-auto relative text-center">
          <div className="inline-flex items-center gap-2 bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 text-xs font-medium px-3 py-1.5 rounded-full mb-5">
            <Home size={12} />
            {liveListings.length} Verified Hostel Listings Available Now
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-6xl text-balance">
            Find your home near <span className="text-primary">FUOYE</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
            Browse verified rooms, apartments, and lodges across Oye and Ikole. Negotiate instantly with TobixAI.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/accommodation/request"
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 px-4 py-2.5 text-xs font-semibold text-cyan-200 transition-colors"
            >
              <Megaphone size={14} /> Request a Hostel
            </Link>
            <button
              onClick={() => {
                setHistoryPanelOpen(true)
                loadPastSessions()
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors"
            >
              <History size={14} /> My Recent Chats
            </button>
            <a
              href="#listings"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
            >
              <Search size={14} /> Browse Rooms
            </a>
          </div>
        </div>
      </section>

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
          <span>Showing <strong className="text-white font-semibold">{filtered.length}</strong> verified place{filtered.length !== 1 ? "s" : ""}</span>
          {(selectedAmenities.length > 0 || priceRange[0] > 0 || priceRange[1] < maxAvailablePrice || distanceFilter !== "All" || search || typeFilter !== "All") && (
            <button
              onClick={() => {
                setSearch("")
                setTypeFilter("All")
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
                <label className="text-white font-medium text-sm">Price Range</label>
                <span className="text-cyan-400 text-xs font-semibold">
                  ₦{priceRange[0].toLocaleString()} — ₦{priceRange[1].toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min={minAvailablePrice}
                  max={maxAvailablePrice}
                  step={10000}
                  value={priceRange[1]}
                  onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                  className="w-full h-2 bg-slate-700 rounded-full accent-cyan-400 cursor-pointer"
                />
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
          <div className="text-center py-16 text-slate-400">
            <Home size={40} className="mx-auto mb-3 opacity-30 text-slate-500" />
            <p className="text-sm mb-1 text-slate-300 font-medium">No listings match your search.</p>
            <p className="text-xs mb-6 text-slate-500 max-w-sm mx-auto">Try resetting filters or request a custom hostel.</p>
            <Link
              href="/accommodation/request"
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-semibold px-4 py-2.5 transition-colors"
            >
              <MapPin size={13} /> Request a room
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((listing) => (
              <div key={listing.id} className="bg-card border border-border hover:border-cyan-400/40 rounded-2xl overflow-hidden shadow-sm transition-all duration-300">
                <div className="h-44 bg-gradient-to-br from-slate-800 to-slate-900 relative overflow-hidden">
                  {listing.image_url ? (
                    <img src={listing.image_url} alt={listing.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Home size={40} className="text-slate-700" />
                    </div>
                  )}
                  <div className="absolute top-3 right-3">
                    <span className="bg-slate-900/80 border border-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-full font-medium">
                      {listing.type}
                    </span>
                  </div>
                  <div className="absolute top-3 left-3">
                    {listing.rooms_available === 0 ? (
                      <span className="bg-rose-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">FULL</span>
                    ) : (
                      <span className="bg-cyan-400 text-slate-950 text-xs font-bold px-2.5 py-1 rounded-full">
                        {listing.rooms_available} room{listing.rooms_available !== 1 ? "s" : ""} left
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5">
                  <h2 className="font-bold text-card-foreground text-base mb-1">{listing.name}</h2>
                  <div className="flex items-center flex-wrap gap-1.5 text-slate-400 text-xs mb-3">
                    <MapPin size={12} /> {listing.location}
                    {listing.area && (
                      <span className="rounded-full bg-cyan-400/10 text-cyan-300 px-2 py-0.5 text-[10px] font-medium">{listing.area}</span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1 mb-3">
                    <span className="text-cyan-400 font-bold text-lg">₦{listing.min_price.toLocaleString()}</span>
                    <span className="text-slate-500 text-xs">– ₦{listing.max_price.toLocaleString()} / year</span>
                  </div>

                  {listing.description && (
                    <p className="text-slate-400 text-xs leading-relaxed mb-3 line-clamp-2">{listing.description}</p>
                  )}

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {listing.amenities?.map((a) => (
                      <span key={a} className="flex items-center gap-1 bg-slate-800/80 text-slate-300 text-xs px-2 py-1 rounded-lg">
                        {amenityIcons[a] ?? null} {a}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={() => openChat(listing)}
                    className="w-full flex items-center justify-center gap-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm py-2.5 rounded-xl transition-colors shadow-md shadow-cyan-400/10"
                  >
                    <MessageCircle size={15} /> Negotiate with TobixAI
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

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
