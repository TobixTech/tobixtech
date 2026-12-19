import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

export const dynamic = "force-dynamic"
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site")
    return reply({ error: "Forbidden." }, 403)
  try {
    const auth = await createClient()
    const { data: { user }, error } = await auth.auth.getUser()
    if (error || !user || user.is_anonymous || !user.email_confirmed_at || !hasTrustedAdminRole(user))
      return reply({ error: "Staff access only." }, 403)
    const raw=await request.text()
    const input=raw.length<=256?JSON.parse(raw):null
    const db=createServiceClient()
    if(input?.action==="resolve" && typeof input.suspend==="boolean" && /^[0-9a-f-]{36}$/i.test(input.id)){
      const result=await db.rpc("study_resolve",{p_id:input.id,p_suspend:input.suspend})
      if(result.error||!result.data)return reply({error:"Reload to check the decision."},409)
    }else if(input?.action!=="list")return reply({error:"Invalid request."},400)
    const {data,error:failure}=await db.from("study_reports").select("id,reason,created,subject:study_people!study_reports_target_fkey(alias)").is("resolved_at",null).order("created").limit(30)
    if(failure)throw failure
    return reply({reports:data})
  }catch{return reply({error:"Unable to load reports."},503)}
}
