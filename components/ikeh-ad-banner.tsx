"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { ArrowRight, Megaphone, X } from "lucide-react"
import { safeAdHref, safeAdImage, INTERSTITIAL_AUTO_CLOSE_MS, INTERSTITIAL_SKIP_AFTER_MS } from "@/lib/ads/ad-policy"
import type { AdVariant } from "@/lib/ads/ad-policy"

type Ad = {
  id: string; title: string; subtitle: string | null; cta_text: string;
  cta_link: string; image_url: string | null; badge_text: string | null;
  variant: AdVariant; placement: string; frequency: number;
  interstitial_delay_seconds: number; max_impressions_per_session: number;
  priority: number
}

type Props = {
  variant?: AdVariant
  target?: string
  adIndex?: number
  dismissKey?: string
  onDismiss?: () => void
}

export default function IkehAdBanner({ variant = "banner", target = "all", adIndex = 0, dismissKey, onDismiss }: Props) {
  const [ad, setAd] = useState<Ad | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [visible, setVisible] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [brokenImage, setBrokenImage] = useState(false)
  const storageKey = dismissKey || `tbx-ad-dismissed-v2-${target}-${variant}-${adIndex}`

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    let revealTimer: ReturnType<typeof setTimeout> | undefined
    setAd(null); setVisible(false); setDismissed(false); setBrokenImage(false)
    try {
      if (sessionStorage.getItem(storageKey) === "1") return () => { active = false }
    } catch { /* Storage denial never blocks a visitor. */ }

    const params = new URLSearchParams({ target, variant })
    fetch(`/api/ads?${params}`, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Ad inventory unavailable")
        return response.json() as Promise<{ ads: Ad[] }>
      })
      .then(data => {
        if (!active || !Array.isArray(data.ads) || !data.ads.length) return
        const pool = data.ads.filter(item => item.variant === variant)
        if (!pool.length) return
        const picked = pool[Math.abs(adIndex) % pool.length]
        const href = safeAdHref(picked.cta_link)
        if (!href || !picked.title) return
        // Count eligible slots rather than relying on adIndex (many page slots omit it).
        let eligibleSlot = Math.abs(adIndex) + 1
        try {
          const slotKey = `tbx-ad-slot-v2-${target}-${variant}`
          eligibleSlot = Number(sessionStorage.getItem(slotKey) || "0") + 1
          sessionStorage.setItem(slotKey, String(eligibleSlot))
        } catch { /* use local index when storage is unavailable */ }
        if (picked.frequency > 1 && eligibleSlot % picked.frequency !== 0) return
        const impressionsKey = `tbx-ad-view-v2-${picked.id}`
        try {
          const shown = Number(sessionStorage.getItem(impressionsKey) || "0")
          const cap = variant === "interstitial" ? 1 : Math.max(1, picked.max_impressions_per_session || 3)
          if (shown >= cap) return
          sessionStorage.setItem(impressionsKey, String(shown + 1))
        } catch { /* Allow non-blocking placements without storage. */ }
        setAd(picked)
        // A promotional display should be immediate once an eligible slot is selected.
        // Interstitial manager handles entry timing, not per-creative extra delays.
        revealTimer = window.setTimeout(() => { if (active) setVisible(true) }, variant === "interstitial" ? 0 : 120)
      })
      .catch(error => { if (error?.name !== "AbortError") console.warn("[ads] unavailable") })
    return () => {
      active = false
      controller.abort()
      if (revealTimer) window.clearTimeout(revealTimer)
    }
  }, [variant, target, adIndex, storageKey])

  useEffect(() => {
    if (!visible || variant !== "interstitial" || dismissed) return
    setElapsed(0)
    const start = Date.now()
    const ticker = window.setInterval(() => setElapsed(Math.min(INTERSTITIAL_AUTO_CLOSE_MS, Date.now() - start)), 100)
    const timeout = window.setTimeout(() => dismiss(), INTERSTITIAL_AUTO_CLOSE_MS)
    const keydown = (e: KeyboardEvent) => { if (e.key === "Escape") dismiss() }
    window.addEventListener("keydown", keydown)
    return () => {
      window.clearInterval(ticker)
      window.clearTimeout(timeout)
      window.removeEventListener("keydown", keydown)
    }
  // Only restart the timer when an interstitial actually opens.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, variant, dismissed])

  function dismiss() {
    setVisible(false)
    setDismissed(true)
    try { sessionStorage.setItem(storageKey, "1") } catch { /* optional */ }
    onDismiss?.()
  }

  if (!ad || dismissed || !visible) return null
  const href = safeAdHref(ad.cta_link)
  if (!href) return null
  const photo = !brokenImage ? safeAdImage(ad.image_url) : null
  const external = href.startsWith("http")
  const cta = <a href={href} onClick={variant === "interstitial" ? dismiss : undefined}
    target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer sponsored" : "sponsored"}
    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500">
    {ad.cta_text || "Learn more"} <ArrowRight size={16}/>
  </a>
  const image = photo ? <Image src={photo} alt={ad.title} fill sizes="(max-width: 640px) 85vw, 420px" unoptimized
    className="object-cover" onError={() => setBrokenImage(true)} /> :
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#103b50] to-[#06131f] text-cyan-200"><Megaphone size={34}/></div>

  if (variant === "interstitial") {
    const remaining = Math.max(0, Math.ceil((INTERSTITIAL_AUTO_CLOSE_MS - elapsed) / 1000))
    const canSkip = elapsed >= INTERSTITIAL_SKIP_AFTER_MS
    return <div role="presentation" className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={e => { if (e.target === e.currentTarget) dismiss() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="advertisement-title" aria-describedby="advertisement-hint"
        className="relative my-auto w-full max-w-md overflow-hidden rounded-3xl border border-cyan-300/25 bg-[#0b1d2c] text-white shadow-[0_24px_90px_rgba(0,0,0,.6)]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <span className="text-[11px] font-bold uppercase tracking-[.16em] text-cyan-200">Sponsored message</span>
          <button type="button" autoFocus onClick={dismiss} aria-label="Close advertisement now"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-200/35 bg-slate-800 px-3 text-xs font-bold text-white transition hover:bg-slate-700 focus-visible:ring-2 focus-visible:ring-cyan-300">
            <X size={17}/> Close
          </button>
        </div>
        <div className="relative h-32 w-full sm:h-40">{image}</div>
        <div className="space-y-3 p-5 sm:p-6">
          {ad.badge_text && <span className="text-xs font-semibold text-cyan-200">{ad.badge_text}</span>}
          <h2 id="advertisement-title" className="line-clamp-2 text-xl font-extrabold leading-snug">{ad.title}</h2>
          {ad.subtitle && <p className="line-clamp-3 text-sm leading-6 text-slate-300">{ad.subtitle}</p>}
          {cta}
          <div className="rounded-xl border border-cyan-200/15 bg-slate-950/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <p id="advertisement-hint" className="text-xs text-slate-300">Returns to the website automatically in <strong className="text-white">{remaining}s</strong></p>
              <span aria-hidden="true" className="text-xs tabular-nums text-cyan-200">{Math.round(100 * elapsed / INTERSTITIAL_AUTO_CLOSE_MS)}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-300 transition-[width] duration-100" style={{width:`${100 * elapsed / INTERSTITIAL_AUTO_CLOSE_MS}%`}}/></div>
          </div>
          {canSkip ? <button type="button" onClick={dismiss}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-cyan-300 bg-cyan-300/10 text-sm font-extrabold text-cyan-100 transition hover:bg-cyan-300 hover:text-slate-950">
              Continue to website <ArrowRight size={18}/>
            </button> :
            <p aria-live="polite" className="text-center text-xs text-slate-400">Continue button appears in {Math.ceil((INTERSTITIAL_SKIP_AFTER_MS-elapsed)/1000)}s. Close is available now.</p>}
        </div>
      </section>
    </div>
  }

  if (variant === "floating") return <aside aria-label="Sponsored promotion" className="fixed bottom-20 right-3 z-40 w-[min(320px,calc(100vw-1.5rem))] rounded-2xl border border-cyan-300/25 bg-[#0b1d2c] p-4 text-white shadow-xl sm:bottom-5">
    <div className="mb-3 flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-widest text-cyan-200">Sponsored</span><button type="button" onClick={dismiss} aria-label="Dismiss promotional card" className="flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-white/20 bg-white/5 hover:bg-white/15"><X size={18}/></button></div>
    <div className="flex gap-3"><div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">{image}</div><div className="min-w-0"><p className="line-clamp-2 text-sm font-bold">{ad.title}</p><p className="mt-1 line-clamp-2 text-xs text-slate-300">{ad.subtitle}</p></div></div>
    <div className="mt-3">{cta}</div>
  </aside>

  if (variant === "card") return <aside aria-label="Sponsored recommendation" className="relative overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#0c2030] p-4 text-white">
    <div className="flex items-start justify-between gap-3"><span className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-200">Sponsored</span><button type="button" onClick={dismiss} aria-label="Dismiss sponsored card" className="flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-white/15 hover:bg-white/10"><X size={17}/></button></div>
    <div className="mt-2 flex gap-4"><div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">{image}</div><div className="min-w-0"><p className="line-clamp-2 text-sm font-bold">{ad.title}</p><p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-300">{ad.subtitle}</p></div></div>
    <div className="mt-3">{cta}</div>
  </aside>

  return <aside aria-label="Sponsored promotion" className={`relative overflow-hidden border-y border-cyan-400/20 bg-[#0c2030] text-white ${variant === "large" ? "mx-auto my-6 w-full max-w-5xl rounded-2xl border-x" : "w-full"}`}>
    <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
      {variant === "large" && <div className="relative hidden h-20 w-28 shrink-0 overflow-hidden rounded-xl sm:block">{image}</div>}
      <div className="min-w-0 flex-1"><span className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-200">Sponsored</span><h3 className="mt-1 line-clamp-2 text-sm font-bold">{ad.title}</h3>{variant !== "short" && <p className="mt-1 line-clamp-2 text-xs text-slate-300">{ad.subtitle}</p>}</div>
      <div className="flex items-center gap-2">{cta}<button type="button" onClick={dismiss} aria-label="Dismiss banner ad" className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 hover:bg-white/10"><X size={18}/></button></div>
    </div>
  </aside>
}
