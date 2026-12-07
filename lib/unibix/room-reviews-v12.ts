import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import { uidPattern, type MobileIdentity } from "./identity"

type DB = ReturnType<typeof createServiceClient>
type Owner = { auth_user_id?: string | null }
type Action = "room-reviews-list" | "room-review-submit"
export const isRoomReviewAction = (v: string): v is Action => v === "room-reviews-list" || v === "room-review-submit"
export const roomReviewsEnabled = () => process.env.UNIBIX_ROOM_REVIEWS_ENABLED === "1"
const uuid = (v: unknown): v is string => typeof v === "string" && uidPattern.test(v)
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v)
const control = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u
const contact = /(?:https?:\/\/|www\.|mailto:|tel:|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+?\d[ .()-]*){7,})/i
export const moderatedReviewBody = (raw: unknown) => {
  if (typeof raw !== "string") return null
  const clean = raw.replace(/\r\n?/g, "\n").trim()
  return clean.length >= 10 && clean.length <= 500 && !control.test(clean)
    && !contact.test(clean) && !/[<>]/.test(clean) ? clean : null
}
const rating = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5
const at = (v: unknown): v is string => typeof v === "string" && v.length < 48 && /^\d{4}-\d\d-\d\dT/.test(v) && Number.isFinite(Date.parse(v))
const out = (value: object, status = 200) => Response.json(value, {
  status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
})
const unavailable = () => out({ error: "Room reviews aren’t available right now." }, 503)

function whitelistListing(raw: unknown, offset: number) {
  if (!object(raw) || !Array.isArray(raw.items) || raw.items.length > 10 || !object(raw.summary)) return null
  const { average, count } = raw.summary
  if (typeof average !== "number" || !Number.isFinite(average) || average < 0 || average > 5
    || typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) return null
  const items = raw.items.flatMap((row: unknown) => object(row) && uuid(row.id) && rating(row.rating)
    && !!moderatedReviewBody(row.body) && at(row.publishedAt)
    ? [{ id: row.id, rating: row.rating, body: row.body, publishedAt: row.publishedAt }] : [])
  const mine = object(raw.mine) && ["pending", "approved", "rejected", "hidden"].includes(String(raw.mine.state))
    && rating(raw.mine.rating) && !!moderatedReviewBody(raw.mine.body)
    ? { state: raw.mine.state, rating: raw.mine.rating, body: raw.mine.body } : null
  const nextOffset = raw.nextOffset === offset + 10 && offset < 500 ? offset + 10 : null
  return { items, mine, eligible: raw.eligible === true && !mine, summary: { average, count }, nextOffset }
}

export async function roomReviewsApi(db: DB, identity: MobileIdentity, owner: Owner, action: Action, body: Record<string, unknown>) {
  if (!uuid(identity.userId) || owner.auth_user_id !== identity.userId) return out({ error: "Sign in to see room reviews." }, 403)
  if (!roomReviewsEnabled()) return unavailable()
  if (!isRoomReviewAction(action)) return out({ error: "Invalid review action." }, 400)
  const allowed = action === "room-reviews-list" ? ["action", "p_listing", "p_offset"] : ["action", "p_listing", "p_rating", "p_body", "p_confirm"]
  if (Object.keys(body).some(key => !allowed.includes(key)) || !uuid(body.p_listing))
    return out({ error: "Invalid room review." }, 400)

  try {
    if (action === "room-reviews-list") {
      const offset = body.p_offset ?? 0
      if (typeof offset !== "number" || !Number.isInteger(offset) || offset < 0 || offset > 500 || offset % 10 !== 0)
        return out({ error: "Invalid review page." }, 400)
      const value = await db.rpc("unibix_room_reviews_list", { p_owner: identity.userId, p_listing: body.p_listing, p_offset: offset })
      if (value.error) return unavailable()
      if (value.data === null) return out({ error: "Listing unavailable." }, 404)
      const safe = whitelistListing(value.data, offset)
      return safe ? out(safe) : unavailable()
    }

    const text = moderatedReviewBody(body.p_body)
    if (body.p_confirm !== true || !rating(body.p_rating) || !text)
      return out({ error: "Confirm your rating and write a short review without personal contact details." }, 400)
    const value = await db.rpc("unibix_submit_room_review", {
      p_owner: identity.userId, p_listing: body.p_listing, p_rating: body.p_rating, p_body: text,
    })
    if (value.error) return unavailable()
    if (value.data === "pending") return out({ state: "pending" }, 201)
    if (value.data === "already-submitted") return out({ error: "You already reviewed this listing." }, 409)
    if (value.data === "ineligible") return out({ error: "Only verified paid bookings can be reviewed." }, 403)
    if (value.data === "missing") return out({ error: "Listing unavailable." }, 404)
    return unavailable()
  } catch { return unavailable() }
}
