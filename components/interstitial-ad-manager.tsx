"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import IkehAdBanner from "@/components/ikeh-ad-banner"
import {
  adTargetForPath, isInterstitialSafePath, INTERSTITIAL_SESSION_KEY,
  INTERSTITIAL_RECENT_KEY, INTERSTITIAL_COOLDOWN_MS, INTERSTITIAL_FIRST_SHOW_DELAY_MS,
} from "@/lib/ads/ad-policy"

/** A gentle, optional promotional interruption, never a navigation blocker.
 * On eligible public routes only, at most once per tab per session and every
 * 30 minutes per browser. No popstate hooks, no click interception.
 */
export function InterstitialAdManager() {
  const pathname = usePathname()
  const [show, setShow] = useState(false)
  const [adIndex, setAdIndex] = useState(0)

  useEffect(() => {
    setShow(false)
    if (!isInterstitialSafePath(pathname)) return
    try {
      if (sessionStorage.getItem(INTERSTITIAL_SESSION_KEY) === "1") return
      const recent = Number(localStorage.getItem(INTERSTITIAL_RECENT_KEY) || 0)
      if (Number.isFinite(recent) && Date.now() - recent < INTERSTITIAL_COOLDOWN_MS) return
    } catch {
      return // Privacy-mode restrictions should not produce a blocking popup.
    }
    const timer = window.setTimeout(() => {
      if (document.visibilityState !== "visible" || !isInterstitialSafePath(window.location.pathname)) return
      try {
        if (sessionStorage.getItem(INTERSTITIAL_SESSION_KEY) === "1") return
        sessionStorage.setItem(INTERSTITIAL_SESSION_KEY, "1")
        localStorage.setItem(INTERSTITIAL_RECENT_KEY, String(Date.now()))
        const storedIndex = Number(localStorage.getItem("tbx-ad-interstitial-rotation-v2") || 0)
        const nextIndex = Number.isFinite(storedIndex) ? Math.max(0, Math.floor(storedIndex)) : 0
        setAdIndex(nextIndex)
        localStorage.setItem("tbx-ad-interstitial-rotation-v2", String((nextIndex + 1) % 1000))
      } catch { return }
      setShow(true)
    }, INTERSTITIAL_FIRST_SHOW_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [pathname])

  if (!show || !isInterstitialSafePath(pathname)) return null
  return <IkehAdBanner
    key={pathname}
    variant="interstitial"
    adIndex={adIndex}
    target={adTargetForPath(pathname) || "all"}
    onDismiss={() => setShow(false)}
  />
}
