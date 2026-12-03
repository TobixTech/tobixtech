"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { DEFAULT_SITE_LOGO, FALLBACK_SITE_LOGO, resolveSiteLogo } from "@/lib/brand-event-logos"

export function SiteBrandLogo({size, priority, className}: {size: number; priority?: boolean; className?: string}) {
  const [candidate, setCandidate] = useState(DEFAULT_SITE_LOGO)
  const [failed, setFailed] = useState<readonly string[]>([])

  useEffect(() => {
    const refresh = () => setCandidate(resolveSiteLogo(new Date()))
    refresh()
    const timer = window.setInterval(refresh, 60_000)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [])

  const src = [candidate, DEFAULT_SITE_LOGO, FALLBACK_SITE_LOGO].find(path => !failed.includes(path)) ?? FALLBACK_SITE_LOGO

  const width = Math.round(size * 1.5)

  return (
    <Image
      src={src}
      alt="TobixFuoye Hub logo"
      width={width}
      height={size}
      priority={priority}
      className={`${className ?? ""} ${src === FALLBACK_SITE_LOGO ? "object-cover" : "bg-white object-contain"}`}
      style={{width, height: size}}
      onError={() => { if (src !== FALLBACK_SITE_LOGO) setFailed(current => current.includes(src) ? current : [...current, src]) }}
    />
  )
}
