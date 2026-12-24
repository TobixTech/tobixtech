import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { builderPayload, builderWindowError } from "./model"

export const dynamic="force-dynamic"
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}})
export async function POST(request:Request) {
  if(request.headers.get("origin")!==new URL(request.url).origin||request.headers.get("sec-fetch-site")==="cross-site")
    return reply({error:"Forbidden."},403)
  try {
    const auth=await createClient()
    const {data:{user},error}=await auth.auth.getUser()
    if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))
      return reply({error:"Staff access only."},403)
    if(Number(request.headers.get("content-length"))>65536) return reply({error:"Request is too large."},413)
    const raw=await request.text()
    if(Buffer.byteLength(raw)>65536) return reply({error:"Request is too large."},413)
    let body:unknown
    try {body=JSON.parse(raw)}catch{return reply({error:"Invalid builder request."},400)}
    const parsed=builderPayload.safeParse(body)
    if(!parsed.success)return reply({error:parsed.error.issues[0]?.message||"Check the challenge settings."},400)
    const input=parsed.data,db=createServiceClient()
    if(input.action==="banks"){
      const {data,error}=await db.rpc("unibix_cbt_builder_banks",{p_search:input.search,p_limit:30,p_offset:input.offset})
      if(error)throw error
      return reply({banks:data??[]})
    }
    if(input.action==="read"){
      const {data,error}=await db.rpc("unibix_cbt_builder_read",{p_round:input.id})
      if(error)throw error
      return reply({draft:data??null})
    }
    const windowError=builderWindowError(input)
    if(windowError)return reply({error:windowError},400)
    const args={p_title:input.title,p_opens:input.opensAt,p_closes:input.closesAt,p_tracks:input.tracks}
    const result=input.action==="edit"
      ? await db.rpc("unibix_cbt_builder_update",{...args,p_round:input.id,p_revision:input.revision})
      : await db.rpc("unibix_cbt_builder_create",args)
    if(result.error){
      // Do not return database internals or question material to the browser.
      if(result.error.code==="P0001")return reply({error:"The bank selection, quotas or draft revision is no longer eligible. Reload and review."},409)
      throw result.error
    }
    if(!result.data)return reply({error:"The draft changed or was scheduled. Reopen it before saving."},409)
    return reply({id:input.action==="edit"?input.id:result.data},input.action==="edit"?200:201)
  }catch{return reply({error:"Could not load or save the challenge builder. Please retry."},503)}
}
