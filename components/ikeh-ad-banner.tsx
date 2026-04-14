"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { X, ArrowRight, Sparkles, Code2 } from "lucide-react"

const IKEH_PHOTO =
  "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg"

const ADS = [
  {
    id: "courses-ad",
    badge: "Learn with Ikeh",
    headline: "Master Web Dev & Digital Ads",
    sub: "React, Next.js, Google Ads, Meta Ads, TikTok Ads — practical courses from a FUOYE Software Engineering student.",
    cta: "Browse Courses",
    href: "/courses",
    accent: "from-cyan-500 to-sky-500",
    borderAccent: "border-cyan-400/30",
    glowColor: "bg-cyan-500/10",
  },
  {
    id: "accom-ad",
    badge: "FUOYE Students",
    headline: "Find Accommodation Near FUOYE",
    sub: "Browse verified rooms with real prices. Negotiate directly using TobixAI — built by a student, for students.",
    cta: "Find a Room",
    href: "/accommodation",
    accent: "from-sky-500 to-teal-500",
    borderAccent: "border-sky-400/30",
    glowColor: "bg-sky-500/10",
  },
  {
    id: "jamb-ad",
    badge: "2025/2026 Admission",
    headline: "FUOYE Cut-off Marks & JAMB Guide",
    sub: "All departments, real cut-off marks, and a step-by-step guide to getting into Federal University Oye-Ekiti.",
    cta: "Check Cut-offs",
    href: "/admission",
    accent: "from-teal-500 to-cyan-500",
    borderAccent: "border-teal-400/30",
    glowColor: "bg-teal-500/10",
  },
]

interface Props {
  variant?: "banner" | "card" | "floating"
  adIndex?: number
  dismissKey?: string
}

export default function IkehAdBanner({ variant = "banner", adIndex = 0, dismissKey }: Props) {
  const ad = ADS[adIndex % ADS.length]
  const storageKey = dismissKey ?? `ad-dismissed-${ad.id}`
  const [dismissed, setDismissed] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const wasDismissed = sessionStorage.getItem(storageKey) === "1"
    if (!wasDismissed) {
      // Small delay so it animates in
      const t = setTimeout(() => setVisible(true), 400)
      return () => clearTimeout(t)
    }
    setDismissed(true)
  }, [storageKey])

  function dismiss() {
    setVisible(false)
    setTimeout(() => {
      setDismissed(true)
      sessionStorage.setItem(storageKey, "1")
    }, 300)
  }

  if (dismissed) return null

  // ── FLOATING variant ──────────────────────────────────────────────
  if (variant === "floating") {
    return (
      <div
        className={`fixed bottom-6 right-4 z-50 w-[320px] transition-all duration-500 ${
          visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6 pointer-events-none"
        }`}
      >
        <div className={`relative bg-[#0c1525] border ${ad.borderAccent} rounded-2xl shadow-2xl shadow-black/50 overflow-hidden`}>
          {/* Glow */}
          <div className={`absolute top-0 left-0 w-full h-full ${ad.glowColor} pointer-events-none`} />

          {/* Header */}
          <div className="relative flex items-center gap-3 p-4 border-b border-white/5">
            <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-cyan-400/40 shrink-0">
              <Image
                src={IKEH_PHOTO}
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
              <span className={`text-[10px] font-semibold bg-gradient-to-r ${ad.accent} text-transparent bg-clip-text`}>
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
            <div className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gradient-to-r ${ad.accent} text-white`}>
              <Sparkles size={9} />
              {ad.badge}
            </div>
            <p className="text-white text-sm font-bold leading-tight text-pretty">{ad.headline}</p>
            <p className="text-slate-400 text-xs leading-relaxed">{ad.sub}</p>
            <Link
              href={ad.href}
              className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-xs font-bold text-[#080d17] bg-gradient-to-r ${ad.accent} hover:opacity-90 transition-opacity`}
            >
              {ad.cta} <ArrowRight size={12} />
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
        className={`relative bg-[#0c1525] border ${ad.borderAccent} rounded-2xl overflow-hidden transition-all duration-500 ${
          visible ? "opacity-100 scale-100" : "opacity-0 scale-95"
        }`}
      >
        <div className={`absolute inset-0 ${ad.glowColor} pointer-events-none`} />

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
              src={IKEH_PHOTO}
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
              <span className={`text-[10px] font-semibold bg-gradient-to-r ${ad.accent} text-transparent bg-clip-text`}>
                Sponsored
              </span>
            </div>
            <p className="text-white text-sm font-bold leading-tight">{ad.headline}</p>
            <p className="text-slate-400 text-xs leading-relaxed line-clamp-2">{ad.sub}</p>
            <Link
              href={ad.href}
              className={`inline-flex items-center gap-1.5 text-xs font-bold py-1.5 px-3.5 rounded-lg text-[#080d17] bg-gradient-to-r ${ad.accent} hover:opacity-90 transition-opacity`}
            >
              {ad.cta} <ArrowRight size={11} />
            </Link>
          </div>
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
      <div className={`relative bg-gradient-to-r from-[#0c1525] via-[#0a1520] to-[#0c1525] border-y border-cyan-400/15`}>
        {/* Accent line */}
        <div className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${ad.accent}`} />

        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
          {/* Photo */}
          <div className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-cyan-400/30 shrink-0 hidden sm:block">
            <Image
              src={IKEH_PHOTO}
              alt="Ikeh Dominion"
              fill
              className="object-cover object-top"
              sizes="36px"
            />
          </div>

          {/* Badge + text */}
          <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
            <div className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r ${ad.accent} text-white shrink-0`}>
              <Code2 size={9} />
              {ad.badge}
            </div>
            <p className="text-white text-xs font-bold shrink-0">{ad.headline}</p>
            <p className="text-slate-400 text-xs hidden md:block truncate">{ad.sub}</p>
          </div>

          {/* CTA */}
          <Link
            href={ad.href}
            className={`shrink-0 flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-lg text-[#080d17] bg-gradient-to-r ${ad.accent} hover:opacity-90 transition-opacity`}
          >
            {ad.cta} <ArrowRight size={11} />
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
