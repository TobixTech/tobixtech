import { createCipheriv, randomBytes } from "node:crypto"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { mobileIdentity } from "@/lib/unibix/identity"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const HEADERS = { "Cache-Control": "private, no-store, max-age=0" }
type GiftKind = "delivery" | "cash" | "airtime" | "data" | "sponsored"
type Gift = { id: string; title: string; description: string; kind: GiftKind; image_url: string | null; sponsor: string | null; is_active: boolean }
type Award = { id: string; gift_id: string; status: "assigned" | "claimed" | "fulfilled" }
type Details = Partial<Record<"phone" | "address" | "bank_name" | "account_name" | "account_number", string>>
const CLAIM_FIELDS = ["phone", "address", "bank_name", "account_name", "account_number"] as const

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: HEADERS })
}

async function signedIn(request: Request) {
  if (request.headers.has("authorization")) {
    const identity = await mobileIdentity(request)
    return identity ? { id: identity.userId } : null
  }
  const session = await createClient()
  const { data: { user }, error } = await session.auth.getUser()
  return error || !user || user.is_anonymous || !user.email_confirmed_at ? null : user
}

function nativeDropsUnavailable(request: Request) {
  return request.headers.has("authorization") && process.env.UNIBIX_NATIVE_DROPS_ENABLED !== "1"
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

function boundedText(value: unknown, min: number, max: number) {
  if (typeof value !== "string") return null
  const text = value.trim()
  return text.length >= min && text.length <= max && !/[\u0000-\u001f\u007f-\u009f]/.test(text) ? text : null
}

function detailsFor(kind: GiftKind, body: Record<string, unknown>): Details | null {
  const keep: readonly string[] = kind === "delivery" ? ["phone", "address"]
    : kind === "cash" ? ["bank_name", "account_name", "account_number"]
    : kind === "airtime" || kind === "data" ? ["phone"] : []
  if (CLAIM_FIELDS.some(field => !keep.includes(field) && body[field] !== undefined && body[field] !== "")) return null
  if (kind === "sponsored") return {}
  if (kind === "cash") {
    const bank_name = boundedText(body.bank_name, 2, 100)
    const account_name = boundedText(body.account_name, 2, 120)
    const account_number = typeof body.account_number === "string" ? body.account_number.trim() : ""
    return bank_name && account_name && /^\d{10}$/.test(account_number) ? { bank_name, account_name, account_number } : null
  }
  const phone = typeof body.phone === "string" && body.phone.length <= 40 ? body.phone.trim().replace(/[\s()-]/g, "") : ""
  if (!/^\+?[0-9]{10,15}$/.test(phone)) return null
  if (kind === "delivery") {
    const supplied = typeof body.address === "string" ? body.address.replace(/[ \t\r\n\u00a0\u2000-\u200a]+/g, " ") : body.address
    const address = boundedText(supplied, 6, 450)
    return address ? { phone, address } : null
  }
  return { phone }
}

function claimKey() {
  const encoded = process.env.DROPS_CLAIMS_KEY?.trim() ?? ""
  if (!/^(?:[A-Za-z0-9+/]{43}=|[A-Za-z0-9_-]{43})$/.test(encoded)) return null
  const key = Buffer.from(encoded, "base64")
  return key.length === 32 ? key : null
}

function seal(details: Details, key: Buffer, awardId: string, userId: string, kind: GiftKind) {
  const nonce = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key, nonce)
  cipher.setAAD(Buffer.from("drops:v1:" + awardId + ":" + userId + ":" + kind))
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(details), "utf8"), cipher.final()])
  return ["v1", nonce.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".")
}

function claimError(error: { message?: string }) {
  if (error.message === "DROP_DISABLED") return json({ error: "Drops are not available right now." }, 409)
  if (error.message === "DROP_AWARD_UNAVAILABLE" || error.message === "DROP_RECIPIENT_UNAVAILABLE") {
    return json({ error: "This drop is not available to claim." }, 404)
  }
  if (error.message === "DROP_BAD_PAYLOAD") return json({ error: "The claim details could not be verified." }, 400)
  return json({ error: "The claim could not be saved right now." }, 500)
}

export async function GET(request: Request) {
  try {
    const user = await signedIn(request)
    if (!user) return json({ error: "Sign in to check your drop." }, 401)
    if (nativeDropsUnavailable(request)) return json({ award: null, availability: "paused" })
    const params = new URL(request.url).searchParams
    const view = params.get("view")
    const explicit = params.get("award")
    const offset = params.get("offset")
    if (params.getAll("view").length > 1 || params.getAll("offset").length > 1 ||
      (view !== null && (view !== "inbox" || explicit !== null)) ||
      (offset !== null && (view !== "inbox" || !/^(?:0|[1-9][0-9]{0,2})$/.test(offset) || Number(offset) % 20 !== 0 || Number(offset) > 500))) {
      return json({ error: "Invalid inbox page." }, 400)
    }
    if (params.getAll("award").length > 1 || (explicit !== null && !UUID.test(explicit))) {
      return json({ error: "Invalid drop ID." }, 400)
    }
    const db = createServiceClient()
    const gate = await db.from("drops_settings").select("enabled").eq("id", 1).maybeSingle()
    if (gate.error) return json({ error: "Drops are not available right now." }, 503)
    if (!gate.data?.enabled) return json({ award: null, availability: "paused" })
    if (view === "inbox") {
      const start = Number(offset ?? 0)
      const result = await db.from("drops_awards").select("id,gift_id,status,assigned_at,claimed_at,fulfilled_at")
        .eq("user_id", user.id).order("assigned_at", { ascending: false }).order("id", { ascending: false }).range(start, start + 20)
      if (result.error) return json({ error: "The Drops inbox could not be loaded." }, 503)
      const entries = result.data.slice(0, 20)
      const nextOffset = result.data.length > 20 && start < 500 ? start + 20 : null
      if (!entries.length) return json({ awards: [], nextOffset })
      const gifts = await db.from("drops_gifts").select("id,title,description,kind,sponsor,is_active")
        .in("id", Array.from(new Set(entries.map(entry => entry.gift_id))))
      if (gifts.error) return json({ error: "The Drops inbox could not be loaded." }, 503)
      const byId = new Map(gifts.data.map(gift => [gift.id, gift]))
      return json({ awards: entries.flatMap(entry => {
        const gift = byId.get(entry.gift_id)
        return gift ? [{ id: entry.id, title: gift.title, description: gift.description, kind: gift.kind, sponsor: gift.sponsor,
          status: entry.status, assignedAt: entry.assigned_at, claimedAt: entry.claimed_at, fulfilledAt: entry.fulfilled_at,
          claimAvailable: entry.status === "assigned" && gift.is_active }] : []
      }), nextOffset })
    }
    const source = db.from("drops_awards").select("id,gift_id,status").eq("user_id", user.id)
    const selection = explicit ? source.eq("id", explicit.toLowerCase()) : source.order("status", { ascending: true }).order("assigned_at", { ascending: false }).limit(1)
    const { data, error } = await selection.maybeSingle()
    if (error) return json({ error: "This drop could not be loaded." }, 500)
    const award = data as Award | null
    if (!award) return json({ award: null })
    const item = await db.from("drops_gifts").select("id,title,description,kind,image_url,sponsor,is_active").eq("id", award.gift_id).maybeSingle()
    if (item.error) return json({ error: "This drop could not be loaded." }, 500)
    const gift = item.data as Gift | null
    if (!gift?.is_active) return json({ award: null })
    return json({ award: { id: award.id, title: gift.title, description: gift.description, kind: gift.kind,
      image_url: gift.image_url, sponsor: gift.sponsor, status: award.status } })
  } catch {
    return json({ error: "Drops are not available right now." }, 503)
  }
}

export async function POST(request: Request) {
  if (!request.headers.has("authorization") && !validOrigin(request)) return json({ error: "Invalid request origin." }, 403)
  try {
    const user = await signedIn(request)
    if (!user) return json({ error: "Sign in to claim your drop." }, 401)
    if (nativeDropsUnavailable(request)) return json({ error: "Claims in the app are paused." }, 503)
    const body = await bodyObject(request)
    const uuid = body?.award_id
    if (!body || typeof uuid !== "string" || !UUID.test(uuid)) return json({ error: "Invalid claim request." }, 400)
    const awardId = uuid.toLowerCase()
    const db = createServiceClient()
    const gate = await db.from("drops_settings").select("enabled").eq("id", 1).maybeSingle()
    if (gate.error) return json({ error: "Drops are not available right now." }, 503)
    if (!gate.data?.enabled) return json({ error: "Drops are paused." }, 409)
    const owner = await db.from("drops_awards").select("id,gift_id,status")
      .eq("id", awardId).eq("user_id", user.id).maybeSingle()
    if (owner.error) return json({ error: "This drop could not be verified." }, 500)
    const award = owner.data as Award | null
    if (!award || award.status === "fulfilled") return json({ error: "This drop is not available to claim." }, 404)
    const item = await db.from("drops_gifts").select("kind,is_active").eq("id", award.gift_id).maybeSingle()
    if (item.error) return json({ error: "This drop could not be verified." }, 500)
    const gift = item.data as Pick<Gift, "kind" | "is_active"> | null
    if (!gift?.is_active) return json({ error: "This drop is not available to claim." }, 404)

    let encrypted: string | null = null
    if (award.status === "assigned") {
      const details = detailsFor(gift.kind, body)
      if (!details) return json({ error: "Enter valid details for this type of drop." }, 400)
      if (gift.kind !== "sponsored") {
        const key = claimKey()
        if (!key) return json({ error: "Private claim submission is temporarily unavailable." }, 503)
        encrypted = seal(details, key, awardId, user.id, gift.kind)
      }
    }
    // The transaction rechecks program state, recipient, gift type and award
    // status so concurrent requests cannot replace a submitted claim.
    const result = await db.rpc("drops_claim", { p_user: user.id, p_award_id: awardId, p_kind: gift.kind, p_encrypted: encrypted })
    if (result.error) return claimError(result.error)
    if (result.data !== awardId) return json({ error: "The claim could not be verified." }, 500)
    return json({ award: { id: awardId, status: "claimed" } })
  } catch {
    // Never include claim request data, ciphertext or decrypted details in logs.
    return json({ error: "The claim could not be saved right now." }, 500)
  }
}
