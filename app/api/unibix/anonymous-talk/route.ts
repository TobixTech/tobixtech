import { launchEnabled } from "@/lib/unibix/launch-controls"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { anonymousTalkReasons, type AnonymousTalkReason, type AnonymousTalkState } from "@/lib/unibix/anonymous-talk-model"
import { mobileIdentity, uidPattern, type MobileIdentity } from "@/lib/unibix/identity"
import { ownedProfile } from "@/lib/unibix/profile"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const cols = "id,parent_id,body,created_at"
const pageSize = 20
const reply = (v: unknown, status = 200) => Response.json(v, {
  status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
})
const fail = (status: number, error: string) => reply({ error }, status)
const unavailable = () => fail(503, "Anonymous Talk is temporarily unavailable.")
const isId = (v: unknown): v is string => typeof v === "string" && uidPattern.test(v)

type Row = { id: string; parent_id: string | null; body: string; created_at: string }
const post = (r: Row) => ({ id: r.id, parentId: r.parent_id, body: r.body, createdAt: r.created_at })
const states = new Set(["pending", "approved", "rejected", "removed"])
const reason = (v: unknown): v is AnonymousTalkReason =>
  typeof v === "string" && Object.prototype.hasOwnProperty.call(anonymousTalkReasons, v)
const decision = (v: unknown): v is "approve" | "reject" | "remove" | "keep" =>
  v === "approve" || v === "reject" || v === "remove" || v === "keep"

function cleanedText(v: unknown) {
  if (typeof v !== "string") return null
  const body = v.normalize("NFKC").replace(/\r\n?/g, "\n").trim()
  if (body.length < 8 || body.length > 800 || /[\u0000-\u0008\u000b-\u001f\u007f\p{Cf}]/u.test(body)) return null
  // Basic tripwires, not a replacement for human review. No attachments or links.
  if (/https?:|www\.|\S+@\S+|\b(?:wa\.me|t\.me|bit\.ly|tinyurl\.com)\b|(?:\d[\s()+.-]*){7,}/iu.test(body)) return null
  return body
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get("content-type")?.match(/^application\/json(?:\s*;|$)/i) ||
      !request.body || Number(request.headers.get("content-length")) > 4096) return null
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
    const value: unknown = JSON.parse(text + decoder.decode())
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null
  } catch { return null }
}

export async function POST(request: Request) {
  const native = request.headers.has("authorization")
  const origin = request.headers.get("origin")
  if (native ? origin !== null : origin !== new URL(request.url).origin ||
      request.headers.get("sec-fetch-site") === "cross-site") return fail(403, "Forbidden.")

  try {
    const v = await readBody(request)
    if (!v || typeof v.action !== "string") return fail(400, "Invalid request.")
    const adminAction = v.action === "moderation" || v.action === "review"
    let who: MobileIdentity | null = null
    if (native) {
      if (adminAction) return fail(403, "Use Tobix Fuoye Admin to review content.")
      const mode = process.env.UNIBIX_MOBILE_MODE
      if (mode !== "live" && mode !== "pilot") return unavailable()
      who = await mobileIdentity(request)
      if (who && mode === "pilot" && !(process.env.UNIBIX_PILOT_EMAILS ?? "")
        .split(",").some(email => email.trim().toLowerCase() === who?.email)) return fail(403, "Pilot access only.")
    } else {
      const auth = await createClient()
      const { data: { user }, error } = await auth.auth.getUser()
      const email = user?.email?.trim().toLowerCase()
      if (!error && user && !user.is_anonymous && user.email_confirmed_at && email && email.length <= 254 && isId(user.id)) {
        if (adminAction && !hasTrustedAdminRole(user)) return fail(403, "Staff access only.")
        who = { userId: user.id, email }
      }
    }
    if (!who) return fail(401, "Sign in with your Tobix Fuoye account.")
    const db = createServiceClient()
    if (!adminAction) {
      if (!await launchEnabled("anonymousTalk", db)) return fail(404, "Anonymous Talk is paused.")
      const owner = await ownedProfile(db, who)
      if (!owner || owner.auth_user_id !== who.userId) return fail(403, "Connect your Tobix Fuoye profile first.")
    }
    if (v.action === "list") {
      if (v.parentId != null && !isId(v.parentId)) return fail(400, "Invalid discussion.")
      const offset = v.offset ?? 0
      if (typeof offset !== "number" || !Number.isSafeInteger(offset) || offset < 0 || offset > 2000)
        return fail(400, "Invalid page.")
      let query = db.from("unibix_anonymous_talk_posts").select(cols).eq("state", "approved")
      let thread
      if (isId(v.parentId)) {
        const result = await db.from("unibix_anonymous_talk_posts").select(cols).eq("id", v.parentId)
          .eq("state", "approved").is("parent_id", null).maybeSingle()
        if (result.error) return unavailable()
        if (!result.data) return fail(404, "This discussion is unavailable.")
        thread = post(result.data)
        query = query.eq("parent_id", v.parentId)
      } else {
        query = query.is("parent_id", null)
      }
      const { data, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false })
        .range(offset, offset + pageSize)
      if (error) return unavailable()
      const list = data ?? []
      return reply({ posts: list.slice(0, pageSize).map(post), thread,
        nextOffset: list.length > pageSize && offset + pageSize <= 2000 ? offset + pageSize : null })
    }
    if (v.action === "mine") {
      const { data, error } = await db.from("unibix_anonymous_talk_posts").select("id,parent_id,body,created_at,state,withdrawn_at")
        .eq("author_uid", who.userId).order("created_at", { ascending: false }).limit(40)
      if (error) return unavailable()
      return reply({ posts: (data ?? []).filter(row => states.has(row.state))
        .map(row => ({ ...post(row), state: row.state as AnonymousTalkState, withdrawn: Boolean(row.withdrawn_at) })) })
    }
    if (v.action === "moderation") {
      const [pending, reports] = await Promise.all([
        db.from("unibix_anonymous_talk_posts").select("id,parent_id,body,created_at,state")
          .eq("state", "pending").order("created_at", { ascending: true }).limit(50),
        db.from("unibix_anonymous_talk_reports")
          .select("reason,unibix_anonymous_talk_posts!inner(id,parent_id,body,created_at,state)")
          .is("resolved_at", null).order("created_at", { ascending: true }).limit(250),
      ])
      if (pending.error || reports.error) return unavailable()
      const grouped = new Map<string, ReturnType<typeof post> & { state: "approved"; reasons: Set<AnonymousTalkReason> }>()
      for (const record of reports.data ?? []) {
        const row = record.unibix_anonymous_talk_posts as unknown as Row & { state: string }
        if (!row?.id || row.state !== "approved" || !reason(record.reason)) continue
        let entry = grouped.get(row.id)
        if (!entry) {
          entry = { ...post(row), state: "approved", reasons: new Set() }
          grouped.set(row.id, entry)
        }
        entry.reasons.add(record.reason)
      }
      return reply({
        pending: (pending.data ?? []).map(row => ({ ...post(row), state: "pending", reasons: [] })),
        reported: [...grouped.values()].map(entry => ({ ...entry, reasons: [...entry.reasons] })),
      })
    }
    if (v.action === "submit") {
      const body = cleanedText(v.body)
      if (!body || (v.parentId != null && !isId(v.parentId)) || (v.requestId !== undefined && !isId(v.requestId)))
        return fail(400, "Use 8–800 characters without contact details or links.")
      const args = { p_actor: who.userId, p_parent: v.parentId ?? null, p_body: body }
      const { data, error } = isId(v.requestId)
        ? await db.rpc("unibix_anonymous_talk_submit_once", { ...args, p_request: v.requestId })
        : await db.rpc("unibix_anonymous_talk_submit", args)
      if (error) return unavailable()
      if (data === "limited") return fail(429, "You’ve reached today’s submission limit.")
      if (data === "not_found") return fail(404, "This discussion is unavailable.")
      if (data === "conflict") return fail(409, "A different message already used this submission reference.")
      if (data === "pending") return reply({ state: "pending" }, 201)
      return typeof data === "string" && (states.has(data) || data === "withdrawn")
        ? reply({ state: data }) : unavailable()
    }
    if (v.action === "withdraw") {
      if (!isId(v.postId)) return fail(400, "Choose a valid submission.")
      const { data, error } = await db.rpc("unibix_anonymous_talk_withdraw", { p_actor: who.userId, p_post: v.postId })
      if (error) return unavailable()
      return data === true ? reply({ withdrawn: true }) : fail(409, "Only an unreviewed submission can be withdrawn.")
    }
    if (v.action === "report") {
      if (!isId(v.postId) || !reason(v.reason)) return fail(400, "Choose a valid report reason.")
      const { data, error } = await db.rpc("unibix_anonymous_talk_report", {
        p_actor: who.userId, p_post: v.postId, p_reason: v.reason,
      })
      if (error) return unavailable()
      if (data === "limited") return fail(429, "You’ve reached today’s report limit.")
      if (data === "not_found") return fail(404, "This post cannot be reported.")
      return data === "reported" ? reply({ reported: true }) : unavailable()
    }
    if (v.action === "review") {
      if (!isId(v.postId) || !decision(v.decision)) return fail(400, "Choose a valid moderation action.")
      const { data, error } = await db.rpc("unibix_anonymous_talk_review", {
        p_actor: who.userId, p_post: v.postId, p_decision: v.decision,
      })
      if (error) return unavailable()
      if (data === "not_found") return fail(404, "This post is unavailable.")
      if (data === "conflict") return fail(409, "The post changed. Refresh the queue.")
      return typeof data === "string" && states.has(data) ? reply({ state: data }) : unavailable()
    }
    return fail(400, "Invalid request.")
  } catch { return unavailable() }
}
