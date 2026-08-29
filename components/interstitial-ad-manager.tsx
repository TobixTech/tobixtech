"use client"

import { useEffect, useState } from "react"
import IkehAdBanner from "@/components/ikeh-ad-banner"

export function InterstitialAdManager() {
  const [instance, setInstance] = useState(0)

  useEffect(() => {
    const show = () => setInstance((value) => value + 1)
    const onClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest("[data-ad-trigger]")) show()
    }
    const onRouteChange = () => window.setTimeout(show, 250)
    document.addEventListener("click", onClick, true)
    window.addEventListener("popstate", onRouteChange)
    window.setTimeout(show, 900)
    return () => {
      document.removeEventListener("click", onClick, true)
      window.removeEventListener("popstate", onRouteChange)
    }
  }, [])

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
