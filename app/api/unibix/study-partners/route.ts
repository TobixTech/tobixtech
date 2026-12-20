import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { mobileIdentity } from "@/lib/unibix/identity"
import { ownedProfile } from "@/lib/unibix/profile"
import { partnerInput } from "@/lib/unibix/study-partner-input"
import { launchEnabled } from "@/lib/unibix/launch-controls"

export const dynamic="force-dynamic"
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store, private"}})
export async function POST(req:Request){
 const mobile=req.headers.has("authorization")
 if(mobile?!!req.headers.get("origin"):req.headers.get("origin")!==new URL(req.url).origin||req.headers.get("sec-fetch-site")==="cross-site")
   return reply({error:"forbidden"},403)
 try{
   if(!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get("content-length"))>12288)return reply({error:"invalid"},400)
   const raw=await req.text()
   const body=raw.length<=12288?partnerInput(await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null)):null
   if(!body)return reply({error:"invalid"},400)
   let who
   if(mobile){
     who=await mobileIdentity(req)
     const mode=process.env.UNIBIX_MOBILE_MODE
     if(mode!=="live"&&!(mode==="pilot"&&who&&process.env.UNIBIX_PILOT_EMAILS?.toLowerCase().split(",").map(e=>e.trim()).includes(who.email)))return reply({error:"paused"},404)
   }else{
     const auth=await createClient()
     const {data:{user},error}=await auth.auth.getUser()
     if(!error&&user?.email_confirmed_at&&user.email&&!user.is_anonymous)who={userId:user.id,email:user.email.trim().toLowerCase()}
   }
   if(!who)return reply({error:"sign-in"},401)
   const db=createServiceClient()
   if(!await launchEnabled("studyPartners",db))return reply({error:"paused"},404)
   const profile=await ownedProfile(db,who)
   if(profile?.auth_user_id!==who.userId)return reply({error:"profile"},403)
   const {data,error}=await db.rpc("study_partners",{p_owner:who.userId,p_action:body.action,p_input:body.input})
   if(error||!data)throw Error()
   if(data.error)return reply(data,data.error==="paused"?404:data.error==="suspended"?403:data.error==="limit"?429:409)
   return reply(data)
 }catch{return reply({error:"unavailable"},503)}
}
