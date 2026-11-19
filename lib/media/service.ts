import "server-only"
import { createHash } from "node:crypto"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { hashAccessToken,secureAccessToken,uploadServerObject,storageReady } from "@/lib/media/s3"

export type MediaPurpose = "hostel"|"profile"|"study"|"advert"|"verification"|"receipt"|"general"
export const MIME:Record<string,{ext:string;kind:"image"|"video"|"document"}>={
 "image/jpeg":{ext:"jpg",kind:"image"},"image/png":{ext:"png",kind:"image"},
 "image/webp":{ext:"webp",kind:"image"},"image/gif":{ext:"gif",kind:"image"},
 "video/mp4":{ext:"mp4",kind:"video"},"video/webm":{ext:"webm",kind:"video"},
 "video/quicktime":{ext:"mov",kind:"video"},
 "application/pdf":{ext:"pdf",kind:"document"},
}
export function fileLimit(purpose:MediaPurpose,mime:string):number {
 const kind=MIME[mime]?.kind
 if(!kind)return 0
 if(purpose==="profile")return kind==="image" ? 3*1024*1024 : 0
 if(purpose==="advert")return kind==="image" ? 5*1024*1024 : 0
 if(purpose==="receipt")return kind==="image"||kind==="document" ? 4*1024*1024 : 0
 if(purpose==="verification")return kind==="image" ? 4*1024*1024 : 0
 if(purpose==="hostel")return kind==="video"?100*1024*1024:kind==="image"?10*1024*1024:0
 if(purpose==="study")return kind==="document"?35*1024*1024:kind==="image"?10*1024*1024:0
 return kind==="image"?3*1024*1024:0
}
export function mediaIpHash(ip:string):string {
 const secret=process.env.MEDIA_TOKEN_SECRET
 if (!secret || secret.length < 32) throw new Error("MEDIA_TOKEN_SECRET must be at least 32 characters")
 return createHash("sha256").update(secret).update(new Date().toISOString().slice(0,10)).update(ip).digest("hex")
}
export async function adminUser() {
 const auth=await createClient()
 const {data:{user},error}=await auth.auth.getUser()
 return !error&&hasTrustedAdminRole(user)?user:null
}
export async function canPrepareMedia(purpose:MediaPurpose,partnerToken?:string):Promise<{approved:boolean;uploaderId:string|null}> {
 if(purpose==="profile"||purpose==="general")return {approved:true,uploaderId:null}
 const auth=await createClient()
 const {data:{user}}=await auth.auth.getUser()
 if(hasTrustedAdminRole(user))return {approved:true,uploaderId:user!.id}
 if(purpose==="hostel" && typeof partnerToken==="string" && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(partnerToken)) {
   const db=createServiceClient()
   const {data}=await db.from("hostel_applications").select("id").eq("partner_token",partnerToken).limit(1).maybeSingle()
   if(data)return {approved:true,uploaderId:null}
 }
 return {approved:false,uploaderId:null}
}
export function publicMediaUrl(id:string):string{return `${(process.env.MEDIA_PUBLIC_BASE_URL||"https://tobixfuoye.com.ng").replace(/\/$/,"")}/api/media/${id}`}
export function privateMediaUrl(id:string,accessToken:string):string{return `${publicMediaUrl(id)}?access=${encodeURIComponent(accessToken)}`}
export async function uploadStoredFile(file:File,purpose:MediaPurpose):Promise<{url:string;id:string}|null>{
 const limit=fileLimit(purpose,file.type)
 if(!storageReady()||!limit||file.size<1||file.size>limit)return null
 const db=createServiceClient()
 const token=secureAccessToken()
 const id=crypto.randomUUID()
 const key=`${purpose}/${id}.${MIME[file.type].ext}`
 const visibility=purpose==="verification"||purpose==="receipt"?"private":"public"
 const body=new Uint8Array(await file.arrayBuffer())
 const copies=await uploadServerObject(key,body,file.type)
 if(!copies.r2&&!copies.b2)return null
 const {error}=await db.from("media_assets").insert({
   id,object_key:key,file_name:file.name.slice(0,180),mime_type:file.type,bytes:file.size,
   purpose,visibility,status:"ready",primary_provider:copies.r2?"r2":"b2",
   r2_ready:copies.r2,b2_ready:copies.b2,access_secret_hash:hashAccessToken(token)
 })
 if(error){console.error("[media] metadata insert failed",error.code);return null}
 return {id,url:visibility==="private"?privateMediaUrl(id,token):publicMediaUrl(id)}
}
