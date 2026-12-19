export const dailyGoal = 3
const dayMs = 86400000
const lagosDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" })

export function studyDay(now = new Date()) {
  const parts = lagosDate.formatToParts(now)
  const part = (type: string) => parts.find(entry => entry.type === type)?.value
  return `${part("year")}-${part("month")}-${part("day")}`
}

function dayTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN
  const date = new Date(value + "T00:00:00Z")
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value ? +date : NaN
}

export function daysUntil(target: string, today: string) {
  const days = (dayTime(target) - dayTime(today)) / dayMs
  return Number.isFinite(days) ? days : null
}

export function studyStreak(days: readonly string[], today: string) {
  const active = new Set(days.map(dayTime))
  const start = dayTime(today)
  if (!Number.isFinite(start)) return 0
  let current = active.has(start) ? start : start - dayMs
  let count = 0
  while (active.has(current)) { count++; current -= dayMs }
  return count
}
