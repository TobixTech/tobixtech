"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { X, ArrowRight, Sparkles, Code2 } from "lucide-react"

const FALLBACK_AD_IMAGE = "/placeholder.svg"

interface DbAd {
  id: string
  title: string
  subtitle: string
  cta_text: string
  cta_link: string
  image_url: string
  badge_text: string
  variant: "card" | "banner" | "short" | "large" | "interstitial" | "floating"
  placement: string
  frequency: number
  interstitial_delay_seconds: number
  max_impressions_per_session: number
  is_active: boolean
  priority: number
  page_target: string
}

// Accent colour cycling for DB ads that have no stored accent
const ACCENTS = [
  { accent: "from-cyan-500 to-sky-500", border: "border-cyan-400/30", glow: "bg-cyan-500/10" },
  { accent: "from-sky-500 to-teal-500", border: "border-sky-400/30", glow: "bg-sky-500/10" },
  { accent: "from-teal-500 to-cyan-500", border: "border-teal-400/30", glow: "bg-teal-500/10" },
]

interface Props {
  /** Which format to render. */
  variant?: "banner" | "card" | "short" | "large" | "interstitial" | "floating"
  /** Page/placement target used by the admin controls. */
  target?: string
  /** Fallback index when no DB ad is found (0-based). */
  adIndex?: number
  /** Unique key for session-dismiss storage. */
  dismissKey?: string
}

export default function IkehAdBanner({ variant = "banner", target = "all", adIndex = 0, dismissKey }: Props) {
  const [ad, setAd] = useState<DbAd | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [visible, setVisible] = useState(false)
  const storageKey = dismissKey ?? `ad-dismissed-${target}-${variant}-${adIndex}`
  const impressionKey = `ad-impressions-${target}-${variant}`

  useEffect(() => {
    // Don't fetch if already dismissed this session
    if (sessionStorage.getItem(storageKey) === "1") {
      setDismissed(true)
      return
    }

    fetch(`/api/ads?target=${encodeURIComponent(target)}&variant=${encodeURIComponent(variant)}&_t=${Date.now()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then(({ ads: data }: { ads: DbAd[] }) => {
        if (!data || data.length === 0) return
        // prefer exact variant match, fall back to any active ad
        const exactMatch = data.filter((d) => d.variant === variant)
        const pool = exactMatch.length > 0 ? exactMatch : data
        const picked = pool[adIndex % pool.length]
        // A frequency of 1 means every trigger; 3 means every third trigger.
        if (picked.frequency > 0 && adIndex % picked.frequency !== 0) {
          setDismissed(true)
          return
        }
        const shown = Number(sessionStorage.getItem(impressionKey) ?? "0")
        if (picked.max_impressions_per_session > 0 && shown >= picked.max_impressions_per_session) {
          setDismissed(true)
          return
        }
        sessionStorage.setItem(impressionKey, String(shown + 1))
        setAd(picked)
        const delay = variant === "interstitial" ? Math.max(0, picked.interstitial_delay_seconds ?? 0) * 1000 : 400
        const t = setTimeout(() => setVisible(true), delay)
        return () => clearTimeout(t)
      })
      .catch(() => {/* no ads — stay hidden */})
  }, [variant, target, adIndex, storageKey])

  function dismiss() {
    setVisible(false)
    setTimeout(() => {
      setDismissed(true)
      sessionStorage.setItem(storageKey, "1")
    }, 300)
  }

  if (dismissed || !ad) return null

  const colors = ACCENTS[ad.priority % ACCENTS.length] ?? ACCENTS[0]
  // Ads must use the creative uploaded for that ad. Never substitute the site owner's photo.
  const photo = typeof ad.image_url === "string" && ad.image_url.trim().length > 0
    ? ad.image_url.trim()
    : FALLBACK_AD_IMAGE

  // ── INTERSTITIAL variant ──────────────────────────────────────────
  if (variant === "interstitial") {
    return (
      <div className={`fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm transition-opacity duration-500 ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`} role="dialog" aria-label="Sponsored message">
        <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-cyan-400/20 bg-slate-950 shadow-2xl shadow-black/60">
          <button onClick={dismiss} aria-label="Close ad" className="absolute right-3 top-3 z-10 rounded-full bg-black/50 p-2 text-slate-400 hover:text-white"><X size={16} /></button>
          <div className="relative h-40 w-full sm:h-56">
            <Image src={photo} alt={ad.title} fill className="object-cover" sizes="(max-width: 640px) 100vw, 512px" unoptimized />
          </div>
          <div className="space-y-3 p-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-400">Sponsored</span>
            <h2 className="text-xl font-bold text-white text-balance">{ad.title}</h2>
            <p className="text-sm leading-relaxed text-slate-400">{ad.subtitle}</p>
            <Link href={ad.cta_link} className={`flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r ${colors.accent} py-3 text-sm font-bold text-slate-950`}>{ad.cta_text} <ArrowRight size={14} /></Link>
          </div>
        </div>
      </div>
    )
  }

  // ── FLOATING variant ──────────────────────────────────────────────
  if (variant === "floating") {
    return (
      <div
        className={`fixed bottom-6 right-4 z-50 w-[320px] transition-all duration-500 ${
          visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6 pointer-events-none"
        }`}
      >
        <div
          className={`relative bg-[#0c1525] border ${colors.border} rounded-2xl shadow-2xl shadow-black/50 overflow-hidden`}
        >
          {/* Glow */}
          <div className={`absolute inset-0 ${colors.glow} pointer-events-none`} />

          {/* Header */}
          <div className="relative flex items-center gap-3 p-4 border-b border-white/5">
            <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-cyan-400/40 shrink-0">
              <Image
                src={photo}
                alt="Ikeh Dominion — Founder, Tobix Technology"
                fill
                className="object-cover object-top"
                sizes="40px"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-bold leading-tight">Ikeh Dominion</p>
              <p className="text-slate-400 text-[10px]">Founder, Tobix Technology</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className={`text-[10px] font-semibold bg-gradient-to-r ${colors.accent} text-transparent bg-clip-text`}
              >
                Ad
              </span>
              <button
                onClick={dismiss}
                aria-label="Close ad"
                className="text-slate-500 hover:text-white transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="relative p-4 space-y-3">
            {ad.badge_text && (
              <div
                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gradient-to-r ${colors.accent} text-white`}
              >
                <Sparkles size={9} />
                {ad.badge_text}
              </div>
            )}
            <p className="text-white text-sm font-bold leading-tight text-pretty">{ad.title}</p>
            <p className="text-slate-400 text-xs leading-relaxed">{ad.subtitle}</p>
            <Link
              href={ad.cta_link}
              className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-xs font-bold text-[#080d17] bg-gradient-to-r ${colors.accent} hover:opacity-90 transition-opacity`}
            >
              {ad.cta_text} <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // ── CARD variant ──────────────────────────────────────────────────
  if (variant === "card") {
    return (
      <div
        className={`relative bg-[#0c1525] border ${colors.border} rounded-2xl overflow-hidden transition-all duration-500 ${
          visible ? "opacity-100 scale-100" : "opacity-0 scale-95"
        }`}
      >
        <div className={`absolute inset-0 ${colors.glow} pointer-events-none`} />

        <button
          onClick={dismiss}
          aria-label="Close ad"
          className="absolute top-3 right-3 z-10 text-slate-500 hover:text-white bg-black/30 rounded-full p-1 transition-colors"
        >
          <X size={12} />
        </button>

        <div className="relative p-5 flex gap-4 items-start">
          {/* Photo */}
          <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-cyan-400/20 shrink-0">
            <Image
              src={photo}
              alt="Ikeh Dominion"
              fill
              className="object-cover object-top"
              sizes="56px"
            />
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-white text-xs font-bold">Ikeh Dominion</span>
              <span className="text-[10px] text-slate-500">·</span>
              <span
                className={`text-[10px] font-semibold bg-gradient-to-r ${colors.accent} text-transparent bg-clip-text`}
              >
                Sponsored
              </span>
            </div>
            <p className="text-white text-sm font-bold leading-tight">{ad.title}</p>
            <p className="text-slate-400 text-xs leading-relaxed line-clamp-2">{ad.subtitle}</p>
            <Link
              href={ad.cta_link}
              className={`inline-flex items-center gap-1.5 text-xs font-bold py-1.5 px-3.5 rounded-lg text-[#080d17] bg-gradient-to-r ${colors.accent} hover:opacity-90 transition-opacity`}
            >
              {ad.cta_text} <ArrowRight size={11} />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // ── SHORT/LARGE/BANNER variants ───────────────────────────────────
  if (variant === "short" || variant === "large") {
    return (
      <div className={`relative mx-auto w-full max-w-5xl overflow-hidden border-y border-cyan-400/15 bg-slate-950/80 transition-all duration-500 ${visible ? "opacity-100" : "opacity-0 max-h-0"}`}>
        <div className={`h-1 bg-gradient-to-r ${colors.accent}`} />
        <div className={`flex items-center gap-4 px-4 ${variant === "large" ? "py-8" : "py-3"}`}>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white sm:text-sm">{ad.title}</p>
            <p className={`${variant === "large" ? "mt-2 text-sm" : "hidden sm:block text-xs"} text-slate-400`}>{ad.subtitle}</p>
          </div>
          <Link href={ad.cta_link} className={`shrink-0 rounded-lg bg-gradient-to-r ${colors.accent} px-3 py-2 text-xs font-bold text-slate-950`}>{ad.cta_text} <ArrowRight size={11} className="inline" /></Link>
          <button onClick={dismiss} aria-label="Close ad" className="text-slate-500 hover:text-white"><X size={15} /></button>
        </div>
      </div>
    )
  }

  // ── BANNER variant (default) ───────────────────────────────────────
  return (
    <div
      className={`relative overflow-hidden transition-all duration-500 ${
        visible ? "opacity-100 max-h-40" : "opacity-0 max-h-0"
      }`}
    >
      <div className="relative bg-gradient-to-r from-[#0c1525] via-[#0a1520] to-[#0c1525] border-y border-cyan-400/15">
        {/* Accent line */}
        <div className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${colors.accent}`} />

        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
          {/* Photo */}
          <div className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-cyan-400/30 shrink-0 hidden sm:block">
            <Image
              src={photo}
              alt="Ikeh Dominion"
              fill
              className="object-cover object-top"
              sizes="36px"
            />
          </div>

          {/* Badge + text */}
          <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
            {ad.badge_text && (
              <div
                className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r ${colors.accent} text-white shrink-0`}
              >
                <Code2 size={9} />
                {ad.badge_text}
              </div>
            )}
            <p className="text-white text-xs font-bold shrink-0">{ad.title}</p>
            <p className="text-slate-400 text-xs hidden md:block truncate">{ad.subtitle}</p>
          </div>

          {/* CTA */}
          <Link
            href={ad.cta_link}
            className={`shrink-0 flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-lg text-[#080d17] bg-gradient-to-r ${colors.accent} hover:opacity-90 transition-opacity`}
          >
            {ad.cta_text} <ArrowRight size={11} />
          </Link>

          {/* Dismiss */}
          <button
            onClick={dismiss}
            aria-label="Close"
            className="text-slate-500 hover:text-white transition-colors shrink-0"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}
