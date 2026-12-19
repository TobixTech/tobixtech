import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import { uidPattern } from "./identity"
import { hasFcmConfig } from "./fcm"
type Db=ReturnType<typeof createServiceClient>
type Act="push-register"|"push-disable"
export const isPushAction=(s:string):s is Act=>s==="push-register"||s==="push-disable"
const out=(v:unknown,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"private, no-store"}})
export async function pushApi(db:Db,verifiedUid:string,action:Act,p:Record<string,unknown>){
  const id=typeof p.installation==="string"?p.installation.toLowerCase():""
  if(!uidPattern.test(verifiedUid)||!/^[a-f0-9]{16}$/.test(id))return out({error:"Invalid device"},400)
  if(action==="push-disable"){
    const {error}=await db.from("unibix_fcm_devices").delete().eq("owner_uid",verifiedUid).eq("installation",id)
    return error?out({error:"Could not disable device"},503):out({disabled:true})
  }
  if(process.env.UNIBIX_PUSH_ENABLED!=="1"||!hasFcmConfig())return out({error:"Push is not available"},503)
  if(typeof p.token!=="string"||!/^[A-Za-z0-9_:-]{40,512}$/.test(p.token))return out({error:"Invalid device"},400)
  const args={p_owner:verifiedUid,p_installation:id,p_token:p.token}
  const scope=p.urgentNoticeScope
  if(scope!==undefined&&scope!=="fuoye"&&scope!==false)return out({error:"Invalid notice scope"},400)
  const {data,error}=scope!==undefined&&process.env.UNIBIX_URGENT_NOTICE_SCOPE_ENABLED==="1"
    ?await db.rpc("unibix_fcm_register_notice_scope",{...args,p_fuoye_urgent:scope==="fuoye"})
    :await db.rpc("unibix_fcm_register",args)
  if(error)return out({error:"Could not register device"},503)
  return data==="ok"?out({registered:true}):out({error:"Could not register device"},data==="conflict"?409:429)
}
