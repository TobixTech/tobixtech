import { readWeeklyLaunch } from "@/lib/unibix/launch-controls"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { mobileIdentity, uidPattern, type MobileIdentity } from "@/lib/unibix/identity"
import { ownedProfile } from "@/lib/unibix/profile"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const reply = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } })
const unavailable = () => reply({ error: "The challenge is unavailable right now." }, 503)
const invalid = () => reply({ error: "Invalid challenge request." }, 400)
const errors: Record<string, [string, number]> = {
  round_not_open: ["The challenge is not open.", 409],
  entry_closed: ["There is no longer enough time to start a new attempt.", 409],
  attempt_finished: ["This attempt has already ended.", 409],
  attempt_closed: ["This attempt has expired.", 409],
  attempt_not_found: ["Attempt not found.", 404],
  invalid_answers: ["Check your answers before submitting.", 400],
}

async function identity(request: Request): Promise<MobileIdentity | null> {
  if (request.headers.has("authorization")) return mobileIdentity(request)
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  const email = user?.email?.trim().toLowerCase()
  return !error && user && !user.is_anonymous && user.email_confirmed_at && email &&
    email.length <= 254 && uidPattern.test(user.id) ? { userId: user.id, email } : null
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.body || Number(request.headers.get("content-length")) > 4096) return null
  const reader = request.body.getReader()
  const decoder = new TextDecoder("utf-8", { fatal: true })
  let size = 0, text = ""
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 4096) { await reader.cancel(); return null }
      text += decoder.decode(value, { stream: true })
    }
    const body: unknown = JSON.parse(text + decoder.decode())
    return body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : null
  } catch { return null }
}

export async function POST(request: Request) {
  // Browser cookies are accepted only on same-origin requests. The app uses a verified bearer.
  if (!request.headers.has("authorization") &&
      (request.headers.get("sec-fetch-site") === "cross-site" ||
       request.headers.get("origin") !== new URL(request.url).origin))
    return reply({ error: "Forbidden." }, 403)
  try {
    const body = await readBody(request)
    if (!body || !["status", "start", "submit", "leaderboard"].includes(typeof body.action === "string" ? body.action : "")) return invalid()
    const who = await identity(request)
    if (!who) return reply({ error: "Sign in to your FUOYE student account." }, 401)
    const db = createServiceClient()
    const { enabled, roundId } = await readWeeklyLaunch(db)
    if (!enabled || !roundId) return reply({ error: "No weekly challenge is available." }, 404)
    const profile = await ownedProfile(db, who)
    if (!profile || profile.auth_user_id !== who.userId)
      return reply({ error: "Connect your FUOYE profile first." }, 403)
    // If a pilot roster is configured, it further limits access to this challenge.
    const roster = new Set((process.env.UNIBIX_WEEKLY_CBT_PILOT_ROSTER ?? "").split(",")
      .map(value => value.trim().toLowerCase()).filter(value => uidPattern.test(value)))
    if (roster.size > 0 && !roster.has(who.userId.toLowerCase()))
      return reply({ error: "Your account is not enrolled in this pilot." }, 403)
    if (body.action === "leaderboard") {
      const { data, error } = await db.rpc("unibix_cbt_leaderboard", { p_round: roundId })
      if (error) return unavailable()
      return reply({ standings: data })
    }
    if (body.action === "status") {
      const { data, error } = await db.from("unibix_cbt_rounds")
        .select("id,title,state,opens_at,closes_at,duration_seconds").eq("id", roundId).maybeSingle()
      if (error) return unavailable()
      if (!data || data.state === "draft") return reply({ error: "No weekly challenge is available." }, 404)
      const now = new Date()
      const [attempt, released] = await Promise.all([
        db.from("unibix_cbt_round_attempts").select("deadline,submitted_at,score").eq("round_id", roundId).eq("user_id", who.userId).maybeSingle(),
        data.state === "closed" && Date.parse(data.closes_at) <= now.getTime()
          ? db.from("unibix_cbt_leaderboard_releases").select("round_id").eq("round_id", roundId).lte("released_at", now.toISOString()).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ])
      if (attempt.error || released.error) return unavailable()
      const leaderboardReleased = Boolean(released.data)
      const ownerAttempt = attempt.data
      let result = null
      if (leaderboardReleased && ownerAttempt?.submitted_at && Number.isInteger(ownerAttempt.score)) {
        const bank = await db.from("unibix_cbt_round_questions").select("position", { count: "exact", head: true }).eq("round_id", roundId)
        if (bank.error || !bank.count) return unavailable()
        result = { score: ownerAttempt.score, total: bank.count }
      }
      return reply({ round: data, attempt: ownerAttempt ? { deadline: ownerAttempt.deadline, submitted_at: ownerAttempt.submitted_at } : null,
        leaderboardReleased, result, serverNow: now.toISOString() })
    }
    let result
    if (body.action === "start") {
      result = await db.rpc("unibix_cbt_start", { p_round: roundId, p_user: who.userId })
    } else {
      if (typeof body.attemptId !== "string" || !uidPattern.test(body.attemptId) ||
          !body.answers || typeof body.answers !== "object" || Array.isArray(body.answers)) return invalid()
      const entries = Object.entries(body.answers)
      if (entries.length > 30 || entries.some(([k,v]) => !/^(?:[1-9]|[12][0-9]|30)$/.test(k) ||
          typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 4)) return invalid()
      result = await db.rpc("unibix_cbt_submit", {
        p_round: roundId, p_user: who.userId, p_attempt: body.attemptId, p_answers: body.answers,
      })
    }
    if (result.error || !result.data) {
      const known = result.error?.code === "P0001" ? (Object.hasOwn(errors, result.error.message) ? errors[result.error.message] : null) : null
      return known ? reply({ error: known[0] }, known[1]) : unavailable()
    }
    return reply({ ...result.data, serverNow: new Date().toISOString() })
  } catch { return unavailable() }
}
