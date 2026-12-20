import { useEffect, useState } from "react"
import { AppState } from "react-native"
import { schoolOrigin } from "../official/gateway"

const paused = { anonymousTalk: false, marketplace: false, accommodations: false, weeklyCbt: false, drops: false, studyPartners: false }
const featureNames = Object.keys(paused) as (keyof typeof paused)[]

export function useLaunchFeatures() {
  const [available, setAvailable] = useState<typeof paused | null>(null)
  useEffect(() => {
    let disposed = false
    let lastCheck = -Infinity
    let pending: AbortController | null = null
    async function refresh() {
      if (disposed || pending || AppState.currentState === "background" || performance.now()-lastCheck < 5000) return
      lastCheck=performance.now()
      const controller = new AbortController()
      pending = controller
      const timer = setTimeout(() => controller.abort(), 5_000)
      try {
        const response = await fetch(schoolOrigin + "/api/unibix/features", {
          signal: controller.signal, headers: { Accept: "application/json", "Cache-Control": "no-cache" },
        })
        if (!response.ok) throw new Error("Feature checks unavailable")
        const data: unknown = (await response.json())?.features
        if (!data || typeof data !== "object" || featureNames.some(key => key!=="studyPartners" && typeof (data as Record<string, unknown>)[key] !== "boolean"))
          throw new Error("Invalid feature settings")
        const next = { ...data as typeof paused, studyPartners: (data as typeof paused).studyPartners === true }
        if (!disposed) setAvailable(old => old && featureNames.every(key => old[key] === next[key]) ? old : next)
      } catch {
        if (!disposed) setAvailable(paused)
      } finally {
        clearTimeout(timer)
        pending = null
      }
    }
    void refresh()
    const interval = setInterval(() => void refresh(), 60_000)
    const subscription = AppState.addEventListener("change", state => { if (state === "active") void refresh() })
    return () => { disposed = true; pending?.abort(); clearInterval(interval); subscription.remove() }
  }, [])
  return { features: available ?? paused, checked: available !== null }
}
