import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { uidPattern } from "@/lib/unibix/identity"
import { moderatedReviewBody, roomReviewsEnabled } from "@/lib/unibix/room-reviews-v12"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const uuid = (x: unknown): x is string => typeof x === "string" && uidPattern.test(x)
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x)
const out = (data: object, status = 200) => Response.json(data, {
  status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
})
const unavailable = () => out({ error: "Could not complete review moderation right now." }, 503)
const forbidden = () => out({ error: "Forbidden." }, 403)

export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site" || req.headers.get("origin") !== new URL(req.url).origin) return forbidden()
  try {
    const auth = await createClient()
    const { data: { user }, error } = await auth.auth.getUser()
    if (error || !user || !uuid(user.id) || user.is_anonymous || !user.email_confirmed_at || !hasTrustedAdminRole(user))
      return forbidden()
    if (!roomReviewsEnabled()) return unavailable()
    if (Number(req.headers.get("content-length")) > 2048) return out({ error: "Invalid request." }, 400)

    const raw = await req.text()
    if (raw.length > 2048) return out({ error: "Invalid request." }, 400)
    let input: unknown
    try { input = JSON.parse(raw) } catch { return out({ error: "Invalid request." }, 400) }
    if (!obj(input)) return out({ error: "Invalid request." }, 400)
    const db = createServiceClient()

    if (input.action === "list") {
      const state = input.state === "approved" ? "approved" : "pending"
      const offset = input.offset ?? 0
      if (input.state !== state || typeof offset !== "number" || !Number.isInteger(offset) ||
          offset < 0 || offset > 990 || offset % 30 !== 0 || Object.keys(input).some(key => !["action","state","offset"].includes(key))) {
        return out({ error: "Invalid moderation page." }, 400)
      }
      const q = await db.from("unibix_room_reviews")
        .select("id,rating,body,state,created_at,listing:accommodations!unibix_room_reviews_listing_id_fkey(name)")
        .eq("state", state).order("created_at", {ascending: false}).order("id", {ascending: false}).range(offset, offset + 30)
      if (q.error) return unavailable()
      const rows = (q.data ?? []) as unknown[]
      const items = rows.slice(0,30).flatMap(row => {
        if (!obj(row) || !uuid(row.id) || row.state !== state || !Number.isInteger(row.rating) ||
           typeof row.body !== "string" || row.body.length > 1000) return []
        const listing = Array.isArray(row.listing) ? row.listing[0] : row.listing
        const title = obj(listing) && typeof listing.name === "string" ? listing.name.trim().slice(0, 160) : "Accommodation"
        return [{ id: row.id, rating: row.rating, body: row.body, state, listing: title || "Accommodation",
          submittedAt: row.created_at, canApprove: !!moderatedReviewBody(row.body) }]
      })
      return out({ items, nextOffset: rows.length > 30 && offset < 990 ? offset + 30 : null })
    }
    if (input.action !== "moderate" || !uuid(input.id) || typeof input.decision !== "string"
      || !["approve","reject","hide"].includes(input.decision) || input.confirm !== true
      || Object.keys(input).some(key => !["action","id","decision","confirm"].includes(key)))
      return out({ error: "Confirm a moderation decision." }, 400)
    if (input.decision === "approve") {
      const row = await db.from("unibix_room_reviews").select("id,body")
        .eq("id", input.id).eq("state", "pending").maybeSingle()
      if (row.error) return unavailable()
      if (!row.data || row.data.id !== input.id) return out({ error: "Review changed. Refresh the moderation list." }, 409)
      if (!moderatedReviewBody(row.data.body)) return out({ error: "Reject this review. It may contain contact details or unsupported content." }, 409)
    }
    const change = await db.rpc("unibix_moderate_room_review", { p_review: input.id, p_admin: user.id, p_decision: input.decision })
    if (change.error) return unavailable()
    if (!["approved","rejected","hidden"].includes(String(change.data))) {
      return out({ error: change.data === "ineligible" ? "The listing or paid booking is no longer eligible." : "Review changed. Refresh the moderation list." }, 409)
    }
    return out({ state: change.data })
  } catch { return unavailable() }
}
