import "server-only"
import {allowance,policy,ready,previewOnly} from "./core"
import {checkout,verify} from "./payments"
import {createServiceClient} from "@/lib/supabase/service"
import {readAccommodationIntake,launchEnabled} from "@/lib/unibix/launch-controls"

export const uuid=(id:unknown):id is string=>typeof id==="string"&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
export function reply(value:unknown,status=200){
 return Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}})
}
export async function service(who:{userId:string,email:string},body:Record<string,unknown>,fromApp=false){
 // This mode runs without any ledger, gateway, entitlement or rental queries.
 if(previewOnly()){
   if(body.op!=="access"&&body.op!=="summary")return reply({error:"Payments and changes are unavailable in preview."},403)
   return reply({level:"Preview",sales:false,sets:null,ai:null,chapters:null,session:null,
     departments:false,rentals:false,rewards:false,payments:[],upgrade:{cbt:false,ai:false,study:false}})
 }
 if(!ready())return reply({disabled:true},404)
 const db=createServiceClient(), uid=who.userId
 const p=await policy()
 const fail=()=>reply({error:"This action is unavailable. Refresh and try again."},409)
 switch(body.op){
 case "summary":case "access":{
   const access=await allowance(uid)
   // Only expose actual upgrade advantages, never plan configuration or spend budgets.
   const sales=p?.sales===true&&access.sales===true
   const upgrade={cbt:sales&&Number.isInteger(p?.basic_sets)&&Number.isInteger(p?.plus_sets)&&p.plus_sets>p.basic_sets,
     ai:sales&&p?.ai_meter===true&&Number.isInteger(p?.basic_ai)&&Number.isInteger(p?.plus_ai)&&p.plus_ai>p.basic_ai,
     study:sales&&Number.isInteger(p?.basic_chapters)&&p.basic_chapters>=1&&p.basic_chapters<100}
   const a={...access,upgrade,trialDays:access.level==="Trial"?(access.founding?p?.transition_days:p?.trial_days):undefined}
   if(body.op==="summary")return reply({level:a.level,expires:a.expires,trialDays:a.trialDays,sets:a.sets,ai:a.ai,sales:a.sales,chapters:a.chapters,upgrade:a.upgrade})

   const {data,error}=await db.from("plus_ledger").select("ref,kind,status,amount,created_at,paid_at,expires").eq("owner_id",uid).order("created_at",{ascending:false}).limit(12)
   if(error)throw error
   const {data:session}=p?.single_login?await db.from("plus_sessions").select("device,last_seen").eq("owner_id",uid).maybeSingle():{data:null}
   const hasVisits=await db.from("plus_visits").select("id").eq("student",uid).limit(1)
   return reply({...a,payments:data,session,hasVisits:!!hasVisits.data?.length,rentals:!!a.rentals&&await launchEnabled("accommodations",db)})
 }
 case "reward-intent":{
   if(!p?.rewards)return fail()
   const a=await allowance(uid)
   const eligible=(body.kind==="bonus_ai"&&a.ai===0)||(body.kind==="bonus_set"&&a.sets===0)||(body.kind==="bonus_guide"&&a.level==="Basic")
   if(!eligible||!a.rewardsLeft)return fail()
   const token=(await import("./rewards")).rewardIntent(uid,body.kind)
   return token?reply({customData:token}):fail()
 }
 case "checkout":
   if(!p?.sales||process.env.UNIBIX_PAYMENTS_READY!=="1")return fail()
   return reply(await checkout(uid,who.email,Number(body.price),Number(body.months),fromApp))
 case "verify":return reply({paid:await verify(String(body.ref),uid)})
 case "department":{
   if(!p?.departments||!uuid(body.group))return fail()
   const {data}=await db.from("plus_groups").select("department,representative,seats").eq("id",body.group).eq("active",true).maybeSingle()
   if(!data)return fail()
   if(data.representative!==uid)return reply({department:data.department})
   const {count}=await db.from("plus_invites").select("member",{head:true,count:"exact"}).eq("group_id",body.group)
   return reply({department:data.department,seats:data.seats,joined:count})
 }
 case "join":{
   if(!p?.departments||!uuid(body.group))return fail()
   const {data,error}=await db.rpc("plus_join",{p_group:body.group,p_user:uid})
   return error?fail():reply({sponsored:data})
 }
 case "request-code":case "visit":case "visits":case "message":case "step":{
   if(body.op==="visits"){
     const {data,error}=await db.from("plus_visits").select("id,listing,mode,status,confirmed_at,inspection_note,quoted_ngn,hold_until,accommodations(name)").eq("student",uid).order("updated_at",{ascending:false}).limit(30)
     if(error)return fail()
     const messages=await db.from("plus_messages").select("visit,message,staff,created_at").in("visit",data.map(row=>row.id)).eq("internal",false).order("created_at",{ascending:false}).limit(200)
     if(messages.error)return fail()
     const requests=await db.from("unibix_owned_booking_requests").select("managed_visit,state,agreement_id").eq("owner_uid",uid).in("managed_visit",data.map(row=>row.id))
     if(requests.error)return fail()
     const ids=requests.data.filter(r=>r.state==="issued").map(r=>r.agreement_id)
     const agreements=ids.length?await db.from("agreement_codes").select("id,code").eq("auth_user_id",uid).in("id",ids):{data:[],error:null}
     if(agreements.error)return fail()
     const visits=data.map(row=>{
       const request=requests.data.find(r=>r.managed_visit===row.id)
       const agreement=agreements.data?.find(a=>a.id===request?.agreement_id)
       return {...row,request:request?.state,bookingId:agreement?.id,code:agreement?.code}
     })
     return reply({visits,messages:messages.data.reverse()})
   }
   if(!p?.rentals||!await launchEnabled("accommodations",db))return fail()
   if(body.op==="visit"){
     if(!await readAccommodationIntake(db))return fail()
     if(!uuid(body.listing)||!["student","representative","video"].includes(String(body.mode)))return fail()
     const {data}=await db.from("accommodations").select("id").eq("id",body.listing).eq("is_available",true).gt("rooms_available",0).or("occupancy_mode.is.null,occupancy_mode.in.(both,solo)").maybeSingle()
     if(!data)return fail()
     await db.from("plus_visits").update({status:"expired"}).eq("student",uid).eq("listing",body.listing).eq("status","held").lte("hold_until",new Date().toISOString())
     const result=await db.from("plus_visits").insert({listing:body.listing,mode:body.mode,student:uid})
     return result.error&&result.error.code!=="23505"?fail():reply({ok:true})
   }
   if(!uuid(body.visit))return fail()
   if(body.op==="request-code"){
     if(!await readAccommodationIntake(db))return fail()
     const {data:v}=await db.from("plus_visits").select("listing,quoted_ngn").eq("id",body.visit).eq("student",uid).eq("status","held").gt("hold_until",new Date().toISOString()).maybeSingle()
     if(!v||v.quoted_ngn!==body.price)return fail()
     const [profile,listing]=await Promise.all([
       db.from("user_profiles").select("name").eq("auth_user_id",uid).eq("email",who.email.toLowerCase()).order("last_seen_at",{ascending:false}).limit(1).maybeSingle(),
       db.from("accommodations").select("name").eq("id",v.listing).eq("is_available",true).eq("max_price",v.quoted_ngn).maybeSingle()
     ])
     const name=profile.data?.name?.trim().slice(0,80)
     if(!name||name.length<2||!listing.data?.name)return fail()
     const {data,error}=await db.rpc("unibix_request_owned_booking",{p_owner:uid,p_listing:v.listing,p_accepted_rent:v.quoted_ngn,p_accepted_name:listing.data.name.trim().slice(0,160).trim(),p_student_name:name})
     if(error||!["pending","issued"].includes(data?.state))return fail()
     const bound=await db.from("unibix_owned_booking_requests").select("id").eq("id",data.id).eq("owner_uid",uid).eq("managed_visit",body.visit).maybeSingle()
     return bound.data?reply({ok:true}):fail()
   }
   if(body.op==="message"){
     const message=String(body.message||"").trim()
     if(!message||message.length>1200)return fail()
     const {data}=await db.from("plus_visits").select("id").eq("student",uid).eq("id",body.visit).maybeSingle()
     if(!data)return fail()
     const result=await db.from("plus_messages").insert({visit:data.id,sender:uid,staff:false,message})
     return result.error?fail():reply({ok:true})
   }
   const result=await db.rpc("plus_visit_step",{p_id:body.visit,p_actor:uid,p_staff:false,p_next:body.next,p_price:body.price??null,p_hours:null,p_note:null})
   return result.error?fail():reply({ok:true})
 }
 default:return fail()
 }
}
