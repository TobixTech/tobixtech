import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"
import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { Resend } from "resend"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const SITE_URL = "https://tobixfuoye.com.ng"
const REVIEW_MS = 10 * 60 * 1000
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const EMAIL = /^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/
const HEADERS = { "Cache-Control": "private, no-store, max-age=0", "Referrer-Policy": "no-referrer" }
const APPROVAL_DOMAIN = "tobix:drops:email-approval:v1:"
const FORM_KEYS = new Set(["award_id", "approved", "preview_token"])

type DB = ReturnType<typeof createServiceClient>
type NotifyState = "pending" | "sent" | "failed" | "unknown"
type MailConfig = {
  reviewKey: Buffer
  providerKey: string
  suppressionKey: string
  from: string
  replyTo: string
}
type Draft = {
  award_id: string
  actor_id: string
  user_id: string
  assigned_at: string
  to: string
  from: string
  reply_to: string
  subject: string
  body: string
  html: string
}
type JsonObject = Record<string, unknown>
type DraftResult = { response: NextResponse; draft?: never } | { response?: never; draft: Draft }
const HTML_ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: HEADERS })
}

function fail(status: number, code: string, error: string, state?: NotifyState) {
  return json({ ok: false, code, error, ...(state ? { state } : {}) }, status)
}

const unavailable = () => fail(503, "email_unavailable",
  "Drops email is unavailable. The in-app award is unchanged.")
const ineligible = () => fail(409, "recipient_ineligible",
  "The assigned account is not eligible for this optional email. The in-app award is unchanged.")
const reviewAgain = () => fail(409, "preview_invalid",
  "This email preview has expired or changed. Open a fresh preview before approving.")
const unknown = () => fail(503, "delivery_unknown",
  "Email acceptance could not be verified. Do not retry this award until it is checked in the provider dashboard.", "unknown")

function existingAttempt(state: unknown) {
  const safe = state === "sent" || state === "failed" || state === "pending" || state === "unknown" ? state : "unknown"
  return fail(409, "notification_exists", "This award already has a protected email attempt. It will not be sent again.", safe)
}

function readConfig(): MailConfig | null {
  if (process.env.DROPS_EMAIL_ENABLED === "false") return null
  const encoded = process.env.DROPS_CLAIMS_KEY?.trim() ?? ""
  if (!/^(?:[A-Za-z0-9+/]{43}=|[A-Za-z0-9_-]{43})$/.test(encoded)) return null
  const claimKey = Buffer.from(encoded, "base64")
  if (claimKey.length !== 32) return null
  // Use a domain-specific derived key, not the AES claim-encryption key.
  const reviewKey = createHmac("sha256", claimKey).update("tobix:drops:email-review-key:v1").digest()
  const providerKey = process.env.RESEND_API_KEY
  const suppressionKey = process.env.DROPS_RESEND_SUPPRESSIONS_API_KEY || providerKey
  const from = process.env.RESEND_FROM_EMAIL || "Tobix Technology <noreply@tobixfuoye.com.ng>"
  const replyTo = (process.env.RESEND_REPLY_TO || "support@tobixfuoye.com.ng").trim()
  if (!providerKey || !suppressionKey ||
      !from.trim() || from.length > 320 || /[\r\n]/.test(from) || !validEmail(replyTo)) return null
  return { reviewKey, providerKey, suppressionKey, from, replyTo }
}

function validEmail(value: string) {
  return value.length <= 254 && EMAIL.test(value)
}

function normalizeEmail(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : ""
}

function parseAwardId(value: unknown) {
  return typeof value === "string" && UUID.test(value) ? value.toLowerCase() : null
}

function safeObject(value: unknown): JsonObject | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as JsonObject : null
}

function esc(value: string) {
  return value.replace(/[&<>"']/g, char => HTML_ENTITIES[char] ?? char)
}

// User identity and gift details never appear in the message. The UUID in
// the canonical link is a lookup key only, not a claim bearer credential.
function makeMessage(awardId: string) {
  const claimLink = `${SITE_URL}/drops?award=${awardId}`
  const prefs = `${SITE_URL}/notification-preferences`
  const paragraphs = [
    "A TobixFuoye Drop is ready for you.",
    "Sign in with the account assigned to the Drop to view and claim it:",
    claimLink,
    "You can change optional email preferences here:",
    prefs,
    "TobixFuoye",
  ]
  return {
    subject: "A TobixFuoye Drop is ready",
    body: paragraphs.join("\n\n"),
    html: `<!doctype html><html lang="en"><body>${paragraphs.map(text =>
      text === claimLink || text === prefs
        ? `<p><a href="${esc(text)}">${esc(text)}</a></p>`
        : `<p>${esc(text)}</p>`).join("")}</body></html>`,
  }
}

function signature(key: Buffer, expiry: number, draft: Draft) {
  return createHmac("sha256", key).update(APPROVAL_DOMAIN).update(
    JSON.stringify([
      expiry, draft.actor_id, draft.award_id, draft.user_id, draft.assigned_at,
      draft.to, draft.from, draft.reply_to, draft.subject, draft.body, draft.html,
    ]),
  ).digest("hex")
}

function approveToken(key: Buffer, token: unknown, draft: Draft) {
  if (typeof token !== "string" || !/^\d{13}\.[0-9a-f]{64}$/.test(token)) return false
  const [time, mac] = token.split(".")
  const expiry = Number(time)
  const now = Date.now()
  return expiry > now && expiry <= now + REVIEW_MS &&
    timingSafeEqual(Buffer.from(mac, "hex"), Buffer.from(signature(key, expiry, draft), "hex"))
}

async function actor() {
  const session = await createClient()
  const { data: { user }, error } = await session.auth.getUser()
  return !error && user && hasTrustedAdminRole(user) ? user : null
}

async function findAttempt(db: DB, awardId: string) {
  return db.from("drops_notifications").select("state").eq("award_id", awardId).maybeSingle()
}

async function getDraft(db: DB, actorId: string, awardId: string, config: MailConfig): Promise<DraftResult> {
  const { data: settings, error: settingsError } = await db.from("drops_settings")
    .select("enabled,email_enabled").eq("id", 1).maybeSingle()
  if (settingsError || !settings) return { response: unavailable() }
  if (settings.enabled !== true) {
    return { response: fail(409, "drops_disabled", "Drops is disabled. No email was sent.") }
  }

  if (settings.email_enabled !== true) {
    return { response: fail(409, "drops_email_disabled", "Optional Drops email is off. No email was sent.") }
  }

  const { data: award, error: awardError } = await db.from("drops_awards")
    .select("id,user_id,status,recipient_email,assigned_at").eq("id", awardId).maybeSingle()
  if (awardError) return { response: unavailable() }
  if (!award || award.status !== "assigned" || typeof award.assigned_at !== "string" ||
      !parseAwardId(award.user_id)) {
    return { response: fail(409, "award_unavailable", "The award is not currently available to notify.") }
  }
  const userId = String(award.user_id)
  const { data: { user }, error: authError } = await db.auth.admin.getUserById(userId)
  if (authError) return { response: unavailable() }
  const to = normalizeEmail(user?.email)
  if (!user || user.id !== userId || !user.email_confirmed_at || user.is_anonymous === true ||
      !validEmail(to) || normalizeEmail(award.recipient_email) !== to) return { response: ineligible() }
  const bannedUntil = (user as typeof user & { banned_until?: string | null }).banned_until
  if (bannedUntil && !(new Date(bannedUntil).getTime() <= Date.now())) return { response: ineligible() }

  // Match Email Studio's explicit opt-in gate by the canonical verified
  // email. The existing preference centre stores choice on the email key;
  // drops_awards and auth.admin.getUserById already bind it to this user.
  const { data: pref, error: prefError } = await db.from("email_preferences")
    .select("opted_in,consent_source").eq("email", to).maybeSingle()
  if (prefError) return { response: unavailable() }
  if (pref?.opted_in !== true || pref?.consent_source !== "student_opt_in") {
    return { response: ineligible() }
  }

  const draft: Draft = {
    award_id: awardId, actor_id: actorId, user_id: userId, assigned_at: award.assigned_at,
    to, from: config.from, reply_to: config.replyTo, ...makeMessage(awardId),
  }
  return { draft }
}

// Query the same sending account's read-only suppression API. An auth,
// transport or unexpected provider response is not proof of no suppression.
async function checkSuppression(to: string, key: string): Promise<"clear" | "blocked" | "unavailable"> {
  try {
    const result = await fetch(`https://api.resend.com/suppressions/${encodeURIComponent(to)}`, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4_500),
    })
    const payload = safeObject(await result.json().catch(() => null))
    if (result.ok && payload?.object === "suppression" && normalizeEmail(payload.email) === to) return "blocked"
    if (result.status === 404 && payload?.name === "not_found") return "clear"
    return "unavailable"
  } catch {
    return "unavailable"
  }
}

async function finishAttempt(db: DB, awardId: string, actorId: string, state: NotifyState, providerId?: string) {
  const { data, error } = await db.from("drops_notifications")
    .update({ state, provider_id: providerId ?? null, updated_at: new Date().toISOString() })
    .eq("award_id", awardId).eq("actor_id", actorId).eq("state", "pending").select("state").maybeSingle()
  return !error && data?.state === state
}

export async function GET(req: NextRequest) {
  try {
    const admin = await actor()
    if (!admin) return fail(403, "forbidden", "Administrator access is required.")
    const awardId = parseAwardId(req.nextUrl.searchParams.get("award_id"))
    if (!awardId) return fail(400, "invalid_request", "Choose one assigned award to preview.")
    const config = readConfig()
    if (!config) return unavailable()
    const db = createServiceClient()
    const result = await getDraft(db, admin.id, awardId, config)
    if (!result.draft) return result.response
    const attempt = await findAttempt(db, awardId)
    if (attempt.error) return unavailable()
    if (attempt.data) return existingAttempt(attempt.data.state)
    const expiry = Date.now() + REVIEW_MS
    const { to, from, reply_to, subject, body } = result.draft
    return json({
      ok: true, award_id: awardId, to, from, reply_to, subject, body,
      preview_token: expiry + "." + signature(config.reviewKey, expiry, result.draft),
      expires_at: new Date(expiry).toISOString(),
    })
  } catch {
    return unavailable()
  }
}

export async function POST(req: NextRequest) {
  let reservation: { db: DB; awardId: string; actorId: string } | undefined
  let submitted = false
  try {
    if (req.headers.get("origin") !== req.nextUrl.origin ||
        req.headers.get("sec-fetch-site") === "cross-site" ||
        req.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
      return fail(403, "forbidden", "Use the same-site Drops email approval screen.")
    }
    const admin = await actor()
    if (!admin) return fail(403, "forbidden", "Administrator access is required.")
    const payload = safeObject(await req.json().catch(() => null))
    const awardId = parseAwardId(payload?.award_id)
    if (!payload || Object.keys(payload).some(key => !FORM_KEYS.has(key)) ||
        !awardId || payload.approved !== true || typeof payload.preview_token !== "string") {
      return fail(400, "invalid_request", "An exact email preview and explicit approval are required.")
    }
    const config = readConfig()
    if (!config) return unavailable()
    const db = createServiceClient()
    const initial = await getDraft(db, admin.id, awardId, config)
    if (!initial.draft) return initial.response
    if (!approveToken(config.reviewKey, payload.preview_token, initial.draft)) return reviewAgain()

    const attempt = await findAttempt(db, awardId)
    if (attempt.error) return unavailable()
    if (attempt.data) return existingAttempt(attempt.data.state)
    const suppression = await checkSuppression(initial.draft.to, config.suppressionKey)
    if (suppression === "blocked") {
      return fail(409, "suppressed", "The provider suppresses this address. No email was sent.")
    }
    if (suppression !== "clear") return unavailable()

    // The unique award_id reservation is durable. Never override a pending,
    // failed, unknown, or sent row, even when the request itself times out.
    const locked = await db.from("drops_notifications")
      .insert({ award_id: awardId, actor_id: admin.id, state: "pending" })
      .select("state").single()
    if (locked.error?.code === "23505") {
      const earlier = await findAttempt(db, awardId)
      return existingAttempt(earlier.data?.state)
    }
    if (locked.error || locked.data?.state !== "pending") return unavailable()
    reservation = { db, awardId, actorId: admin.id }

    // Re-check live Drops enablement, award status, identity and opt-in after
    // reservation, immediately before submitting the identical draft.
    const final = await getDraft(db, admin.id, awardId, config)
    if (!final.draft || !approveToken(config.reviewKey, payload.preview_token, final.draft)) {
      await finishAttempt(db, awardId, admin.id, "failed")
      return final.response ?? reviewAgain()
    }

    const draft = final.draft
    submitted = true
    // The Resend account still enforces its own live suppression list,
    // including changes after the preflight.
    const { data, error } = await new Resend(config.providerKey).emails.send({
      from: draft.from, to: [draft.to], subject: draft.subject, html: draft.html,
      text: draft.body, replyTo: draft.reply_to,
    }, { idempotencyKey: `tobix-drops-notify-${awardId}` })
    if (error || typeof data?.id !== "string" || !data.id) {
      // A provider/intermediary failure can be ambiguous. Keep a terminal
      // unknown row rather than retry or relaying raw provider diagnostics.
      await finishAttempt(db, awardId, admin.id, "unknown")
      return unknown()
    }
    if (!(await finishAttempt(db, awardId, admin.id, "sent", data.id))) return unknown()
    return json({ ok: true, state: "sent", accepted: true, message: "Accepted by email provider. Delivery is not confirmed." })
  } catch {
    if (reservation) {
      try { await finishAttempt(reservation.db, reservation.awardId, reservation.actorId, submitted ? "unknown" : "failed") } catch { /* Durable pending protects against retry. */ }
    }
    return submitted ? unknown() : unavailable()
  }
}
