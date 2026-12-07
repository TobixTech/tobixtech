import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import { uidPattern, type MobileIdentity } from "./identity"

type Db = ReturnType<typeof createServiceClient>
type Owner = { id: string; name: string | null; auth_user_id: string | null }
export type RoommatesAction = "roommates-home" | "roommates-save" | "roommates-pause" |
  "roommates-invite" | "roommates-decide" | "roommates-disconnect" | "roommates-send" | "roommates-chat"
const actions = {
  "roommates-home": "home", "roommates-save": "save", "roommates-pause": "pause",
  "roommates-invite": "invite", "roommates-decide": "decide", "roommates-disconnect": "disconnect",
  "roommates-send": "send", "roommates-chat": "chat",
} as const
export const isRoommatesAction = (value: string): value is RoommatesAction =>
  Object.prototype.hasOwnProperty.call(actions, value)

const areas = ["any", "oye", "ikole"] as const
const schedules = ["flexible", "early", "late"] as const
const habits = ["either", "quiet", "lively"] as const
const allows = (values: readonly string[], value: unknown): value is string =>
  typeof value === "string" && values.includes(value)
const safeText = (value: unknown, max: number) => {
  if (typeof value !== "string") return null
  const v = value.trim()
  return v.length && v.length <= max && !/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/.test(v) ? v : null
}
const isUuid = (id: unknown): id is string => typeof id === "string" && uidPattern.test(id)
const reply = (value: unknown, status = 200) => Response.json(value, {
  status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
})

export async function roommatesApi(
  db: Db, identity: MobileIdentity, owner: Owner, action: RoommatesAction, request: Record<string, unknown>,
): Promise<Response> {
  if (!isUuid(identity.userId) || !isUuid(owner.id) || owner.auth_user_id !== identity.userId)
    return reply({ error: "Sign in to your verified campus account." }, 403)
  if (process.env.UNIBIX_ROOMMATES_ENABLED !== "1")
    return reply({ error: "Roommates isn’t available yet." }, 503)
  if (!isRoommatesAction(action))
    return reply({ error: "Invalid roommate request." }, 400)

  const invalid = () => reply({ error: "Check the roommate details and try again." }, 400)
  const unavailable = () => reply({ error: "Couldn’t connect to Roommates. Try again." }, 503)
  let input: Record<string, string | number | boolean> = {}
  if (action === "roommates-save") {
    if (!allows(areas, request.area) || !allows(schedules, request.sleep) || !allows(habits, request.study) ||
        typeof request.budget !== "number" || !Number.isSafeInteger(request.budget) ||
        request.budget < 10000 || request.budget > 3000000 || request.discoverable !== true) return invalid()
    const name = safeText(owner.name, 120)?.split(/\s+/)[0]?.slice(0, 28)
    input = { name: name || "FUOYE student", area: request.area, sleep: request.sleep, study: request.study, budget: request.budget }
  } else if (action === "roommates-invite") {
    if (!isUuid(request.candidate)) return invalid()
    input = { candidate: request.candidate }
  } else if (action === "roommates-decide") {
    if (!isUuid(request.match) || !allows(["accept", "decline"], request.decision)) return invalid()
    input = { match: request.match, decision: request.decision }
  } else if (action === "roommates-disconnect") {
    if (!isUuid(request.match) || typeof request.block !== "boolean") return invalid()
    input = { match: request.match, block: request.block }
  } else if (action === "roommates-chat") {
    if (!isUuid(request.match)) return invalid()
    input = { match: request.match }
  } else if (action === "roommates-send") {
    const body = safeText(request.body, 1000)
    if (!body || !isUuid(request.match) || !isUuid(request.clientId)) return invalid()
    input = { match: request.match, body, clientId: request.clientId }
  }

  try {
    const r = await db.rpc("unibix_roommate_op", { p_actor: identity.userId, p_op: actions[action], p_input: input })
    if (r.error || !r.data || typeof r.data !== "object") return unavailable()
    const error = (r.data as { code?: unknown }).code
    if (error === "not_found") return reply({ error: "That roommate or chat is no longer available." }, 404)
    if (error === "inactive") return reply({ error: "Turn on roommate matching to continue." }, 409)
    if (error === "conflict") return reply({ error: "Finish or close the current match request first." }, 409)
    if (error === "rate") return reply({ error: "You’ve reached the limit for now. Try again later." }, 429)
    if (error === "bad") return invalid()
    if (error) return unavailable()
    return reply(r.data)
  } catch { return unavailable() }
}
