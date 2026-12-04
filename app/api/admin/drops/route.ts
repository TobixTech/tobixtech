import { createDecipheriv } from "node:crypto"
import { NextResponse } from "next/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const HEADERS = { "Cache-Control": "private, no-store, max-age=0" }
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const EMAIL = /^[^\s@<>]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i
const IMAGE = /^\/(?:[a-z0-9_-]+\/){0,8}[a-z0-9_-]+\.(?:png|jpe?g|webp|avif|gif)$/i
const MEDIA = /^\/api\/media\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i
const GIFT_FIELDS = "id,title,description,kind,image_url,sponsor,quantity,awarded_count,is_active"
const AWARD_FIELDS = "id,gift_id,recipient_email,mode,status,assigned_at,claimed_at,fulfilled_at"
const GIFT_KINDS = ["delivery", "cash", "airtime", "data", "sponsored"] as const

type GiftKind = typeof GIFT_KINDS[number]
type GiftRow = {
  id: string; title: string; description: string; kind: GiftKind; image_url: string | null
  sponsor: string | null; quantity: number; awarded_count: number; is_active: boolean
}
type AwardRow = {
  id: string; gift_id: string; recipient_email: string; mode: "manual" | "activity"
  status: "assigned" | "claimed" | "fulfilled"; assigned_at: string
  claimed_at: string | null; fulfilled_at: string | null
}
type PrivateField = "phone" | "address" | "bank_name" | "account_name" | "account_number"

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: HEADERS })
}

async function requireAdmin() {
  const session = await createClient()
  const { data: { user }, error } = await session.auth.getUser()
  return !error && user && !user.is_anonymous && hasTrustedAdminRole(user) ? user : null
}

function validOrigin(request: Request) {
  const origin = request.headers.get("origin")
  return request.headers.get("sec-fetch-site") !== "cross-site" && (!origin || origin === new URL(request.url).origin)
}

async function bodyObject(request: Request): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get("content-length")) > 8192) return null
  try {
    const text = await request.text()
    if (Buffer.byteLength(text) > 8192) return null
    const body: unknown = JSON.parse(text)
    return body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : null
  } catch {
    return null
  }
}

function asUuid(value: unknown) {
  return typeof value === "string" && UUID.test(value) ? value.toLowerCase() : null
}

function boundedText(value: unknown, max: number, required = false) {
  if (value === undefined || value === null) return required ? undefined : ""
  if (typeof value !== "string") return undefined
  const text = value.trim()
  if (text.length > max || (required && !text.length) || /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/.test(text)) return undefined
  return text
}

function imagePath(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") return null
  if (typeof value !== "string") return undefined
  const raw = value.trim()
  if (!raw) return null
  if (raw.length > 1200 || /[\s\\%\u0000-\u001f\u007f]/.test(raw) || raw.startsWith("//")) return undefined
  let url: URL
  try {
    url = new URL(raw, "https://tobixfuoye.com.ng")
  } catch {
    return undefined
  }
  if (!raw.startsWith("/") && !raw.startsWith("https://")) return undefined
  if (!["https://tobixfuoye.com.ng", "https://www.tobixfuoye.com.ng"].includes(url.origin)
    || url.username || url.password || url.search || url.hash) return undefined
  return IMAGE.test(url.pathname) || MEDIA.test(url.pathname) ? url.pathname : undefined
}

function giftSummary(gift: GiftRow) {
  return { ...gift, remaining: Math.max(0, gift.quantity - gift.awarded_count) }
}

function maskedEmail(email: string) {
  const index = email.lastIndexOf("@")
  if (index < 1) return "***"
  return [...email.slice(0, index)][0] + "***" + email.slice(index)
}

function claimKey() {
  const encoded = process.env.DROPS_CLAIMS_KEY?.trim() ?? ""
  if (!/^(?:[A-Za-z0-9+/]{43}=|[A-Za-z0-9_-]{43})$/.test(encoded)) return null
  const key = Buffer.from(encoded, "base64")
  return key.length === 32 ? key : null
}

function revealedDetails(sealed: string, key: Buffer, awardId: string, userId: string, kind: GiftKind) {
  if (sealed.length > 8192 || !/^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$/.test(sealed)) return null
  const [, iv, tag, encrypted] = sealed.split(".")
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"))
  decipher.setAAD(Buffer.from("drops:v1:" + awardId + ":" + userId + ":" + kind))
  decipher.setAuthTag(Buffer.from(tag, "base64url"))
  const value: unknown = JSON.parse(Buffer.concat([
    decipher.update(Buffer.from(encrypted, "base64url")), decipher.final(),
  ]).toString("utf8"))
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const raw = value as Record<string, unknown>
  const names: PrivateField[] = kind === "delivery" ? ["phone", "address"]
    : kind === "cash" ? ["bank_name", "account_name", "account_number"]
    : kind === "data" || kind === "airtime" ? ["phone"] : []
  const details: Partial<Record<PrivateField, string>> = {}
  for (const field of names) {
    const text = boundedText(raw[field], field === "address" ? 450 : 120, true)
    if (!text || /[\n\t]/.test(text)) return null
    if (field === "phone" && !/^\+?[0-9]{10,15}$/.test(text)) return null
    if (field === "account_number" && !/^\d{10}$/.test(text)) return null
    details[field] = text
  }
  return details
}

function rpcError(error: { message?: string }) {
  switch (error.message) {
    case "DROP_ADMIN_REQUIRED": return json({ error: "Unauthorized" }, 401)
    case "DROP_DISABLED": return json({ error: "Drops are off. Enable them before assigning an award." }, 409)
    case "DROP_GIFT_UNAVAILABLE": return json({ error: "This gift is not available." }, 404)
    case "DROP_OUT_OF_STOCK": return json({ error: "No awards remain for this gift." }, 409)
    case "DROP_RECIPIENT_UNAVAILABLE": return json({ error: "No eligible registered account matches that email." }, 404)
    case "DROP_NO_ACTIVITY_RECIPIENT": return json({ error: "No eligible student has submitted recent qualifying practice." }, 409)
    case "DROP_ALREADY_AWARDED": return json({ error: "This account has an open award or is still within the 30-day cooldown." }, 409)
    case "DROP_AWARD_NOT_CLAIMED": return json({ error: "Only a claimed award can be marked fulfilled." }, 409)
    case "DROP_BAD_MODE": return json({ error: "Choose a valid assignment mode." }, 400)
    default: return json({ error: "Drops could not be updated right now." }, 500)
  }
}

export async function GET() {
  try {
    if (!await requireAdmin()) return json({ error: "Unauthorized" }, 401)
    const db = createServiceClient()
    const [settings, gifts, awards] = await Promise.all([
      db.from("drops_settings").select("enabled,email_enabled").eq("id", 1).maybeSingle(),
      db.from("drops_gifts").select(GIFT_FIELDS).order("created_at", { ascending: false }).limit(200),
      db.from("drops_awards").select(AWARD_FIELDS).order("assigned_at", { ascending: false }).limit(250),
    ])
    if (settings.error || gifts.error || awards.error) return json({ error: "Unable to load Drops." }, 503)
    const giftRows = (gifts.data ?? []) as unknown as GiftRow[]
    const giftById = new Map(giftRows.map(gift => [gift.id, gift]))
    // Every relevant recently issued gift should be resolvable even if the
    // operator has created more than the displayed gift page.
    const awardRows = (awards.data ?? []) as unknown as AwardRow[]
    const otherGiftIds = [...new Set(awardRows.map(award => award.gift_id))].filter(id => !giftById.has(id))
    for (let offset = 0; offset < otherGiftIds.length; offset += 50) {
      const extra = await db.from("drops_gifts").select(GIFT_FIELDS).in("id", otherGiftIds.slice(offset, offset + 50))
      if (extra.error) return json({ error: "Unable to load Drops." }, 503)
      for (const gift of (extra.data ?? []) as unknown as GiftRow[]) giftById.set(gift.id, gift)
    }
    const notificationStates = new Map<string, "pending" | "sent" | "failed" | "unknown">()
    const recentIds = awardRows.map(award => award.id)
    for (let offset = 0; offset < recentIds.length; offset += 50) {
      const found = await db.from("drops_notifications").select("award_id,state").in("award_id", recentIds.slice(offset, offset + 50))
      if (found.error) return json({ error: "Unable to load Drops." }, 503)
      for (const entry of found.data ?? []) {
        if (["pending", "sent", "failed", "unknown"].includes(entry.state)) notificationStates.set(entry.award_id, entry.state)
      }
    }
    return json({
      enabled: settings.data?.enabled === true,
      email_enabled: settings.data?.email_enabled === true,
      gifts: giftRows.map(giftSummary),
      awards: awardRows.map(({ recipient_email, ...award }) => ({
        ...award,
        masked_email: maskedEmail(recipient_email),
        title: giftById.get(award.gift_id)?.title ?? "Gift",
        kind: giftById.get(award.gift_id)?.kind ?? null,
        notification_state: notificationStates.get(award.id) ?? null,
      })),
    })
  } catch {
    return json({ error: "Unable to load Drops." }, 503)
  }
}

export async function POST(request: Request) {
  if (!validOrigin(request)) return json({ error: "Invalid request origin." }, 403)
  try {
    const admin = await requireAdmin()
    if (!admin) return json({ error: "Unauthorized" }, 401)
    const body = await bodyObject(request)
    if (!body || typeof body.action !== "string") return json({ error: "Invalid Drops request." }, 400)
    const db = createServiceClient()

    if (body.action === "settings") {
      const changes: { enabled?: boolean; email_enabled?: boolean } = {}
      if (body.enabled !== undefined) {
        if (typeof body.enabled !== "boolean") return json({ error: "Choose a valid Drops setting." }, 400)
        changes.enabled = body.enabled
      }
      if (body.email_enabled !== undefined) {
        if (typeof body.email_enabled !== "boolean") return json({ error: "Choose a valid email setting." }, 400)
        changes.email_enabled = body.email_enabled
      }
      if (!Object.keys(changes).length) return json({ error: "Choose a Drops setting to update." }, 400)
      const { data, error } = await db.from("drops_settings").update({
        ...changes, updated_by: admin.id, updated_at: new Date().toISOString(),
      }).eq("id", 1).select("enabled,email_enabled").maybeSingle()
      if (error || !data || (changes.enabled !== undefined && data.enabled !== changes.enabled)
        || (changes.email_enabled !== undefined && data.email_enabled !== changes.email_enabled)) {
        return json({ error: "Drops settings could not be saved." }, 500)
      }
      return json({ enabled: data.enabled, email_enabled: data.email_enabled })
    }

    if (body.action === "create") {
      const title = boundedText(body.title, 120, true)
      const description = boundedText(body.description, 1200)
      const sponsor = boundedText(body.sponsor, 120)
      const image_url = imagePath(body.image_url)
      const kind = body.kind as GiftKind
      const quantity = body.quantity
      if (!title || description === undefined || sponsor === undefined || image_url === undefined
        || !GIFT_KINDS.includes(kind) || typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
        return json({ error: "Choose a title, valid gift type, stock from 1 to 1,000, and an optional first-party image." }, 400)
      }
      const mediaId = image_url && MEDIA.exec(image_url)?.[1]
      if (mediaId) {
        const { data: media, error: mediaError } = await db.from("media_assets")
          .select("visibility,status,mime_type,r2_ready,b2_ready").eq("id", mediaId.toLowerCase()).maybeSingle()
        if (mediaError || media?.visibility !== "public" || media.status !== "ready"
          || !["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif"].includes(media.mime_type)
          || (!media.r2_ready && !media.b2_ready)) return json({ error: "Choose an existing public, ready image." }, 400)
      }
      const { data, error } = await db.from("drops_gifts")
        .insert({ title, description, kind, image_url, sponsor: sponsor || null, quantity, created_by: admin.id })
        .select(GIFT_FIELDS).single()
      if (error || !data) return json({ error: "This gift could not be saved." }, 500)
      return json({ gift: giftSummary(data as unknown as GiftRow) }, 201)
    }

    if (body.action === "gift_status") {
      const giftId = asUuid(body.gift_id)
      if (!giftId || typeof body.is_active !== "boolean") return json({ error: "Choose a gift and availability status." }, 400)
      const { data, error } = await db.from("drops_gifts").update({ is_active: body.is_active }).eq("id", giftId)
        .select(GIFT_FIELDS).maybeSingle()
      if (error) return json({ error: "This gift could not be updated." }, 500)
      if (!data) return json({ error: "This gift was not found." }, 404)
      const gift = data as unknown as GiftRow
      if (gift.is_active !== body.is_active) return json({ error: "The update could not be verified." }, 500)
      return json({ gift: giftSummary(gift) })
    }

    if (body.action === "assign") {
      const giftId = asUuid(body.gift_id)
      const mode = body.mode
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
      if (!giftId || (mode !== "manual" && mode !== "activity")
        || (mode === "manual" && (!EMAIL.test(email) || email.length > 254))
        || (mode === "activity" && email)) return json({ error: "Choose a gift and one valid recipient method." }, 400)
      const result = await db.rpc("drops_assign", { p_actor: admin.id, p_gift_id: giftId, p_mode: mode, p_email: mode === "manual" ? email : null })
      if (result.error) return rpcError(result.error)
      const id = asUuid(result.data)
      if (!id) return json({ error: "The assignment could not be verified." }, 500)
      // Assignment reserves stock only. No message, order or payment is sent.
      return json({ award_id: id }, 201)
    }

    if (body.action === "details") {
      const awardId = asUuid(body.award_id)
      if (!awardId) return json({ error: "Invalid award ID." }, 400)
      const privateAward = await db.from("drops_awards").select("id,user_id,gift_id,status,claim_payload")
        .eq("id", awardId).eq("status", "claimed").maybeSingle()
      if (privateAward.error) return json({ error: "The claim details could not be retrieved." }, 500)
      if (!privateAward.data) return json({ error: "This award does not have an active claim." }, 404)
      const sealed = privateAward.data.claim_payload
      if (sealed === null) return json({ details: null })
      const item = await db.from("drops_gifts").select("kind").eq("id", privateAward.data.gift_id).maybeSingle()
      if (item.error || !item.data || !GIFT_KINDS.includes(item.data.kind)) {
        return json({ error: "The claim details could not be verified." }, 500)
      }
      const key = claimKey()
      if (!key) return json({ error: "Private fulfilment details are temporarily unavailable." }, 503)
      const details = revealedDetails(sealed, key, awardId, privateAward.data.user_id, item.data.kind)
      if (!details) return json({ error: "The claim details could not be verified." }, 500)
      return json({ details })
    }

    if (body.action === "fulfill") {
      const id = asUuid(body.award_id)
      if (!id) return json({ error: "Invalid award ID." }, 400)
      const result = await db.rpc("drops_fulfill", { p_actor: admin.id, p_award_id: id })
      if (result.error) return rpcError(result.error)
      if (result.data !== id) return json({ error: "Fulfilment could not be verified." }, 500)
      // Only records manual completion and clears stored delivery/payment details.
      return json({ award_id: id, status: "fulfilled" })
    }
    return json({ error: "Unknown Drops action." }, 400)
  } catch {
    // Never log request bodies, raw database errors, or private claim values.
    return json({ error: "Drops could not be updated right now." }, 500)
  }
}
