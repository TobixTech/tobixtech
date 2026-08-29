"use client"

import { useEffect, useState } from "react"
import IkehAdBanner from "@/components/ikeh-ad-banner"

export function InterstitialAdManager() {
  const [instance, setInstance] = useState(0)

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest("[data-ad-trigger]")) {
        setInstance((value) => value + 1)
      }
    }
    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [])

  return (
    <IkehAdBanner
      key={`${instance}`}
      variant="interstitial"
      target="all"
      dismissKey={`global-interstitial-${instance}`}
    />
  )
}
