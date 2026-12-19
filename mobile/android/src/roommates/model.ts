export type RoommatesAction =
  | "roommates-home" | "roommates-save" | "roommates-pause" | "roommates-invite"
  | "roommates-decide" | "roommates-disconnect" | "roommates-send" | "roommates-chat"
export type RoommatesRequest = (
  action: RoommatesAction, args?: Record<string, unknown>, signal?: AbortSignal,
) => Promise<unknown>

export const areas = ["any", "oye", "ikole"] as const
export const sleeps = ["flexible", "early", "late"] as const
export const studies = ["either", "quiet", "lively"] as const
export const areaLabels = { any: "Either campus", oye: "Oye", ikole: "Ikole" } as const
export const sleepLabels = { flexible: "Flexible", early: "Early bird", late: "Night owl" } as const
export const studyLabels = { either: "Either", quiet: "Quiet", lively: "Lively" } as const
type Area = typeof areas[number]
type Sleep = typeof sleeps[number]
type Study = typeof studies[number]
export type Preferences = { area: Area; sleep: Sleep; study: Study; budget: number }
export type RoommateProfile = Preferences & { active: boolean; listed: boolean }
export type Candidate = Preferences & { id: string; name: string }
export type Match = { id: string; name: string; state: "pending" | "accepted"; outgoing: boolean }
export type Home = { profile: RoommateProfile | null; match: Match | null; candidates: Candidate[] }
export type Message = { id: string; mine: boolean; body: string; sentAt: string }
const idRx = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i
function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null
}
const id = (value: unknown): value is string => typeof value === "string" && idRx.test(value)
const text = (v: unknown, length: number): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= length
const oneOf = <T extends readonly string[]>(items: T, value: unknown): value is T[number] =>
  typeof value === "string" && (items as readonly string[]).includes(value)
function preferences(x: Record<string, unknown>): Preferences | null {
  return oneOf(areas, x.area) && oneOf(sleeps, x.sleep) && oneOf(studies, x.study) &&
    typeof x.budget === "number" && Number.isSafeInteger(x.budget) && x.budget >= 10000 && x.budget <= 3000000
    ? { area: x.area, sleep: x.sleep, study: x.study, budget: x.budget } : null
}

export function readHome(value: unknown): Home {
  const root = record(value)
  if (!root) throw new Error("Couldn’t read your roommate profile.")
  const p = record(root.profile)
  const pref = p ? preferences(p) : null
  if (root.profile !== null && (!p || !pref || typeof p.active !== "boolean" || typeof p.listed !== "boolean"))
    throw new Error("Couldn’t read your roommate profile.")
  const profile = p && pref ? { ...pref, active: p.active === true, listed: p.listed === true } : null
  const m = record(root.matches)
  const match = m && id(m.id) && text(m.name, 35) && (m.state === "accepted" || m.state === "pending") && typeof m.outgoing === "boolean"
    ? { id: m.id, name: m.name, state: m.state, outgoing: m.outgoing } as Match : null
  if (root.matches !== null && (!match || !profile?.active))
    throw new Error("Couldn’t read the roommate match.")
  if (!Array.isArray(root.candidates)) throw new Error("Couldn’t read suggested roommates.")
  const candidates = profile?.listed && !match ? root.candidates.slice(0, 24).flatMap(raw => {
    const c = record(raw)
    if (!c || !id(c.id) || !text(c.name, 35)) return []
    const value = preferences(c)
    return value ? [{ id: c.id, name: c.name, ...value }] : []
  }) : []
  return { profile, match, candidates }
}

export function readChat(value: unknown): Message[] {
  const root = record(value)
  if (!root || !Array.isArray(root.messages)) throw new Error("Couldn’t read this chat.")
  return root.messages.slice(-50).flatMap(raw => {
    const m = record(raw)
    return m && id(m.id) && typeof m.mine === "boolean" && text(m.body, 1000) &&
      typeof m.sentAt === "string" && Number.isFinite(Date.parse(m.sentAt))
      ? [{ id: m.id, mine: m.mine, body: m.body, sentAt: m.sentAt }] : []
  })
}

export function readBudget(value: string): number | null {
  if (!/^\d{5,7}$/.test(value)) return null
  const amount = Number(value)
  return amount >= 10000 && amount <= 3000000 ? amount : null
}

/** Explicit overlaps, not a prediction or an inferred compatibility score. */
export function roommateMatchReasons(profile:Preferences,candidate:Preferences):string[] {
  const reasons:string[]=[]
  if(profile.area!=="any"&&profile.area===candidate.area)reasons.push("Same campus")
  if(candidate.budget<=profile.budget)reasons.push("Within your budget")
  if(profile.sleep!=="flexible"&&profile.sleep===candidate.sleep)reasons.push("Same sleep schedule")
  if(profile.study!=="either"&&profile.study===candidate.study)reasons.push("Same study preference")
  return reasons
}
