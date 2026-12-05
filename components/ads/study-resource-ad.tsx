"use client"

import { useEffect, useState } from "react"
import { AdSlot } from "@/components/ads/ad-slot"

// The library can list hundreds of resources. Share one observer and wait
// until the preceding card is near view before a slot requests inventory.
let sharedObserver: IntersectionObserver | undefined
const activators = new Map<Element, () => void>()

function observe(anchor: Element, activate: () => void) {
  if (typeof IntersectionObserver === "undefined") {
    activate()
    return
  }
  sharedObserver ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const begin = activators.get(entry.target)
      if (!entry.isIntersecting || !begin) continue
      activators.delete(entry.target)
      sharedObserver?.unobserve(entry.target)
      begin()
    }
  }, { rootMargin: "300px 0px" })
  activators.set(anchor, activate)
  sharedObserver.observe(anchor)
  return () => {
    activators.delete(anchor)
    sharedObserver?.unobserve(anchor)
  }
}

export function StudyResourceAd({ afterId, adIndex, dismissKey, className }: {
  afterId: string
  adIndex: number
  dismissKey: string
  className?: string
}) {
  const [activeId, setActiveId] = useState<string | null>(null)
  useEffect(() => {
    const anchor = document.getElementById(afterId)
    if (anchor) return observe(anchor, () => setActiveId(afterId))
  }, [afterId])
  if (activeId !== afterId) return null
  return <div className={`empty:hidden ${className ?? ""}`}><AdSlot source="internal" slot="study_resources_inline" adIndex={adIndex} dismissKey={dismissKey} /></div>
}
