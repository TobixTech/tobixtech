import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

export const dynamic = "force-dynamic"
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const cats = new Set(["general", "admission", "accommodation", "jamb", "career", "campus"])
const fields = "id,slug,title,body,category,tags,cover_image_url,is_pinned,is_published,views,comment_count,like_count,created_at,updated_at"
const reply = (body: unknown, status = 200) => Response.json(body, {status, headers: {"Cache-Control":"private, no-store"}})
const invalid = () => reply({error:"Invalid Talk request."}, 400)
const failed = () => reply({error:"Could not update Talk. Try again."}, 503)
async function allowed() {
  const c = await createClient()
  const {data:{user},error} = await c.auth.getUser()
  return !error && !!user && !user.is_anonymous && hasTrustedAdminRole(user)
}
export async function GET() {
  if (!await allowed()) return reply({error:"Forbidden."}, 403)
  const db = createServiceClient()
  const [posts, comments] = await Promise.all([
    db.from("talk_posts").select(fields).order("is_pinned", {ascending:false}).order("created_at", {ascending:false}).limit(1000),
    db.from("talk_comments").select("id,post_id,parent_comment_id,display_name,body,is_tobix_reply,is_hidden,like_count,created_at").order("created_at",{ascending:false}).limit(500),
  ])
  if (posts.error || comments.error) return failed()
  return reply({posts:posts.data, comments:comments.data})
}
export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site" || req.headers.get("origin") !== new URL(req.url).origin) return reply({error:"Forbidden."}, 403)
  if (!await allowed()) return reply({error:"Forbidden."}, 403)
  let p: Record<string, unknown>
  try {
    const t = await req.text()
    if (Buffer.byteLength(t)>128_000) return invalid()
    p = JSON.parse(t)
    if (!p || typeof p !== "object" || Array.isArray(p)) return invalid()
  } catch { return invalid() }
  const db = createServiceClient()
  const now = new Date().toISOString()
  const id = typeof p.id === "string" && uuid.test(p.id) ? p.id : null
  if (p.id != null && !id) return invalid()
  if (p.action === "save-post") {
    const {title,slug,body,category,tags,cover_image_url,is_pinned,is_published} = p
    if (typeof title !== "string" || !title.trim() || title.length>240 || typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length>120) return invalid()
    if (typeof body !== "string" || !body.trim() || body.length>100_000 || typeof category !== "string" || !cats.has(category)) return invalid()
    if (!Array.isArray(tags) || tags.length>25 || tags.some(t=>typeof t!=="string"||t.length>80)) return invalid()
    if (cover_image_url != null && (typeof cover_image_url !== "string" || cover_image_url.length>2048 || !/^(https:\/\/[^\s]+|\/(?!\/)[^\s]*)$/.test(cover_image_url))) return invalid()
    if (typeof is_pinned !== "boolean" || typeof is_published !== "boolean") return invalid()
    const row={title:title.trim(),slug,body:body.trim(),category,tags,cover_image_url:cover_image_url??null,is_pinned,is_published,updated_at:now}
    const q=id?await db.from("talk_posts").update(row).eq("id",id).select("id").maybeSingle():await db.from("talk_posts").insert(row).select("id").maybeSingle()
    if (q.error) return failed()
    return q.data?reply({ok:true}):reply({error:"Post not found."},404)
  }
  if (!id) return invalid()
  if (p.action === "delete-post") {
    const q=await db.from("talk_posts").delete().eq("id",id).select("id").maybeSingle()
    if (q.error) return failed()
    return q.data?reply({ok:true}):reply({error:"Post not found."},404)
  }
  if (typeof p.value!=="boolean") return invalid()
  const key=p.action==="pin-post"?"is_pinned":p.action==="publish-post"?"is_published":p.action==="hide-comment"?"is_hidden":null
  if(!key) return invalid()
  const q=await db.from(key==="is_hidden"?"talk_comments":"talk_posts").update({[key]:p.value,updated_at:now}).eq("id",id).select("id").maybeSingle()
  if(q.error) return failed()
  return q.data?reply({ok:true}):reply({error:"Item not found."},404)
}
