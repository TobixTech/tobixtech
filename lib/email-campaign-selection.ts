export const MAX_CAMPAIGN_RECIPIENTS = 2000
export const MAX_PASTED_RECIPIENT_CHARS = 510_000

const AUDIENCE_PREFIX = "selected_profiles_v1:"
const profileIdPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i

export type CampaignStudent = { id: string; name: string; email: string }

export function isCampaignProfileId(value: unknown): value is string {
  return typeof value === "string" && profileIdPattern.test(value)
}

export function normalizeCampaignEmail(value: unknown) {
  if (typeof value !== "string") return ""
  const email = value.trim().toLowerCase()
  const local = email.split("@")[0]
  return email.length <= 254 && local.length <= 64 && !local.startsWith(".")
    && !local.endsWith(".") && !local.includes("..") && emailPattern.test(email) ? email : ""
}

export function pastedCampaignTokens(text: string) {
  return text.split(/[,\r\n]+/).map(value => value.trim()).filter(Boolean)
}

export function resolveCampaignSelection<T extends CampaignStudent>(eligible: T[], ids: string[], pasted: string) {
  const byId = new Map(eligible.map(student => [student.id, student]))
  const byEmail = new Map(eligible.map(student => [student.email, student]))
  const selected = new Map<string, T>()
  let invalid = 0
  let duplicate = 0
  let ineligible = 0
  const seenIds = new Set<string>()
  const seenEmails = new Set<string>()
  for (const id of ids) {
    if (seenIds.has(id)) { duplicate++; continue }
    seenIds.add(id)
    const student = byId.get(id)
    if (!student) { ineligible++; continue }
    selected.set(student.email, student)
  }
  for (const token of pastedCampaignTokens(pasted)) {
    const email = normalizeCampaignEmail(token)
    if (!email) { invalid++; continue }
    if (seenEmails.has(email) || selected.has(email)) { duplicate++; continue }
    seenEmails.add(email)
    const student = byEmail.get(email)
    if (!student) { ineligible++; continue }
    selected.set(email, student)
  }
  return {
    selected: [...selected.values()].sort((a, b) => a.email.localeCompare(b.email)),
    invalid, duplicate, ineligible, skipped: invalid + duplicate + ineligible,
  }
}

export function encodeCampaignAudience(ids: string[]) {
  return AUDIENCE_PREFIX + [...new Set(ids)].filter(isCampaignProfileId).sort().join(",")
}

export function decodeCampaignAudience(value: unknown) {
  if (typeof value !== "string" || !value.startsWith(AUDIENCE_PREFIX)) return []
  return [...new Set(value.slice(AUDIENCE_PREFIX.length).split(",").filter(isCampaignProfileId))].slice(0, MAX_CAMPAIGN_RECIPIENTS)
}
