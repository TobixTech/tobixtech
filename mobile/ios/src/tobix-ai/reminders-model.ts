export type ReadingReminderIntent =
  | { kind: "none" }
  | { kind: "needs-time"; message: string }
  | { kind: "confirm"; at: Date }

const help = "I can set one study reminder on this phone. Try “Remind me to read tomorrow at 7 pm” or “Remind me to study in 30 minutes.”"
const maxDelay = 31 * 24 * 60 * 60 * 1000

export function readingReminderDateIsValid(at: Date, now = new Date()): boolean {
  const delay = at.getTime() - now.getTime()
  return Number.isFinite(delay) && delay > 1000 && delay <= maxDelay
}

/** Recognize explicit study-reminder requests, not general discussion of alarms. */
export function parseReadingReminder(text: string, now = new Date()): ReadingReminderIntent {
  const value = text.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ")
  const direct = /^(?:(?:hey(?: tobixai)?[,.! ]*|please[,.! ]+)|(?:can|could|would|will) you +|(?:i want|i need) you to +)*(?:set|make|create|schedule|add) (?:me )?(?:(?:a|an|my) )?(?:(?:study|reading|revision) )?(?:alarm|reminder|notification)\b|^(?:(?:please[,.! ]+)|(?:can|could|would|will) you +)*remind me\b/
  const study = /\b(?:read(?:ing)?|stud(?:y|ying)|revis(?:e|ing|ion)|review|prepare for (?:an?|my) exam)\b/
  const generic = /^(?:(?:please[,.! ]+)|(?:can|could|would|will) you +)*(?:(?:set|make|create|schedule|add) (?:me )?(?:(?:a|an|my) )?(?:alarm|reminder|notification)|remind me)\s*(?:(?:in|at|today|tomorrow|tonight)\b|\?|$)/
  const otherTask = /\b(?:to|for)\s+(?!today\b|tomorrow\b|tonight\b)\p{L}/u
  if (!direct.test(value) || !(study.test(value) || (generic.test(value) && !otherTask.test(value)))) return { kind: "none" }

  const invalid = (message = help): ReadingReminderIntent => ({ kind: "needs-time", message })
  if (/\b(?:daily|every|weekly|weekdays?|weekends?|repeat|each|next|monday|tuesday|wednesday|thursday|friday|saturday|sunday|morning|afternoon|evening|today.*tomorrow|tomorrow.*today|utc|gmt|wat|est|edt|pst|pdt|cet|before|after|until|this week|this month|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|on the)\b|(?:\b\d{1,4}[-/]\d{1,2}(?:[-/]\d{1,4})?\b)/i.test(value)) {
    return invalid("I can only set a one-time reminder using this phone’s local time. Try “Remind me to study tomorrow at 7 pm.”")
  }
  const relative = [...value.matchAll(/\bin\s+(\d{1,4})\s*(minutes?|mins?|hours?|hrs?)\b/g)]
  if (relative.length) {
    if (relative.length !== 1 || /\b(?:at\s+\d|today|tomorrow|tonight|and|or|another)\b/.test(value)) return invalid()
    const [, amount, unit] = relative[0]
    const minutes = Number(amount) * (/^h/.test(unit) ? 60 : 1)
    if (minutes < 1 || minutes > 1440) return invalid("For a countdown, choose between 1 minute and 24 hours.")
    const at = new Date(now.getTime() + minutes * 60_000)
    return readingReminderDateIsValid(at, now) ? { kind: "confirm", at } : invalid()
  }

  const time = /\b(\d{1,2})(?::([0-5]\d))?\s*(a\.?m\.?|p\.?m\.?)\b|\b([01]?\d|2[0-3]):([0-5]\d)\b/g
  const matches = [...value.matchAll(time)]
  if (matches.length !== 1 || /\b(?:in\s+\d|or|another|and\s+(?:at|tomorrow|today|tonight|\d))\b/.test(value)) return invalid()
  const [_, hr12, min12, period, hr24, min24] = matches[0]
  if (hr12 && (Number(hr12) < 1 || Number(hr12) > 12)) return invalid()
  if (!hr12 && hr24.length === 1 && Number(hr24) !== 0) return invalid("Did you mean AM or PM? Try “Remind me to study at 7:30 pm.”")
  const hour = hr12 ? Number(hr12) % 12 + (period.startsWith("p") ? 12 : 0) : Number(hr24)
  const minute = Number(min12 ?? min24 ?? 0)
  const at = new Date(now)
  if (/\btomorrow\b/.test(value)) at.setDate(at.getDate() + 1)
  at.setHours(hour, minute, 0, 0)
  if (at.getHours() !== hour || at.getMinutes() !== minute) return invalid("That time doesn’t exist on your phone’s calendar. Choose another time.")
  if (!readingReminderDateIsValid(at, now)) return invalid("That time has passed. Tell me a later time today, or say tomorrow with a time.")
  return { kind: "confirm", at }
}

export function formatReadingReminder(at: Date): string {
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit",
  }).format(at)
}
