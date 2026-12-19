import { schoolOrigin } from "../official/gateway"
import { lagosDay, parseDailyEntry, starterWord } from "./model"

export async function loadDailyWord(signal: AbortSignal) {
  const day = lagosDay()
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal.addEventListener("abort", cancel, { once: true })
  if (signal.aborted) cancel()
  const timer = setTimeout(cancel, 4000)
  try {
    const response = await fetch(schoolOrigin + "/api/unibix/word-of-the-day", {
      signal: controller.signal, redirect: "error", headers: { Accept: "application/json" },
    })
    if (response.ok) {
      const entry = parseDailyEntry(await response.json())
      if (entry?.day === day) return entry
    }
  } catch {
    if (signal.aborted) return null
  } finally {
    clearTimeout(timer)
    signal.removeEventListener("abort", cancel)
  }
  return signal.aborted ? null : starterWord(day)
}
