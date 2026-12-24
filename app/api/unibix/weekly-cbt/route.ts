import { readWeeklyLaunch } from "@/lib/unibix/launch-controls"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { mobileIdentity, uidPattern, type MobileIdentity } from "@/lib/unibix/identity"
import { ownedProfile } from "@/lib/unibix/profile"
import { projectReleasedStandings } from "@/lib/unibix/weekly-cbt-released"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const reply = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } })
const unavailable = () => reply({ error: "The challenge is unavailable right now." }, 503)
const invalid = () => reply({ error: "Invalid challenge request." }, 400)
const errors: Record<string, [string, number]> = {
  round_not_open: ["The challenge is not open.", 409],
  round_paused: ["The challenge is paused. Your remaining time is frozen; wait for staff to resume.", 409],
  entry_closed: ["There is no longer enough time to start a new attempt.", 409],
  attempt_finished: ["This attempt has already ended.", 409],
  attempt_closed: ["This attempt has expired.", 409],
  attempt_not_found: ["Attempt not found.", 404],
  invalid_answers: ["Check your answers before submitting.", 400],
  invalid_track: ["Choose an available challenge track.", 400],
  track_not_found: ["Choose an available challenge track.", 404],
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
    if (!body || !["status", "start", "submit", "leaderboard", "save", "signal"].includes(typeof body.action === "string" ? body.action : "")) return invalid()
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
    // The builder uses its own protected snapshots. Existing rounds keep their original RPCs.
    // A missing column is not silently treated as a legacy round: deploy the migration first.
    const mode = await db.from("unibix_cbt_rounds").select("builder_version").eq("id", roundId).maybeSingle()
    if (mode.error || !mode.data) return unavailable()
    if (body.trackId !== undefined && (typeof body.trackId !== "string" || !uidPattern.test(body.trackId))) return invalid()
    if (mode.data.builder_version === 1) {
      // Old installed apps only save locally. Never enrol them into a builder attempt.
      if (body.action === "start" && typeof body.trackId !== "string")
        return reply({error:"Update UniBix or open app.unibix.com.ng/weekly-cbt in your browser to join this challenge."},426)
      const track = body.trackId ?? null
      if (body.sessionId !== undefined && (typeof body.sessionId !== "string" || !uidPattern.test(body.sessionId))) return invalid()
      const session = body.sessionId ?? null
      let result
      switch (body.action) {
        case "status":
          result = await db.rpc("unibix_cbt_builder_status", {p_round:roundId,p_user:who.userId,p_track:track})
          break
        case "leaderboard":
          result = await db.rpc("unibix_cbt_released_standings", {p_round:roundId,p_track:track})
          break
        case "start":
          result = await db.rpc("unibix_cbt_builder_start", {p_round:roundId,p_user:who.userId,p_track:track,p_session:session})
          break
        default: {
          if (typeof body.attemptId !== "string" || !uidPattern.test(body.attemptId)) return invalid()
          const common = {p_round:roundId,p_user:who.userId,p_track:track,p_attempt:body.attemptId,p_session:session}
          if (body.action === "signal") {
            if (typeof body.kind !== "string" || !["background","foreground","copy"].includes(body.kind)) return invalid()
            result = await db.rpc("unibix_cbt_builder_signal", {...common,p_kind:body.kind})
          } else {
            if (!body.answers || typeof body.answers !== "object" || Array.isArray(body.answers)) return invalid()
            const entries = Object.entries(body.answers)
            if (entries.length > 30 || entries.some(([k,v]) => !/^(?:[1-9]|[12][0-9]|30)$/.test(k) ||
                typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 4)) return invalid()
            result = await db.rpc(body.action === "save" ? "unibix_cbt_builder_save" : "unibix_cbt_builder_submit", {...common,p_answers:body.answers})
          }
        }
      }
      if (result.error || (result.data == null && body.action !== "leaderboard")) {
        const known = result.error?.code === "P0001" ? (Object.hasOwn(errors, result.error.message) ? errors[result.error.message] : null) : null
        return known ? reply({ error: known[0] }, known[1]) : unavailable()
      }
      const value = result.data
      const serverNow = new Date().toISOString()
      // Defense in depth: even a future RPC returning extra columns won't expose answer keys.
      const attempt = (a:any) => a ? {deadline:a.deadline,submitted_at:a.submitted_at} : null
      const score = (r:any) => r ? {score:r.score,total:r.total} : null
      if (body.action === "leaderboard") {
        const board=projectReleasedStandings(value)
        return reply({standings:board?.standings??null,serverNow})
      }
      if (body.action === "status") {
        const r=value.round
        if (!r || r.state==="draft") return reply({error:"No weekly challenge is available."},404)
        return reply({round:{id:r.id,title:r.title,state:r.state,opens_at:r.opens_at,closes_at:r.closes_at,ended_at:r.ended_at,paused_at:r.paused_at,scheduled_closes_at:r.scheduled_closes_at,duration_seconds:r.duration_seconds,questionCount:r.questionCount},
          requiresTrackSelection:true,trackId:value.trackId,attempt:attempt(value.attempt),leaderboardReleased:value.leaderboardReleased===true,
          result:value.leaderboardReleased===true?score(value.result):null,
          tracks:Array.isArray(value.tracks)?value.tracks.map((t:any)=>({id:t.id,title:t.title,kind:t.kind,prizeEligible:t.prizeEligible,questionCount:t.questionCount,duration_seconds:t.duration_seconds,attempt:attempt(t.attempt),result:value.leaderboardReleased===true?score(t.result):null})):[],serverNow})
      }
      if (body.action==="start" || body.action==="save" || body.action==="submit") {
        const answers = value.answers && typeof value.answers === "object" ? Object.fromEntries(Object.entries(value.answers).filter(([k,v])=>/^(?:[1-9]|[12][0-9]|30)$/.test(k)&&Number.isInteger(v)&&Number(v)>=1&&Number(v)<=4)) : {}
        return reply({attemptId:value.attemptId,trackId:value.trackId,deadline:value.deadline,submittedAt:value.submittedAt,submitted_at:value.submitted_at,
          ...(body.action==="start"&&Array.isArray(value.questions)?{questions:value.questions.map(({position,prompt,options}:{position:number,prompt:string,options:string[]})=>({position,prompt,options}))}:{}),
          answers,serverNow})
      }
      return reply({recorded:true,serverNow})
    }
    if (body.trackId !== undefined || body.action === "save" || body.action === "signal") return invalid()
    if (body.action === "leaderboard") {
      const { data, error } = await db.rpc("unibix_cbt_released_standings", { p_round: roundId,p_track:null })
      if (error) return unavailable()
      const board=projectReleasedStandings(data)
      return reply({standings:board?.standings??null})
    }
    if (body.action === "status") {
      const { data, error } = await db.from("unibix_cbt_rounds")
        .select("id,title,state,opens_at,closes_at,duration_seconds,ended_at,paused_at,effective_closes_at").eq("id", roundId).maybeSingle()
      if (error) return unavailable()
      if (!data || data.state === "draft") return reply({ error: "No weekly challenge is available." }, 404)
      const now = new Date()
      const [attempt, released] = await Promise.all([
        db.from("unibix_cbt_round_attempts").select("deadline,submitted_at,score").eq("round_id", roundId).eq("user_id", who.userId).maybeSingle(),
        data.state === "closed" && Date.parse(data.ended_at ?? data.effective_closes_at ?? data.closes_at) <= now.getTime()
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
      const paused=data.paused_at!=null&&data.state==="open"
      const freezeOffset=paused?Math.max(0,now.getTime()-Date.parse(data.paused_at)):0
      const close=new Date(Date.parse(data.effective_closes_at??data.closes_at)+freezeOffset).toISOString()
      const round={id:data.id,title:data.title,state:paused?"paused":data.state,opens_at:data.opens_at,closes_at:close,scheduled_closes_at:data.closes_at,ended_at:data.ended_at,paused_at:data.paused_at,duration_seconds:data.duration_seconds}
      return reply({ round, attempt: ownerAttempt ? { deadline: ownerAttempt.submitted_at?ownerAttempt.deadline:new Date(Date.parse(ownerAttempt.deadline)+freezeOffset).toISOString(), submitted_at: ownerAttempt.submitted_at } : null,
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
