import "server-only"
import {createHmac,randomBytes} from "node:crypto"
import {cookies} from "next/headers"
import {createServiceClient} from "@/lib/supabase/service"

export const BASE="https://tobixfuoye.com.ng"
export const UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
export const CODE=/^[A-Za-z0-9_-]{8}$/
const secret=()=>process.env.SUPABASE_SERVICE_ROLE_KEY||""
export function hmac(value:string){return createHmac("sha256",secret()).update(value).digest("hex")}
export const newCode=()=>randomBytes(6).toString("base64url")
export const shortUrl=(code:string)=>`${process.env.NEXT_PUBLIC_UNIBIX_SHARE_LINKS==="1"?"https://app.tobixfuoye.com.ng":BASE}/s/${code}`

export async function verifiedOwner():Promise<string|null>{
  const jar=await cookies()
  const value=jar.get("tbx_verified_profile")?.value||""
  const [id,signature]=value.split(".")
  if(!id||!UUID.test(id)||signature!==hmac(`profile:${id}`))return null
  return id
}
export function profileCookie(id:string){
  return {name:"tbx_verified_profile",value:`${id}.${hmac(`profile:${id}`)}`,
    options:{httpOnly:true,secure:true,sameSite:"lax" as const,path:"/",maxAge:60*60*24*180}}
}
export async function examPublished(id:string):Promise<"classic"|"cbt"|null>{
  if(!UUID.test(id))return null
  const db=createServiceClient()
  const old=await db.from("practice_exams").select("id").eq("id",id).eq("published",true).maybeSingle()
  if(old.data)return "classic"
  // Some deployments do not yet have the CBT v2 tables.
  const next=await db.from("cbt_exam_sets").select("id").eq("id",id).eq("publish_status","published").maybeSingle()
  return next.data?"cbt":null
}
export async function visitorToken():Promise<{token:string;created:boolean}>{
  const jar=await cookies()
  const stored=jar.get("tbx_share_visitor")?.value
  if(stored&&/^[A-Za-z0-9_-]{30,64}$/.test(stored))return {token:stored,created:false}
  return {token:randomBytes(24).toString("base64url"),created:true}
}
export async function applyNewProfileReferral(profileId:string){
  if(!UUID.test(profileId))return
  try{
    const jar=await cookies()
    const code=jar.get("tbx_exam_ref")?.value||""
    if(!CODE.test(code))return
    const db=createServiceClient()
    const {data:link}=await db.from("exam_share_links").select("id,owner_profile_id").eq("code",code).maybeSingle()
    if(!link||link.owner_profile_id===profileId)return
    const {error}=await db.from("exam_share_referrals").insert({link_id:link.id,profile_id:profileId})
    if(error&&error.code!=="23505")console.error("[shares] referral write failed",error.code)
  }catch(e){console.error("[shares] referral collection unavailable")}
}
