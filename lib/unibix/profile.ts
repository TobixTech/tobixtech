import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import type { MobileIdentity } from "./identity"
type DB=ReturnType<typeof createServiceClient>
const display=(v:unknown)=>{
  if(typeof v!=="string"||/[\p{Cc}\p{Cf}]/u.test(v))return null
  const s=v.trim().replace(/\s+/g," ")
  return s.length>=2&&s.length<=64?s:null
}
export async function ownedProfile(db:DB,who:MobileIdentity){
  const {data,error}=await db.from("user_profiles").select("id,name,auth_user_id").eq("email",who.email).limit(2)
  if(error)throw error
  if(!data?.length)return null
  // Never guess which of multiple or differently-owned legacy rows to adopt.
  if(data.length!==1||data[0].auth_user_id&&data[0].auth_user_id!==who.userId)throw new Error("Campus profile requires recovery")
  return data[0]
}
export async function profileAction(db:DB,identity:MobileIdentity,action:"profile"|"complete-profile"|"update-profile",incoming:unknown){
  const record=await ownedProfile(db,identity)
  const name=display(incoming)
  const out=(value:string|null)=>({status:200,profile:value?{campus:"fuoye",displayName:value,email:identity.email}:null})
  if(action==="profile"&&!record)return out(null)
  if(action!=="profile"&&!name)return {status:400,profile:null}
  if(action==="update-profile"&&(!record||record.auth_user_id!==identity.userId))return {status:403,profile:null}
  if(!record){
    const {error}=await db.from("user_profiles").insert({email:identity.email,auth_user_id:identity.userId,name,
      device_fingerprint:"tbx-unibix-"+identity.userId,
      email_source:"unibix",email_collected_at:new Date().toISOString()})
    if(error&&error.code!=="23505")throw error
    const created=await ownedProfile(db,identity)
    if(!created||created.auth_user_id!==identity.userId)throw new Error("Campus profile ownership changed")
    return out(display(created.name))
  }
  if(action==="profile"&&record.auth_user_id===identity.userId)return out(display(record.name))
  const now=new Date().toISOString()
  const {data,error}=await db.from("user_profiles").update({auth_user_id:identity.userId,last_seen_at:now,updated_at:now,
    ...(name?{name}:{})}).eq("id",record.id).eq("email",identity.email)
    .or(`auth_user_id.is.null,auth_user_id.eq.${identity.userId}`).select("name,auth_user_id").maybeSingle()
  if(error)throw error
  if(!data||data.auth_user_id!==identity.userId)throw new Error("Campus profile ownership changed")
  return out(display(data.name))
}
