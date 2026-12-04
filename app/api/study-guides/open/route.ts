import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
function json(value: unknown, status = 200) {
  return NextResponse.json(value, {status, headers: {"Cache-Control":"private, no-store, max-age=0"}})
}

async function confirmedUser() {
  const session = await createClient()
  const {data: {user}, error} = await session.auth.getUser()
  return !error && user?.email_confirmed_at && !user.is_anonymous ? user : null
}

export async function GET() {
  try {
    if (!await confirmedUser()) return json({enabled: false})
    const {data, error} = await createServiceClient().from("drops_settings").select("enabled").eq("id",1).maybeSingle()
    return json({enabled: true, dropsEnabled: !error && data?.enabled === true})
  } catch { return json({enabled: false}) }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin")
  if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== new URL(request.url).origin)) {
    return json({recorded: false}, 403)
  }
  if (Number(request.headers.get("content-length")) > 256) return json({recorded:false},413)
  try {
    const user = await confirmedUser()
    if (!user) return json({recorded:false},401)
    const raw = await request.text()
    if (Buffer.byteLength(raw) > 256) return json({recorded:false},413)
    let body: unknown
    try {body=JSON.parse(raw)} catch {return json({recorded:false},400)}
    if (!body || typeof body!=="object" || Array.isArray(body) || Object.keys(body).length!==1 || !("slug" in body)) return json({recorded:false},400)
    const slug=body.slug
    if (typeof slug!=="string" || slug.length>100 || !slugPattern.test(slug)) return json({recorded:false},400)
    const db=createServiceClient()
    const args={p_user:user.id,p_slug:slug}
    const [study, drops] = await Promise.all([
      db.rpc("study_record_guide_open",args),
      db.rpc("drops_record_guide_open",args),
    ])
    if(study.error)console.error("[study/guide-open] activity",study.error.code)
    if(drops.error)console.error("[study/guide-open] drops",drops.error.code)
    return json({recorded:!study.error&&study.data===true},study.error?503:200)
  } catch { return json({recorded: false},503) }
}
