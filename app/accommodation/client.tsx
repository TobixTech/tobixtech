"use client"

import { useState, useRef, useEffect, useCallback } from "react"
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
import { EmailGateModal, useEmailGate } from "@/components/email-gate-modal"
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

// Match notification card — shown when the system injects a [MATCH_FOUND] or [MATCH_PROPOSAL] tag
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
      <div className="mt-3 mb-1 rounded-xl border border-green-500/30 bg-green-500/5 px-4 py-3 max-w-[300px]">
        <div className="flex items-center gap-2 mb-1">
          <Users size={14} className="text-green-400" />
          <span className="text-green-400 font-semibold text-xs uppercase tracking-wide">Match Confirmed</span>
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
        <p className={`text-xs font-medium ${outcome === "agreed" || outcome === "both_agreed" || outcome === "waiting" ? "text-green-400" : "text-slate-400"}`}>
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
            className="flex-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-medium py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? "..." : "Disagree"}
          </button>
        </div>
      )}
    </div>
  )
}

// ID verification upload card — shown inline when the AI emits
// [REQUEST_VERIFICATION_IMAGE] during the pre-code "ask for name" step.
// The card handles the upload, calls onUploaded with the blob URL so the
// parent can push a user-role [VERIFICATION_IMAGE_RECEIVED: url] message
// into the chat. Once uploaded, the card flips into a "photo received"
// confirmation state with a thumbnail.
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
      // Allow mobile users to select the same photo again after a failure.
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
        you so no one else can claim your code, and it will only be shared
        with your verified roommate once they also upload theirs and pay.
      </p>
      <p className="text-slate-500 text-[11px] leading-relaxed mb-3">
        Please upload a real photo — it cannot be edited or swapped later.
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
        className="w-full bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-medium py-2 rounded-lg transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5"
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

// Tiny "photo received" chip for user-side [VERIFICATION_IMAGE_RECEIVED]
// messages — renders inline in the user bubble with a thumbnail.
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

// Parses inline markdown `[label](url)` anchors and renders them as clean
// clickable links. Non-link text is returned as-is. Used by the message
// renderer so TobixAI can safely emit "Check your status [here](URL)" and
// the UI turns it into a proper <a> tag instead of a raw string.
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

// ────────────────────────────────────────────────────────────────────────
// AGREEMENT CODE STICKER
//
// Replaces the literal `[GENERATE_CODE]` placeholder that the LLM emits in
// chat with a real-time card backed by `/api/accommodation/code-status`.
// The placeholder lives forever in the saved chat message; this component
// resolves it on every render by fetching the authoritative state from the
// database.
//
// States:
//   pending  — prerequisites not yet met (name / occupancy / verification
//              photo / agreed price). Shows a friendly checklist.
//   ready    — code minted (or already existed). Shows the TBX code with
//              a copy button and a link to the booking page.
//   expired  — admin marked the code expired. Shows clear expiry notice.
//   error    — fetch failed. Shows retry hint.
//
// A tiny in-memory cache keyed by `${sessionId}:${accommodationId}` keeps
// duplicate stickers in the same message (e.g. someone references the code
// twice) from each issuing their own fetch.
// ────────────────────────────────────────────────────────────────────────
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

  // While pending, retry every 6s — a streaming user might still be answering
  // questions (name, occupancy, verification photo). Once ready/expired we
  // stop polling.
  useEffect(() => {
    if (data?.status !== "pending") return
    const id = setInterval(refresh, 6000)
    return () => clearInterval(id)
  }, [data?.status, refresh])

  // Self-heal transient failures: if code-status returns an error (network
  // blip, cold start, brief 500), automatically retry a few times with
  // backoff before falling back to the manual "Retry" button. This stops a
  // momentary glitch from leaving the student stuck on an error card.
  useEffect(() => {
    if (data?.status !== "error") {
      errorRetries.current = 0
      return
    }
    if (errorRetries.current >= 4) return
    const attempt = errorRetries.current + 1
    errorRetries.current = attempt
    const delay = Math.min(1000 * 2 ** (attempt - 1), 8000) // 1s,2s,4s,8s
    const id = setTimeout(refresh, delay)
    return () => clearTimeout(id)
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
    const stillAutoRetrying = errorRetries.current < 4
    return (
      <span className="my-2 inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
        {stillAutoRetrying ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <AlertTriangle size={14} />
        )}
        {stillAutoRetrying ? "Resolving your agreement code…" : data.error}
        <button
          type="button"
          onClick={() => {
            errorRetries.current = 0
            refresh()
          }}
          className="ml-1 underline decoration-dotted hover:text-rose-200"
        >
          Retry
        </button>
      </span>
    )
  }

  if (data.status === "pending") {
    return (
      <div className="my-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 max-w-[320px]">
        <div className="flex items-center gap-2 mb-1">
          <Ticket size={14} className="text-amber-300" />
          <span className="text-amber-300 text-[11px] font-semibold uppercase tracking-wide">
            Code pending
          </span>
        </div>
        <p className="text-amber-100/90 text-xs leading-relaxed">
          I&apos;ll lock in your agreement code once I have:
        </p>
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
          <span className="text-slate-400 text-[11px] font-semibold uppercase tracking-wide">
            Code expired
          </span>
        </div>
        <p className="text-slate-300 text-xs">
          Your previous code <span className="font-mono text-slate-200">{data.code}</span> is no
          longer active. Start a new conversation to get a fresh one.
        </p>
      </div>
    )
  }

  // ready
  const onCopy = () => {
    navigator.clipboard.writeText(data.code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    })
  }

  return (
    <div className="my-2 rounded-xl border border-cyan-500/40 bg-gradient-to-br from-cyan-500/10 to-cyan-500/5 px-3 py-2.5 max-w-[320px]">
      <div className="flex items-center gap-2 mb-1.5">
        <Ticket size={14} className="text-cyan-400" />
        <span className="text-cyan-400 text-[11px] font-semibold uppercase tracking-wide">
          Agreement code
        </span>
        {data.paymentStatus === "paid" && (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            <CheckCircle2 size={10} />
            Paid
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-base font-bold text-slate-100 tracking-wider">
          {data.code}
        </span>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-600/60 bg-slate-800/60 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700/60 hover:text-slate-100 transition-colors"
          aria-label="Copy code"
        >
          {copied ? <CheckCircle2 size={11} className="text-emerald-400" /> : <Copy size={11} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {data.sharePrice > 0 && (
        <p className="mt-1 text-[11px] text-slate-400">
          {data.maxOccupants > 1 ? "Your share" : "Agreed"}:{" "}
          <span className="text-slate-200 font-semibold">
            ₦{data.sharePrice.toLocaleString()}
          </span>
          {data.maxOccupants > 1 && data.totalPrice > 0 && (
            <>
              {" "}
              <span className="text-slate-500">
                · total ₦{data.totalPrice.toLocaleString()}
              </span>
            </>
          )}
        </p>
      )}
      <a
        href={data.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 transition-colors"
  >
  Open booking page
  <ExternalLink size={11} />
  </a>
  <div className="mt-3 border-t border-cyan-500/20 pt-3">
  <KorapayAccommodationPayment
  personCode={data.code}
  payerName={data.verifiedByName}
  source="web_chat"
  />
  </div>
  </div>
  )
}

// Detects image URLs, video URLs, roommate profile tags, and match notification tags in AI responses.
function renderMessageContent(
  text: string,
  sessionId: string,
  accommodationId: string,
  onVerificationUploaded?: (url: string) => void,
) {
  // Handle special system tags first — these replace entire lines
  // These regexes use [\s\S]*? (lazy) to match the JSON payload between the tag name and the closing ]
  // JSON.stringify output never contains a bare ] outside a string, so this is safe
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

  // Strip the raw [ROOMMATE_PROFILE: {...}] tag and replace with a clean registration card
  const roommateProfileRegex = /\[ROOMMATE_PROFILE:\s*(\{[^\]]*\})\]/
  const parts = text.split(roommateProfileRegex)
  const elements: React.ReactNode[] = []
  let codeStickersRendered = 0 // Track to avoid duplicate CODE stickers

  parts.forEach((part, partIdx) => {
    // Odd indices are the captured JSON group
    if (partIdx % 2 === 1) {
      let name = "You"
      try {
        const p = JSON.parse(part)
        name = p.full_name || "You"
      } catch {}
      elements.push(
        <div
          key={`rmcard-${partIdx}`}
          className="mt-3 mb-1 rounded-xl border border-cyan-500/30 bg-cyan-500/5 px-4 py-3 max-w-[260px]"
        >
          <div className="flex items-center gap-2 mb-1">
            <Users size={14} className="text-cyan-400" />
            <span className="text-cyan-400 font-semibold text-xs uppercase tracking-wide">Roommate Registered</span>
          </div>
          <p className="text-slate-300 text-sm font-medium">{name}</p>
          <p className="text-slate-500 text-xs mt-0.5">You are now listed on the roommate finder for this apartment.</p>
        </div>
      )
      return
    }

    // Normal prose — split by lines and handle IMAGE/VIDEO tags and the
    // verification-image upload tag. Non-tag text is run through the
    // markdown "[label](url)" parser so AI responses with [here](…) anchors
    // render as clean clickable links.
    const lines = part.split("\n")
    lines.forEach((line, i) => {
      const mediaMatch = line.match(/\[(IMAGE|VIDEO):\s*(https?:\/\/[^\]]+)\]/i)
      const verifyRequest = line.trim() === "[REQUEST_VERIFICATION_IMAGE]"
      if (mediaMatch) {
        const before = line.slice(0, mediaMatch.index).trim()
        const after = line.slice((mediaMatch.index ?? 0) + mediaMatch[0].length).trim()
        if (before) elements.push(<span key={`media-before-${partIdx}-${i}`}>{renderInlineWithLinks(before, `media-before-${partIdx}-${i}`)}{" "}</span>)
        if (mediaMatch[1].toUpperCase() === "IMAGE") {
          elements.push(<img key={`img-${partIdx}-${i}`} src={mediaMatch[2]} alt="Property photo" className="mt-2 mb-1 w-full max-w-[260px] rounded-xl border border-slate-700/50 object-cover" />)
        } else {
          elements.push(<video key={`vid-${partIdx}-${i}`} src={mediaMatch[2]} controls playsInline preload="metadata" className="mt-2 mb-1 w-full max-w-[260px] rounded-xl border border-slate-700/50" />)
        }
        if (after) elements.push(<span key={`media-after-${partIdx}-${i}`}>{" "}{renderInlineWithLinks(after, `media-after-${partIdx}-${i}`)}</span>)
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
        // The LLM emitted the agreement-code placeholder. Strip BOTH the
        // [GENERATE_CODE] and [GENERATE_CODE_URL] tokens from the line and
        // render a single AgreementCodeSticker — the sticker fetches the
        // real code from /api/accommodation/code-status. We keep any
        // surrounding text the LLM wrote ("Your code is …") so the message
        // still reads naturally.
        //
        // Handle markdown link syntax like [here]([GENERATE_CODE_URL]) by
        // removing the entire broken link structure.
        const stripped = line
          .replace(/\[([^\]]+)\]\(\[GENERATE_CODE_URL\]\)/g, "") // Remove [text]([GENERATE_CODE_URL])
          .replace(/\s*[—-]\s*\[GENERATE_CODE_URL\]/g, "")
          .replace(/\[GENERATE_CODE_URL\]/g, "")
          .replace(/\[GENERATE_CODE\]/g, "")
          .replace(/\s{2,}/g, " ")
          .replace(/[:;,]\s*$/g, "")
          .trim()
        if (stripped) {
          elements.push(
            <span key={`ln-${partIdx}-${i}-text`}>
              {renderInlineWithLinks(stripped, `ln-${partIdx}-${i}`)}
              {"\n"}
            </span>,
          )
        }
        // Only render ONE AgreementCodeSticker per message — the AI sometimes
        // outputs the placeholder multiple times (once with the code, once with
        // the URL link). We only need one sticker.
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
        if (i < lines.length - 1) {
          elements.push(<span key={`ln-${partIdx}-${i}-br`}>{"\n"}</span>)
        }
      } else {
        // Inline markdown link parsing. Keep the trailing newline so the
        // whitespace-pre-wrap container preserves line breaks between
        // bullet-style notes.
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
  let id = localStorage.getItem("tobixai_session")
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem("tobixai_session", id)
  }
  return id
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
  // liveListings mirrors the SSR snapshot but gets patched in real-time via Supabase subscription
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
  // Phase 2: true once a price is agreed and the human lister (agent) has joined this chat.
  const [agentPhase, setAgentPhase] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Keep a ref to selected listing so prepareSendMessagesRequest can access latest value
  const selectedListingRef = useRef<Accommodation | null>(null)
  selectedListingRef.current = selectedListing

  // useChat MUST be declared before any useEffect that references setMessages
  const { messages, sendMessage, setMessages, status, error: chatError } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/accommodation/negotiate",
      // prepareSendMessagesRequest is the ONLY correct way to pass dynamic data with DefaultChatTransport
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

  // Surface rate limit errors from useChat's error state
  useEffect(() => {
    if (!chatError) return
    const msg = String((chatError as { message?: string })?.message ?? chatError)
    if (msg.includes("429") || msg.toLowerCase().includes("limit")) {
      setRateLimitError(
        "You have reached today's chat limit (30 messages). Come back tomorrow or message the Tobix WhatsApp Agent Bot for help.",
      )
    }
  }, [chatError])

  // Real-time: patch rooms_available and is_available live when any accommodation row changes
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
            prev.map((a) =>
              a.id === updated.id
                ? { ...a, rooms_available: updated.rooms_available, is_available: updated.is_available }
                : a
            )
          )
          setSelectedListing((prev) =>
            prev && prev.id === updated.id
              ? { ...prev, rooms_available: updated.rooms_available, is_available: updated.is_available }
              : prev
          )
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  // Real-time: receive match notification messages injected into chat_histories by the server
  // Fires for user B (MATCH_PROPOSAL) who has chat open, and confirms for user A immediately after onFinish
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
              // Chat is open on this listing — patch messages live
              setMessages(row.messages as Parameters<typeof setMessages>[0])
            } else {
              // Chat is closed or on a different listing — check if there's a new match message
              const hasMatch = row.messages.some((m) => {
                if (!m || typeof m !== "object") return false
                const parts = (m as { parts?: unknown }).parts
                return Array.isArray(parts) && parts.some((p) =>
                  Boolean(p && typeof p === "object" && "text" in p && typeof p.text === "string" && (p.text.includes("[MATCH_FOUND") || p.text.includes("[MATCH_PROPOSAL")))
                )
              })
              if (hasMatch) {
                setHasAiNotification(true)
                // Re-poll the pending-match endpoint to show the banner
                fetch(`/api/accommodation/pending-match?sessionId=${sessionId}`)
                  .then((r) => r.json())
                  .then(({ match }) => { if (match) setPendingMatch(match) })
                  .catch(() => {})
              }
            }
          }
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [sessionId, setMessages])

  // Poll on mount for a pending match notification AND any un-acked admin-unmatch
  // notice (covers admin-initiated matches/unmatches that arrived while the user
  // was offline or had no chat open).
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
    // Re-poll every 30 seconds in case an admin matches/unmatches while the page is open
    const interval = setInterval(poll, 30_000)
    return () => clearInterval(interval)
  }, [sessionId])

  async function dismissUnmatchNotice() {
    if (!unmatchNotice) return
    const seekerId = unmatchNotice.seeker_id
    setUnmatchNotice(null) // optimistic
    try {
      await fetch("/api/accommodation/ack-notice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seekerId, sessionId }),
      })
    } catch (err) {
      console.error("[accommodation] ack-notice error:", err)
    }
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
    } catch {
      // ignore
    } finally {
      setPastSessionsLoading(false)
    }
  }

  async function loadChatHistory(listing: Accommodation) {
    setHistoryLoading(true)
    try {
      const res = await fetch(
        `/api/accommodation/history?sessionId=${sessionId}&accommodationId=${listing.id}`
      )
      if (res.ok) {
        const { messages: stored } = await res.json()
        if (stored && stored.length > 0) {
          setMessages(stored)
          return
        }
      }
    } catch {
      // no history, start fresh
    } finally {
      setHistoryLoading(false)
    }
    setMessages([])
  }

  async function openChat(listing: Accommodation) {
    setHasAiNotification(false)
    // Create/update the admin-visible profile before the email gate or history load.
    await ensureProfile()
    // Check if user has provided email - if not, show the gate first
    if (!hasStoredEmail()) {
      setPendingChatListing(listing)
      setShowEmailGate(true)
      return
    }
    
    // User has email, proceed with chat
    setSelectedListing(listing)
    setInputText("")
    setChatOpen(true)
    await loadChatHistory(listing)
    
    // Link this session to the user's profile and track AI conversation
    linkSessionToProfile(sessionId)
    trackAIConversation()
  }

  // Called when user completes email gate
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
  }

  // Detect Phase 2: once a code is minted (price agreed), the human lister has
  // joined and the student can chat with the agent directly. We reuse the
  // authoritative code-status endpoint and poll gently while the chat is open.
  useEffect(() => {
    if (!chatOpen || !selectedListing) return
    let cancelled = false
    const check = () => {
      fetchCodeStatus(sessionId, selectedListing.id).then((s) => {
        if (!cancelled) setAgentPhase(s.status === "ready")
      })
    }
    check()
    const id = setInterval(check, 8000)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [chatOpen, selectedListing, sessionId])

  function handleSend(text: string) {
    if (!text.trim() || isStreaming || !selectedListing) return
    setRateLimitError(null)
    sendMessage({ text })
    setInputText("")
  }

  const types = ["All", ...Array.from(new Set(liveListings.map((a) => a.type)))]
  const allAmenities = Array.from(new Set(liveListings.flatMap((a) => a.amenities ?? [])))
  const distanceOptions = ["All", "5 min walk", "10 min walk", "15 min walk", "20+ min walk"]

  // Listing counts per campus (drives the tab badges). Treat a missing
  // campus as "oye" so legacy rows still appear under the default tab.
  const campusCounts = CAMPUSES.reduce<Record<CampusId, number>>(
    (acc, c) => {
      acc[c.id] = liveListings.filter((a) => (a.campus ?? "oye") === c.id).length
      return acc
    },
    { oye: 0, ikole: 0 },
  )

  // Area chips for the currently selected campus.
  const areaOptions = ["All", ...(getCampus(campusFilter)?.areas ?? [])]

  // Calculate min/max prices for slider
  const allPrices = liveListings.flatMap((a) => [a.min_price, a.max_price]).filter(Boolean)
  const minAvailablePrice = Math.min(...allPrices, 0)
  const maxAvailablePrice = Math.max(...allPrices, 500000)

  const filtered = liveListings.filter((a) => {
    const matchSearch =
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.location.toLowerCase().includes(search.toLowerCase()) ||
      (a.area ?? "").toLowerCase().includes(search.toLowerCase())
    const matchCampus = (a.campus ?? "oye") === campusFilter
    const matchArea = areaFilter === "All" || a.area === areaFilter
    const matchType = typeFilter === "All" || a.type === typeFilter
    
    // Price filter - check if accommodation price range overlaps with selected range
    const matchPrice = 
      (a.min_price >= priceRange[0] && a.min_price <= priceRange[1]) ||
      (a.max_price >= priceRange[0] && a.max_price <= priceRange[1]) ||
      (a.min_price <= priceRange[0] && a.max_price >= priceRange[1])
    
    // Amenities filter - must have all selected amenities
    const matchAmenities = 
      selectedAmenities.length === 0 ||
      selectedAmenities.every((amenity) => a.amenities?.includes(amenity))
    
    // Distance filter (using distance_from_campus field if available)
    const matchDistance = distanceFilter === "All" || 
      (a as Accommodation & { distance_from_campus?: string }).distance_from_campus === distanceFilter
    
    return matchSearch && matchCampus && matchArea && matchType && matchPrice && matchAmenities && matchDistance
  })

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      {/* Email Gate Modal - shows when user tries to chat without email */}
      {showEmailGate && (
        <EmailGateModal
          context="ai_chat"
          accommodationName={pendingChatListing?.name}
          onComplete={handleEmailGateComplete}
          onSkip={() => {
            setShowEmailGate(false)
            setPendingChatListing(null)
          }}
        />
      )}

      {/* Hero */}
      <section className="relative pt-24 pb-12 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-cyan-950/20 to-transparent pointer-events-none" />
        <div className="max-w-4xl mx-auto relative text-center">
          <div className="inline-flex items-center gap-2 bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 text-xs font-medium px-3 py-1.5 rounded-full mb-5">
            <Home size={12} />
            FUOYE Student Accommodation
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-6xl text-balance">
            Find your home near <span className="text-primary">FUOYE</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
            Browse verified rooms and hostels across Oye-Ekiti. Find the right place, at the right price, with zero stress.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
            {['Verified listings', 'Direct landlord contact', 'Safe booking', 'Built for FUOYE students'].map((item) => (
              <span key={item} className="rounded-full border border-border bg-card px-3 py-2 shadow-sm">{item}</span>
            ))}
          </div>
        </div>
      </section>

      {/*
        Request-a-Hostel CTA
        --------------------
        This is the demand-signal entry point. The /accommodation/request
        form posts into the `accommodation_requests` table; the admin
        dashboard's "Room Requests" tab aggregates it so we know which
        hostels to onboard next. Placed BEFORE the conditional banners
        so it's always visible at the top of the page, not only when no
        match/notice is shown.

        Visual balance: the rest of the page uses cyan as the primary
        accent. We use amber here so the CTA has its own identity and
        doesn't fight the cyan listing cards below — but stays inside
        the existing 4-color budget (cyan, amber, slate-neutrals, white).
      */}
      <section className="max-w-5xl mx-auto px-4 mb-5">
        <Link
          href="/accommodation/request"
          className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent px-5 py-4 transition-all hover:border-amber-400/50 hover:from-amber-500/20"
          aria-label="Can&apos;t find what you want? Vote / request a hostel"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/30">
            <Megaphone size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-amber-400 font-semibold text-sm">Can&apos;t find what you want?</span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-300">
                Vote
              </span>
            </div>
            <p className="text-slate-300 text-xs leading-relaxed">
              Tell us what hostel, budget and area you need. We onboard the most-requested ones first.
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-amber-500/20 px-3 py-2 text-amber-200 text-xs font-semibold ring-1 ring-amber-500/30 transition-colors group-hover:bg-amber-500/30 group-hover:text-amber-100">
            <span className="hidden sm:inline">Request</span>
            <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
          </div>
        </Link>
      </section>

      {/* Unmatch Notice — shown once when admin undoes a previous match (e.g. cross-hostel) */}
      {unmatchNotice && (
        <section className="max-w-5xl mx-auto px-4 mb-4">
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 px-5 py-4">
            <div className="flex items-start gap-3">
              <Users size={18} className="text-amber-400 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-amber-400 font-semibold text-sm mb-1">You&apos;ve been placed back in the roommate finder</p>
                <p className="text-xs text-slate-300 leading-relaxed mb-2">
                  {unmatchNotice.reason}
                </p>
                {unmatchNotice.accommodation_name && (
                  <p className="text-xs text-slate-500">
                    Your listing: <span className="text-slate-300 font-medium">{unmatchNotice.accommodation_name}</span>
                  </p>
                )}
                <div className="mt-3">
                  <button
                    onClick={() => void dismissUnmatchNotice()}
                    className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-medium px-4 py-1.5 rounded-lg transition-colors"
                  >
                    Got it, dismiss
                  </button>
                </div>
              </div>
              <button
                onClick={() => void dismissUnmatchNotice()}
                className="text-slate-500 hover:text-slate-300 shrink-0"
                aria-label="Dismiss notice"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Pending Match Banner — shown when admin matches this session outside the chat */}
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
                  {pendingMatch.partner_faculty && <span>Faculty: <span className="text-white font-medium">{pendingMatch.partner_faculty}</span></span>}
                  {pendingMatch.partner_tribe && <span>Tribe: <span className="text-white font-medium">{pendingMatch.partner_tribe}</span></span>}
                  {pendingMatch.partner_religion && <span>Religion: <span className="text-white font-medium">{pendingMatch.partner_religion}</span></span>}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={async () => {
                      const res = await fetch("/api/accommodation/roommate-consent", {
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
                      const json = await res.json()
                      if (json.outcome === "both_agreed" || json.outcome === "waiting" || json.outcome === "agreed") {
                        setPendingMatch(null)
                      }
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
                    className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-medium px-4 py-1.5 rounded-lg transition-colors"
                  >
                    Decline
                  </button>
                  <button
                    onClick={async () => {
                      // Open the chat for the matched accommodation and load history
                      const listing = liveListings.find((l) => l.id === pendingMatch.accommodation_id)
                      if (listing) {
                        await openChat(listing)
                      }
                    }}
                    className="text-slate-400 hover:text-slate-200 text-xs underline underline-offset-2 transition-colors"
                  >
                    View in chat
                  </button>
                </div>
              </div>
              <button onClick={() => setPendingMatch(null)} className="text-slate-500 hover:text-slate-300 shrink-0">
                <X size={14} />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Campus tabs + area chips */}
      <section className="max-w-5xl mx-auto px-4 mb-5">
        {/* Campus tabs */}
        <div
          role="tablist"
          aria-label="Choose FUOYE campus"
          className="inline-flex w-full sm:w-auto rounded-xl border border-slate-700/60 bg-slate-900/60 p-1"
        >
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
                  active
                    ? "bg-cyan-400 text-[#080d17]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {c.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? "bg-[#080d17]/20 text-[#080d17]" : "bg-slate-700/60 text-slate-300"
                  }`}
                >
                  {campusCounts[c.id]}
                </span>
              </button>
            )
          })}
        </div>

        {/* Area chips for the selected campus */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <MapPin size={12} /> Area:
          </span>
          {areaOptions.map((area) => {
            const active = areaFilter === area
            return (
              <button
                key={area}
                onClick={() => setAreaFilter(area)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-300"
                    : "border-slate-700/60 bg-slate-900/40 text-slate-400 hover:text-white hover:border-slate-600"
                }`}
              >
                {area}
              </button>
            )
          })}
        </div>

        {campusCounts[campusFilter] === 0 && (
          <p className="mt-3 text-xs text-slate-500 leading-relaxed">
            No listings on {getCampus(campusFilter)?.label} yet — check the other campus, or{" "}
            <Link href="/accommodation/request" className="text-cyan-400 underline decoration-dotted">
              request a hostel here
            </Link>
            .
          </p>
        )}
      </section>

      {/* Search & Filter */}
      <section className="max-w-5xl mx-auto px-4 mb-8">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
  <input
  id="accommodation-search"
  type="text"
  value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, area or location..."
              className="w-full rounded-xl border border-border bg-card px-4 py-2.5 pl-10 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="relative">
            <Filter size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-900/60 border border-slate-700/60 text-white rounded-xl pl-10 pr-8 py-2.5 text-sm focus:outline-none focus:border-cyan-400/50 appearance-none cursor-pointer"
            >
              {types.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setShowAdvancedFilters((o) => !o)}
            className={`flex items-center gap-2 border rounded-xl px-4 py-2.5 text-sm transition-colors shrink-0 ${
              showAdvancedFilters || selectedAmenities.length > 0 || priceRange[0] > 0 || priceRange[1] < maxAvailablePrice || distanceFilter !== "All"
                ? "bg-cyan-500/10 border-cyan-400/40 text-cyan-400"
                : "bg-slate-900/60 border-slate-700/60 text-slate-300 hover:border-cyan-400/40"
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
          <button
            onClick={() => {
              setHistoryPanelOpen((o) => !o)
              if (!historyPanelOpen) loadPastSessions()
            }}
            className="flex items-center gap-2 bg-slate-900/60 border border-slate-700/60 hover:border-cyan-400/40 text-slate-300 rounded-xl px-4 py-2.5 text-sm transition-colors shrink-0"
          >
            <History size={15} />
            My Chats
          </button>
        </div>

        {/* Advanced Filters Panel */}
        {showAdvancedFilters && (
          <div className="mt-4 bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5 space-y-5">
            {/* Price Range */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-white font-medium text-sm">Price Range</label>
                <span className="text-cyan-400 text-xs font-medium">
                  ₦{priceRange[0].toLocaleString()} — ₦{priceRange[1].toLocaleString()}
                </span>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <label className="text-slate-500 text-[10px] uppercase tracking-wide mb-1 block">Min</label>
                    <input
                      type="range"
                      min={minAvailablePrice}
                      max={maxAvailablePrice}
                      step={10000}
                      value={priceRange[0]}
                      onChange={(e) => setPriceRange([Number(e.target.value), priceRange[1]])}
                      className="w-full h-1.5 bg-slate-700 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400 [&::-webkit-slider-thumb]:cursor-pointer"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-slate-500 text-[10px] uppercase tracking-wide mb-1 block">Max</label>
                    <input
                      type="range"
                      min={minAvailablePrice}
                      max={maxAvailablePrice}
                      step={10000}
                      value={priceRange[1]}
                      onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                      className="w-full h-1.5 bg-slate-700 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400 [&::-webkit-slider-thumb]:cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Amenities */}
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
                          setSelectedAmenities((prev) =>
                            isSelected
                              ? prev.filter((a) => a !== amenity)
                              : [...prev, amenity]
                          )
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          isSelected
                            ? "bg-cyan-500/20 border border-cyan-400/40 text-cyan-300"
                            : "bg-white/5 border border-white/10 text-slate-400 hover:border-white/20"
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

            {/* Distance from Campus */}
            <div>
              <label className="text-white font-medium text-sm mb-3 block">Distance from Campus</label>
              <div className="flex flex-wrap gap-2">
                {distanceOptions.map((option) => (
                  <button
                    key={option}
                    onClick={() => setDistanceFilter(option)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      distanceFilter === option
                        ? "bg-cyan-500/20 border border-cyan-400/40 text-cyan-300"
                        : "bg-white/5 border border-white/10 text-slate-400 hover:border-white/20"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {/* Clear Filters */}
            {(selectedAmenities.length > 0 || priceRange[0] > 0 || priceRange[1] < maxAvailablePrice || distanceFilter !== "All") && (
              <button
                onClick={() => {
                  setPriceRange([0, maxAvailablePrice])
                  setSelectedAmenities([])
                  setDistanceFilter("All")
                }}
                className="text-xs text-slate-400 hover:text-white underline underline-offset-2 transition-colors"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}

        {/* Past sessions panel — shows last 7 days of chats for this device */}
        {historyPanelOpen && (
          <div className="mt-4 bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-white font-semibold text-sm">Your Recent Chats</h3>
                <p className="text-slate-500 text-xs mt-0.5">Saved for 7 days on this device</p>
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
              <p className="text-slate-500 text-sm text-center py-6">No recent chats found.</p>
            ) : (
              <div className="space-y-2">
                {pastSessions.map((s) => {
                  const msgCount = Array.isArray(s.messages) ? s.messages.length : 0
                  const listing = liveListings.find((a) => a.id === s.accommodation_id)
                  return (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 bg-slate-800/60 rounded-xl px-4 py-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{s.accommodation_name}</p>
                        <p className="text-slate-500 text-xs">
                          {msgCount} message{msgCount !== 1 ? "s" : ""} ·{" "}
                          {new Date(s.updated_at).toLocaleDateString()}
                        </p>
                      </div>
                      {listing && (
                        <button
                          onClick={() => {
                            setHistoryPanelOpen(false)
                            openChat(listing)
                          }}
                          className="flex items-center gap-1.5 text-xs bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg transition-colors shrink-0"
                        >
                          <MessageCircle size={12} />
                          Resume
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

      {/* In-App Ad */}
      <section className="max-w-5xl mx-auto px-4 mb-6">
        <IkehAdBanner variant="card" target="accommodation" adIndex={0} dismissKey="accom-card-ad" />
      </section>

      <section className="mx-auto mb-6 max-w-5xl px-4"><IkehAdBanner variant="short" target="accommodation" adIndex={1} dismissKey="accom-short-ad" /></section>

  {/* Pinned "Tell us what you need" CTA — sits above the listings on
          every load so it converts students whose budget/area isn't met
          by the current set, without forcing them to scroll to the empty
          state. The dedicated /accommodation/request page collects all
          the demand-signal fields. */}
      <section className="max-w-5xl mx-auto px-4 mb-5">
        <Link
          href="/accommodation/request"
          className="group flex items-center gap-3 rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/5 to-slate-900/60 px-4 py-3.5 hover:border-cyan-400/50 transition-colors"
        >
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-300 shrink-0">
            <MapPin size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white leading-tight">
              Don&apos;t see what you need?
            </p>
            <p className="text-xs text-slate-400 leading-relaxed mt-0.5">
              Tell us your budget &amp; area — we&apos;ll match you when something fits.
            </p>
          </div>
          <span className="text-xs font-medium text-cyan-300 group-hover:text-cyan-200 hidden sm:inline">
            Request a room →
          </span>
          <span className="text-cyan-300 sm:hidden">→</span>
        </Link>
      </section>

      {/* Listings */}
      <section className="max-w-5xl mx-auto px-4 pb-24">
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Home size={40} className="mx-auto mb-3 opacity-30 text-slate-500" />
            <p className="text-sm mb-1 text-slate-300 font-medium">
              {liveListings.length === 0
                ? "No listings available yet."
                : "No listings match your filters."}
            </p>
            <p className="text-xs mb-6 text-slate-500 max-w-sm mx-auto leading-relaxed">
              Tell us what you&apos;re looking for and Tobix will hunt down a hostel
              that matches your budget and area.
            </p>
            <Link
              href="/accommodation/request"
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-semibold px-4 py-2.5 transition-colors"
            >
              <MapPin size={13} />
              Request a room
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((listing) => (
              <div
                key={listing.id}
                className="bg-card border border-border hover:border-primary/40 rounded-2xl overflow-hidden shadow-sm transition-all duration-300"
              >
                <div className="h-40 bg-gradient-to-br from-slate-800 to-slate-900 relative overflow-hidden">
                  {listing.image_url ? (
                    <img
                      src={listing.image_url}
                      alt={listing.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Home size={40} className="text-slate-700" />
                    </div>
                  )}
                  <div className="absolute top-3 right-3">
                    <span className="bg-slate-900/80 border border-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-full">
                      {listing.type}
                    </span>
                  </div>
                  <div className="absolute top-3 left-3">
                    {listing.rooms_available === 0 ? (
                      <span className="bg-red-500/90 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                        FULL
                      </span>
                    ) : (
                      <span className="bg-cyan-500/90 text-slate-900 text-xs font-bold px-2.5 py-1 rounded-full">
                        {listing.rooms_available} room{listing.rooms_available !== 1 ? "s" : ""} left
                      </span>
                    )}
                  </div>
                  {/* Media count indicator bottom-right of image */}
                  {((listing.image_urls && listing.image_urls.length > 0) || listing.video_url) && (
                    <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
                      {listing.image_urls && listing.image_urls.length > 0 && (
                        <span className="flex items-center gap-1 bg-black/70 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
                          <Images size={11} />
                          {listing.image_urls.length}
                        </span>
                      )}
                      {listing.video_url && (
                        <span className="flex items-center gap-1 bg-black/70 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
                          <Video size={11} />
                          Video
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="p-5">
                  <h2 className="font-bold text-card-foreground text-base mb-1">{listing.name}</h2>
                  <div className="flex items-center flex-wrap gap-1.5 text-slate-400 text-xs mb-3">
                    <MapPin size={12} />
                    {listing.location}
                    {listing.area && (
                      <span className="rounded-full bg-cyan-400/10 text-cyan-300 px-2 py-0.5 text-[10px] font-medium">
                        {listing.area}
                      </span>
                    )}
                  </div>

                  {listing.high_transport && (
                    <div className="flex items-start gap-1.5 mb-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-2.5 py-1.5">
                      <Bus size={13} className="text-amber-400 mt-0.5 shrink-0" />
                      <p className="text-amber-300/90 text-[11px] leading-snug">
                        Cheaper rent, but further out — budget extra for daily transport to campus.
                      </p>
                    </div>
                  )}

                  <div className="flex items-baseline gap-1 mb-3">
                    <span className="text-cyan-400 font-bold text-lg">
                      &#8358;{listing.min_price.toLocaleString()}
                    </span>
                    <span className="text-slate-500 text-xs">
                      {" "}
                      – &#8358;{listing.max_price.toLocaleString()} / year
                    </span>
                  </div>

                  {listing.description && (
                    <p className="text-slate-400 text-xs leading-relaxed mb-3 line-clamp-2">
                      {listing.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {listing.amenities?.map((a) => (
                      <span
                        key={a}
                        className="flex items-center gap-1 bg-slate-800/80 text-slate-300 text-xs px-2 py-1 rounded-lg"
                      >
                        {amenityIcons[a] ?? null}
                        {a}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={() => openChat(listing)}
                    className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-bold text-sm py-2.5 rounded-xl transition-colors"
                  >
  <span className="relative"><MessageCircle size={15} />{hasAiNotification && <span className="absolute -right-2 -top-2 h-2.5 w-2.5 rounded-full bg-rose-400 ring-2 ring-cyan-500 animate-pulse" aria-label="New TobixAI message" />}</span>
  Negotiate with TobixAI
                  </button>

                  {/* Media hint */}
                  {((listing.image_urls && listing.image_urls.length > 0) || listing.video_url) && (
                    <p className="flex items-center justify-center gap-1.5 text-slate-500 text-xs mt-2.5">
                      {listing.image_urls && listing.image_urls.length > 0 && <Images size={11} className="text-cyan-500/70" />}
                      {listing.video_url && <Video size={11} className="text-cyan-500/70" />}
                      Ask TobixAI to see{" "}
                      {listing.image_urls && listing.image_urls.length > 0 ? `${listing.image_urls.length} photo${listing.image_urls.length !== 1 ? "s" : ""}` : ""}
                      {listing.image_urls && listing.image_urls.length > 0 && listing.video_url ? " & " : ""}
                      {listing.video_url ? "video" : ""}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-center text-slate-600 text-xs mt-10">
          Are you a landlord or agent near FUOYE?{" "}
          <Link href="/list-hostel" className="text-cyan-400 hover:underline">
            Apply to list your property and earn
          </Link>
        </p>
      </section>

      {/* AI Chat Modal */}
      {chatOpen && selectedListing && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className="w-full max-w-lg bg-[#0e1420] border border-slate-700/60 rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            style={{ height: "580px" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50 bg-slate-900/60">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center">
                  <Bot size={18} className="text-cyan-400" />
                </div>
                <div>
                  <p className="font-semibold text-white text-sm">TobixAI</p>
                  <p className="text-slate-500 text-xs">Powered by Tobix Tech</p>
                </div>
              </div>
              <button
                onClick={closeChat}
                className="text-slate-400 hover:text-white transition-colors p-1"
              >
                <X size={18} />
              </button>
            </div>

            {/* Listing tag */}
            <div className="px-5 py-2.5 bg-cyan-400/5 border-b border-cyan-400/10 flex items-center gap-2 flex-wrap">
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 animate-pulse" />
              <span className="text-xs text-cyan-300 font-medium">{selectedListing.name}</span>
              <span className="text-slate-600 text-xs">|</span>
              <span className="text-xs text-slate-400">
                &#8358;{selectedListing.min_price.toLocaleString()} – &#8358;
                {selectedListing.max_price.toLocaleString()}
              </span>
              <span className="text-slate-600 text-xs">|</span>
              <span className="text-xs text-slate-400">{selectedListing.type}</span>
              {agentPhase ? (
                <span className="ml-auto flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Agent joined
                </span>
              ) : (
                messages.length > 0 && (
                  <span className="ml-auto flex items-center gap-1 text-slate-500 text-xs">
                    <History size={11} />
                    History loaded
                  </span>
                )
              )}
            </div>

            {/* Phase 2: agent has joined — direct student↔lister chat with /ai command */}
            {agentPhase && selectedListing && (
              <ListerChatView sessionId={sessionId} accommodationId={selectedListing.id} />
            )}

            {/* Messages (AI negotiation — Phase 1) */}
            <div className={`flex-1 overflow-y-auto px-5 py-4 space-y-3 ${agentPhase ? "hidden" : ""}`}>
              {historyLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce [animation-delay:300ms]" />
                  </div>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center gap-3 px-4">
                  <div className="w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-400/20 flex items-center justify-center">
                    <Bot size={22} className="text-cyan-400" />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">Hi, I am TobixAI!</p>
                    <p className="text-slate-400 text-xs mt-1 max-w-xs leading-relaxed">
                      I can help you negotiate the best price for{" "}
                      <span className="text-cyan-400">{selectedListing.name}</span>. Make an offer
                      or ask me anything about this place.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center mt-1">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => handleSend(s)}
                        className="text-xs bg-slate-800/80 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-full border border-slate-700/60 transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m) => {
                  const text =
                    m.parts
                      ?.filter((p): p is { type: "text"; text: string } => p.type === "text")
                      .map((p) => p.text)
                      .join("") ?? ""

                  // User-side [VERIFICATION_IMAGE_RECEIVED: url] → render as
                  // a small thumbnail chip instead of the raw tag. Any text
                  // the user typed alongside the tag is preserved.
                  const verifyReceived = text.match(/\[VERIFICATION_IMAGE_RECEIVED:\s*(https?:\/\/[^\]]+)\]/)
                  const userBubbleContent =
                    m.role === "user" && verifyReceived ? (
                      <div className="flex flex-col gap-1.5">
                        {text.replace(verifyReceived[0], "").trim() && (
                          <span>{text.replace(verifyReceived[0], "").trim()}</span>
                        )}
                        <VerificationReceivedChip url={verifyReceived[1]} />
                      </div>
                    ) : null

                  return (
                    <div
                      key={m.id}
                      className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {m.role === "assistant" && (
                        <div className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center mr-2 mt-1 shrink-0">
                          <Bot size={12} className="text-cyan-400" />
                        </div>
                      )}
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap flex flex-col ${
                          m.role === "user"
                            ? "bg-cyan-500 text-slate-900 font-medium rounded-br-sm"
                            : "bg-slate-800/80 text-slate-200 rounded-bl-sm border border-slate-700/50"
                        }`}
                      >
                        {m.role === "assistant"
                          ? renderMessageContent(
                              text,
                              sessionId,
                              selectedListing?.id ?? "",
                              (url) => sendMessage({ text: `[VERIFICATION_IMAGE_RECEIVED: ${url}]` }),
                            )
                          : userBubbleContent ?? text}
                      </div>
                    </div>
                  )
                })
              )}

              {isStreaming && (
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center shrink-0">
                    <Bot size={12} className="text-cyan-400" />
                  </div>
                  <div className="bg-slate-800/80 border border-slate-700/50 rounded-2xl rounded-bl-sm px-4 py-3">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:0ms]" />
                      <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:150ms]" />
                      <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:300ms]" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Rate limit banner */}
            {rateLimitError && !agentPhase && (
              <div className="mx-4 mb-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 flex items-start gap-2">
                <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                <p className="text-amber-200 text-xs leading-relaxed">{rateLimitError}</p>
              </div>
            )}

            {/* Input (Phase 1 — hidden once the agent joins; Phase 2 has its own input) */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSend(inputText)
              }}
              className={`px-4 py-3 border-t border-slate-700/50 flex gap-2 ${agentPhase ? "hidden" : ""}`}
            >
              <input
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Make an offer or ask a question..."
                disabled={isStreaming || historyLoading}
                className="flex-1 bg-slate-800/60 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-400/50 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isStreaming || !inputText.trim() || historyLoading}
                className="bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-900 p-2.5 rounded-xl transition-colors"
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
