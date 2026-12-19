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
    if(input?.action==="pulse"){
      const at=new Date().toISOString(),day=at.slice(0,10)
      const count=(name:string)=>db.from(name).select("*",{head:true,count:"exact"})
      const queries={
        "Active profiles":count("study_people").eq("active",true).eq("suspended",false),
        "Study pairs":count("study_pairs").eq("state","accepted"),
        "Upcoming sessions":count("study_slots").eq("confirmed",true).eq("closed",false).gt("starts",at),
        "Open reports":count("study_reports").is("resolved_at",null),
        "Published packs":count("unibix_offline_practice_packs").eq("is_published",true),
        "Draft packs":count("unibix_offline_practice_packs").eq("is_published",false),
        "AI users today":count("unibix_ai_usage").eq("bucket_day",day),
        "Daily limit reached":count("unibix_ai_usage").eq("bucket_day",day).gte("day_count",40)
      }
      const counts=Object.fromEntries(await Promise.all(Object.entries(queries).map(async([name,query])=>{
        const {count,error}=await query
        return [name,error?null:count]
      })))
      return reply({at,counts,ai:!!process.env.GROQ_API_KEY&&process.env.UNIBIX_TOBIX_AI_ENABLED==="1",
        delivery:process.env.UNIBIX_AUTOMATIC_PUSH_NOT_BEFORE==="pending-cutover"?"Automatic push paused":"Review push settings"})
    }
    if(input?.action==="resolve" && typeof input.suspend==="boolean" && /^[0-9a-f-]{36}$/i.test(input.id)){
      const result=await db.rpc("study_resolve",{p_id:input.id,p_suspend:input.suspend})
      if(result.error||!result.data)return reply({error:"Reload to check the decision."},409)
    }else if(input?.action!=="list")return reply({error:"Invalid request."},400)
    const {data,error:failure}=await db.from("study_reports").select("id,reason,created,subject:study_people!study_reports_target_fkey(alias)").is("resolved_at",null).order("created").limit(30)
    if(failure)throw failure
    return reply({reports:data})
  }catch{return reply({error:"Unable to load reports."},503)}
}
