import { createHash } from "node:crypto"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { hasFcmConfig, makeFcmSender } from "@/lib/unibix/fcm"
import { firstOfficialFuoyeSource } from "@/lib/unibix/urgent-campus-payload.mjs"
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const PATH = "/api/admin/unibix/urgent-owner-pilot"
const PILOT = "unibix-urgent-owner-2026-12-09"
const OPERATOR = "3059a72e0648d3ada0deefc57e6b1aa7bab40f0302321b19ab9ccf6350e326ca"
const NOTICE = "1bd1a98a-a8fc-40c9-aaaa-36ec4c973299"
const TITLE = "PRIVATE UNIBIX TEST — no action required"
const UNTIL = Date.parse("2026-12-09T16:00:00Z")
const expired = () => Date.now() >= UNTIL
const cutoff = () => new Date(Date.now() - 30 * 86400000).toISOString()
const reply = (message: string, status = 200, form = false) => new Response(
  `<!doctype html><meta charset="utf-8"><title>UniBix private pilot</title><h1>UniBix private pilot</h1><p>${message}</p>${form ? `<form method="post" action="${PATH}"><button name="confirm" value="send-one">Send one private test</button></form>` : ""}`,
  { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store",
  "Content-Security-Policy": "default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" } },
)
const enabled = () => !expired() && process.env.UNIBIX_URGENT_NOTICE_PUSH_ENABLED !== "1" &&
  process.env.UNIBIX_PUSH_SEND_ENABLED === "1" && process.env.UNIBIX_PUSH_ENABLED === "1" && hasFcmConfig()
async function owner(req: Request) {
  if (!enabled() || req.headers.get("sec-fetch-site") === "cross-site") return null
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user || user.is_anonymous || !user.email_confirmed_at || !user.email || !hasTrustedAdminRole(user)) return null
  const hash = createHash("sha256").update(user.email.trim().toLowerCase()).digest("hex")
  if (hash !== OPERATOR) return null
  const target = await createServiceClient().rpc("unibix_urgent_owner_pilot_target")
  return !target.error && typeof target.data === "string" && /^[a-f0-9-]{36}$/i.test(target.data) ? target.data : null
}
const devices = (db: ReturnType<typeof createServiceClient>, uid: string) => db.from("unibix_fcm_devices")
  .select("id,fcm_token").eq("owner_uid", uid).gt("updated_at", cutoff()).limit(2)
const notice = (db: ReturnType<typeof createServiceClient>) => db.from("talk_posts")
  .select("id,body").eq("id", NOTICE).eq("is_published", true).in("category", ["admission","admissions","campus"]).maybeSingle()
const valid = (body?: unknown) => !!firstOfficialFuoyeSource(body)
export async function GET(req: Request) {
  try {
    const uid = await owner(req)
    if (!uid) return reply("Not available.", 404)
    const db = createServiceClient()
    const [d, n, receipt] = await Promise.all([
      devices(db, uid), notice(db), db.from("unibix_owner_alert_pilot_receipts").select("id").eq("id", PILOT).maybeSingle(),
    ])
    if (d.error || n.error || receipt.error) return reply("Not ready.", 503)
    if (receipt.data) return reply("The one authorized attempt has already been reserved.", 409)
    if (d.data?.length !== 1 || !valid(n.data?.body) || !await makeFcmSender().canAuthenticate()) return reply("No unique eligible installation or notice.", 409)
    return reply("One eligible owner installation. This will send one labeled test pointing to an already published admission notice. No students are included.", 200, true)
  } catch { return reply("Not ready.", 503) }
}
export async function POST(req: Request) {
  try {
    if (req.headers.get("origin") !== new URL(req.url).origin ||
        !req.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded") ||
        Number(req.headers.get("content-length")) > 64) return reply("Not available.", 404)
    const uid = await owner(req)
    if (!uid || await req.text() !== "confirm=send-one") return reply("Not available.", 404)
    const db = createServiceClient()
    const sender = makeFcmSender()
    // No receipt or send until Firebase authentication and recipient validation both pass.
    if (!await sender.canAuthenticate()) return reply("Firebase authentication failed. No attempt was reserved.", 503)
    const out = await sender.sendUrgentCampusNotice(async () => {
      if (!enabled()) return null
      const [d, n] = await Promise.all([devices(db, uid), notice(db)])
      if (d.error || n.error || d.data?.length !== 1 || !valid(n.data?.body)) return null
      const receipt = await db.from("unibix_owner_alert_pilot_receipts").insert({id: PILOT}).select("id").maybeSingle()
      if (receipt.error || !receipt.data || expired()) return null
      const again = await devices(db, uid)
      if (again.error || again.data?.length !== 1 || again.data[0].id !== d.data[0].id ||
          again.data[0].fcm_token !== d.data[0].fcm_token || !enabled()) return null
      return { device:d.data[0].fcm_token, id:NOTICE, title:TITLE, expiresAt:new Date(Math.min(UNTIL, Date.now()+300000)).toISOString() }
    })
    if (!out) return reply("No send was attempted; check the receipt before retrying.", 409)
    if (out.status !== "accepted") return reply("Firebase did not confirm acceptance. Do not retry this pilot.", 502)
    return reply("Firebase accepted the one private test. Check the registered phone for delivery.")
  } catch { return reply("Unable to confirm the outcome. Do not retry.", 503) }
}
