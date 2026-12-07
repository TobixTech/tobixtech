import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { appSupportCard, appSupportEnabled, appSupportFields, appSupportId, appSupportReply, appSupportStates,
  appSupportTable, appSupportText } from "@/lib/unibix/app-support-v12"

export const runtime="nodejs"
export const dynamic="force-dynamic"
const pageSize=25
const invalid=()=>appSupportReply({error:"Invalid request."},400)
const unavailable=()=>appSupportReply({error:"Support inbox is unavailable right now."},503)
const conflict=()=>appSupportReply({error:"This item changed. Refresh the inbox before saving."},409)
const validOffset=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0&&x<=2500&&x%pageSize===0
const validRev=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=1&&x<1_000_000

export async function POST(request: Request) {
  if(request.headers.get("sec-fetch-site")==="cross-site"||request.headers.get("origin")!==new URL(request.url).origin)
    return appSupportReply({error:"Forbidden."},403)
  if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")||
      Number(request.headers.get("content-length"))>8192) return invalid()
  try {
    const normal=await createClient()
    const {data:{user},error}=await normal.auth.getUser()
    if(error||!user||user.is_anonymous||!user.email_confirmed_at||!appSupportId(user.id)||!hasTrustedAdminRole(user))
      return appSupportReply({error:"Forbidden."},403)
    if(!appSupportEnabled())return unavailable()
    const raw=await request.text()
    if(Buffer.byteLength(raw)>8192)return invalid()
    let body:Record<string,unknown>
    try{body=JSON.parse(raw)}catch{return invalid()}
    if(!body||typeof body!=="object"||Array.isArray(body))return invalid()

    if(body.action==="list"){
      const kind=body.kind??"ticket", status=body.status??"all", offset=body.offset??0
      if((kind!=="ticket"&&kind!=="review")||(status!=="all"&&!appSupportStates.some(x=>x===status))||!validOffset(offset))return invalid()
      const db=createServiceClient()
      let query=db.from(appSupportTable).select(appSupportFields).eq("kind",kind)
      if(typeof status==="string"&&status!=="all")query=query.eq("status",status)
      const {data,error}=await query.order("created_at",{ascending:false}).order("id",{ascending:false})
        .range(offset,offset+pageSize)
      if(error||!Array.isArray(data))return unavailable()
      const items=data.slice(0,pageSize).map(appSupportCard)
      if(items.some(x=>!x))return unavailable()
      return appSupportReply({items,nextOffset:items.length<data.length&&offset<2500?offset+pageSize:null})
    }
    if(body.action!=="update"||!appSupportId(body.id)||!validRev(body.revision)||
        typeof body.status!=="string"||!appSupportStates.some(x=>x===body.status))return invalid()
    const reply=body.reply===undefined?undefined:appSupportText(body.reply,0,1200)
    if(reply===null)return invalid()
    const db=createServiceClient()
    const existing=await db.from(appSupportTable).select("id,kind,revision").eq("id",body.id).maybeSingle()
    if(existing.error)return unavailable()
    if(!existing.data)return appSupportReply({error:"Item not found."},404)
    if(existing.data.revision!==body.revision)return conflict()
    if(reply!==undefined&&existing.data.kind!=="ticket")return invalid()
    const updated=await db.from(appSupportTable).update({
      status:body.status,revision:body.revision+1,updated_at:new Date().toISOString(),
      resolved_by:body.status==="resolved"?user.id:null,...(reply!==undefined?{student_reply:reply||null}:{}),
    }).eq("id",body.id).eq("revision",body.revision).select(appSupportFields).maybeSingle()
    if(updated.error)return unavailable()
    if(!updated.data)return conflict()
    const item=appSupportCard(updated.data)
    return item?appSupportReply({item}):unavailable()
  } catch { return unavailable() }
}
