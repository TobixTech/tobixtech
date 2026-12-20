import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
  try {
    const auth = await createClient()
    const {data:{user},error} = await auth.auth.getUser()
    if (error || !user || user.is_anonymous || !user.email_confirmed_at || !hasTrustedAdminRole(user))
      return reply({error:"Forbidden"},403)
    const db = createServiceClient()
    const count = (table:string) => db.from(table).select("*", {head:true,count:"exact"})
    const queries = new URL(request.url).searchParams.get("view")==="unibix" ? {
      packs: count("unibix_offline_practice_packs").eq("is_published",true),
      drafts: count("unibix_offline_practice_packs").eq("is_published",false),
      reports: count("study_reports").is("resolved_at",null),
    } : {
      exams: count("practice_exams").eq("published",true),
      partners: count("hostel_applications").eq("status","pending"),
      agreements: count("agreement_codes").not("is_verified","is",true),
    }
    const values = await Promise.all(Object.entries(queries).map(async ([key,query])=>{
      const {count,error}=await query
      return [key,error ? null : count]
    }))
    return reply({ counts:Object.fromEntries(values), at:new Date().toISOString() })
  } catch { return reply({error:"Overview unavailable"},503) }
}
