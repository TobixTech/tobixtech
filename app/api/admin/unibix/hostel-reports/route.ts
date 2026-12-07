import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { uidPattern } from "@/lib/unibix/identity"

export const runtime="nodejs"
export const dynamic="force-dynamic"
const statuses=["new","investigating","resolved","dismissed"]
const variants=["investigating","resolved","dismissed"]
const limit=24
const out=(data:unknown,status=200)=>Response.json(data,{status,
  headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const invalid=()=>out({error:"Invalid report request."},400)
const retry=()=>out({error:"Couldn’t update the private report queue. Refresh and try again."},503)
const uuid=(x:unknown):x is string=>typeof x==="string"&&uidPattern.test(x)
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x)
export async function POST(req:Request){
  if(req.headers.get("sec-fetch-site")==="cross-site"||req.headers.get("origin")!==new URL(req.url).origin)
    return out({error:"Forbidden"},403)
  try{
    const supabase=await createClient()
    const auth=await supabase.auth.getUser()
    const user=auth.data.user
    if(auth.error||!user||user.is_anonymous||!user.email_confirmed_at||!uuid(user.id)||!hasTrustedAdminRole(user))
      return out({error:"Forbidden"},403)
    if(process.env.UNIBIX_HOSTEL_REPORTS_ENABLED!=="1")return out({error:"Private report queue is not enabled."},503)
    const raw=await req.text()
    if(Buffer.byteLength(raw)>2048)return invalid()
    let input:unknown
    try{ input=JSON.parse(raw) }catch{return invalid()}
    if(!object(input))return invalid()
    const db=createServiceClient()
    if(input.action==="list"){
      if(typeof input.status!=="string"||!statuses.includes(input.status)
        ||typeof input.offset!=="number"||!Number.isSafeInteger(input.offset)||input.offset<0||input.offset>10000)return invalid()
      // Reporters' email, IDs, and idempotency keys aren't returned to the queue.
      const q=await db.from("unibix_hostel_reports")
        .select("id,listing_id,listing_name,reason,details,status,version,created_at,updated_at")
        .eq("status",input.status).order("created_at",{ascending:false}).order("id",{ascending:false})
        .range(input.offset,input.offset+limit)
      if(q.error)return retry()
      const rows=q.data??[]
      return out({items:rows.slice(0,limit),nextOffset:rows.length>limit?input.offset+limit:null})
    }
    if(input.action==="update"){
      if(!uuid(input.id)||typeof input.status!=="string"||!variants.includes(input.status)
        ||typeof input.version!=="number"||!Number.isSafeInteger(input.version)||input.version<1||input.version>2_147_483_646)return invalid()
      const result=await db.rpc("unibix_hostel_report_set_status",{
        p_staff:user.id,p_report:input.id,p_version:input.version,p_status:input.status})
      if(result.error||!object(result.data))return retry()
      if(result.data.code==="conflict")return out({error:"The report changed. Refresh to see its current status."},409)
      if(result.data.code==="not_found")return out({error:"Report not found."},404)
      if(result.data.code==="bad")return invalid()
      return result.data.ok===true?out({ok:true,version:result.data.version}):retry()
    }
    return invalid()
  }catch{return retry()}
}
