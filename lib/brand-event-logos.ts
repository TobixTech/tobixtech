// All rules use calendar dates in Africa/Lagos. Start and end dates are inclusive.
export const DEFAULT_SITE_LOGO = "/brand-events/fuoye-default-fit.webp"
export const FALLBACK_SITE_LOGO = "/tobix-logo.jpg"

const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit",
})
const EASTER_SRC = "/brand-events/easter.webp"
const EID_SRC = "/brand-events/eid.webp"

type EventWindow = { name: string; start: string; end: string; src: string }
type EidWindow = { name: "Eid al-Fitr" | "Eid al-Adha"; start: string; end: string }

// Fill with confirmed Nigerian dates (YYYY-MM-DD), not Hijri calendar estimates.
const CONFIRMED_EID_DATES: readonly EidWindow[] = []
// Add exact inclusive dates and a local image for each campus event or campaign.
const CAMPUS_EVENTS: readonly EventWindow[] = []

// Gregorian Easter computus (Oudin): https://aa.usno.navy.mil/faq/easter
export function gregorianEaster(year: number) {
  const century = Math.floor(year / 100)
  const golden = year % 19
  let i = (century - Math.floor(century / 4) - Math.floor((century - Math.floor((century - 17) / 25)) / 3) + 19 * golden + 15) % 30
  i -= Math.floor(i / 28) * (1 - Math.floor(i / 28) * Math.floor(29 / (i + 1)) * Math.floor((21 - golden) / 11))
  const j = (year + Math.floor(year / 4) + i + 2 - century + Math.floor(century / 4)) % 7
  const l = i - j
  const month = 3 + Math.floor((l + 40) / 44)
  const day = l + 28 - 31 * Math.floor(month / 4)
  return new Date(Date.UTC(year, month - 1, day))
}

export function resolveSiteLogo(
  now: Date,
  campusEvents: readonly EventWindow[] = CAMPUS_EVENTS,
  eidDates: readonly EidWindow[] = CONFIRMED_EID_DATES,
) {
  const parts = dateFormat.formatToParts(now)
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value
  const monthDay = `${value("month")}-${value("day")}`
  const fullDate = `${value("year")}-${monthDay}`
  const active = ({start, end}: {start: string; end: string}) => fullDate >= start && fullDate <= end

  // Specific event/religious windows take precedence over the general December theme.
  const campus = campusEvents.find(active)
  if (campus) return campus.src
  if (eidDates.some(active)) return EID_SRC

  const easter = gregorianEaster(Number(value("year")))
  const sunday = easter.toISOString().slice(0, 10)
  easter.setUTCDate(easter.getUTCDate() + 1)
  const monday = easter.toISOString().slice(0, 10)
  if (active({start: sunday, end: monday})) return EASTER_SRC
  if (monthDay >= "12-01" && monthDay <= "12-31") return "/brand-events/christmas-fit.webp"
  return DEFAULT_SITE_LOGO
}
