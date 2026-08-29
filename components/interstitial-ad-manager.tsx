"use client"

import { useEffect, useState } from "react"
import IkehAdBanner from "@/components/ikeh-ad-banner"

export function InterstitialAdManager() {
  const [instance, setInstance] = useState<number | null>(null)

  useEffect(() => {
    let initialTimer: number | undefined
    const show = () => {
      const now = Date.now()
      const last = Number(sessionStorage.getItem("tobix-interstitial-last-trigger") ?? "0")
      // Prevent duplicate triggers from remounts, HMR, and bubbling navigation clicks.
      if (now - last < 15000) return
      sessionStorage.setItem("tobix-interstitial-last-trigger", String(now))
      setInstance((value) => (value === null ? 0 : value + 1))
    }
    const onClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest("[data-ad-trigger]")) show()
    }
    const onRouteChange = () => {
      window.setTimeout(show, 250)
    }
    document.addEventListener("click", onClick, true)
    window.addEventListener("popstate", onRouteChange)
    initialTimer = window.setTimeout(show, 900)
    return () => {
      if (initialTimer) window.clearTimeout(initialTimer)
      document.removeEventListener("click", onClick, true)
      window.removeEventListener("popstate", onRouteChange)
    }
  }, [])

  if (instance === null) return null

  return (
    <IkehAdBanner
      key={`${instance}`}
      variant="interstitial"
      target="all"
      adIndex={instance}
      dismissKey={`global-interstitial-${instance}`}
    />
  )
}
