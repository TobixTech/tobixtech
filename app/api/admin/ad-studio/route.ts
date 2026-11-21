import {NextRequest,NextResponse} from "next/server"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {hasTrustedAdminRole} from "@/lib/admin-role"
import {isSlotKey,SLOT_INFO} from "@/lib/ads/studio"

export const dynamic="force-dynamic"
const noStore={"Cache-Control":"no-store"}
async function permitted(){
 const auth=await createClient()
 const {data:{user},error}=await auth.auth.getUser()
 return !error&&hasTrustedAdminRole(user)
}
export async function GET(){
 if(!(await permitted()))return NextResponse.json({error:"Forbidden"},{status:403})
 const db=createServiceClient()
 const from=new Date(Date.now()-30*86400000).toISOString().slice(0,10)
 const [campaigns,slots,analytics,inquiries,runtime]=await Promise.all([
  db.from("ads").select("*").order("priority",{ascending:false}),
  db.from("ad_placements").select("*").order("sort_order",{ascending:true}),
  db.from("ad_analytics_daily").select("day,ad_id,slot_key,event_type,total").gte("day",from).limit(20000),
  db.from("ad_inquiries").select("id,business_name,contact_name,email,whatsapp,interested_placement,budget_band,message,status,created_at").order("created_at",{ascending:false}).limit(150),
  db.from("ad_runtime_settings").select("interstitial_enabled,interstitial_auto_close_seconds").eq("id",1).maybeSingle(),
 ])
 if(campaigns.error||slots.error||analytics.error||inquiries.error||runtime.error){
  console.error("[ad-studio] missing config",campaigns.error?.code,slots.error?.code,analytics.error?.code,inquiries.error?.code,runtime.error?.code)
  return NextResponse.json({error:"Ad Studio is not fully configured. Apply the new database migration before using it."},{status:503})
 }
 const byCampaign:Record<string,{impressions:number;clicks:number;dismissals:number}>={}
 const overall={impressions:0,clicks:0,dismissals:0}
 for(const e of analytics.data||[]){
  if(!byCampaign[e.ad_id])byCampaign[e.ad_id]={impressions:0,clicks:0,dismissals:0}
  const amount=Number(e.total||0)
  const key=e.event_type==="impression"?"impressions":e.event_type==="click"?"clicks":"dismissals"
  byCampaign[e.ad_id][key]+=amount
  overall[key]+=amount
 }
 return NextResponse.json({
  campaigns:campaigns.data||[],slots:slots.data||[],
  analytics:{overall,byCampaign,days:30},inquiries:inquiries.data||[],
  runtime:runtime.data||{interstitial_enabled:false,interstitial_auto_close_seconds:12}
 },{headers:noStore})
}
export async function PATCH(request:NextRequest){
 if(!(await permitted()))return NextResponse.json({error:"Forbidden"},{status:403})
 let input:Record<string,unknown>
 try{input=await request.json()}catch{return NextResponse.json({error:"Invalid JSON"},{status:400})}
 const db=createServiceClient()
 if(input.section==="runtime"){
  const duration=Number(input.interstitial_auto_close_seconds)
  if(typeof input.interstitial_enabled!=="boolean"||!Number.isInteger(duration)||duration<10||duration>15)
   return NextResponse.json({error:"Select a 10–15 second timeout and a valid enabled setting"},{status:400})
  const {data,error}=await db.from("ad_runtime_settings").upsert({
   id:1,interstitial_enabled:input.interstitial_enabled,
   interstitial_auto_close_seconds:duration,updated_at:new Date().toISOString()
  },{onConflict:"id"}).select("interstitial_enabled,interstitial_auto_close_seconds").single()
  if(error||!data)return NextResponse.json({error:"Unable to save interstitial controls"},{status:500})
  return NextResponse.json({runtime:data},{headers:noStore})
 }
 if(input.section==="placement"){
  if(!isSlotKey(input.slot_key))return NextResponse.json({error:"Unknown placement"},{status:400})
  const slot=input.slot_key
  const spec=SLOT_INFO[slot]
  const patch:Record<string,unknown>={updated_at:new Date().toISOString()}
  if("active" in input){
   if(typeof input.active!=="boolean")return NextResponse.json({error:"Invalid enabled flag"},{status:400})
   patch.active=input.active
  }
  // Retain only internal/direct campaigns, regardless of stale client settings.
  patch.delivery_mode="internal_first"
  patch.network_enabled=false
  if("rotation_seconds" in input){
   const seconds=Number(input.rotation_seconds)
   if(!Number.isInteger(seconds)||!(seconds===0||(seconds>=30&&seconds<=180)))
    return NextResponse.json({error:"Rotation must be Off or between 30 and 180 seconds"},{status:400})
   patch.rotation_seconds=seconds
  }
  const {data,error}=await db.from("ad_placements").update(patch).eq("slot_key",slot).select("*").maybeSingle()
  if(error||!data)return NextResponse.json({error:"Unable to update placement"},{status:500})
  return NextResponse.json({slot:data},{headers:noStore})
 }
 if(input.section==="inquiry"){
  const id=input.id,status=input.status
  if(typeof id!=="string"||! /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ||
     !["new","contacted","approved","closed"].includes(String(status)))
   return NextResponse.json({error:"Invalid enquiry status request"},{status:400})
  const {data,error}=await db.from("ad_inquiries").update({status,updated_at:new Date().toISOString()}).eq("id",id).select("id,status").maybeSingle()
  if(error||!data)return NextResponse.json({error:"Could not update enquiry"},{status:500})
  return NextResponse.json({inquiry:data},{headers:noStore})
 }
 return NextResponse.json({error:"Unknown settings type"},{status:400})
}
