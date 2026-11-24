import "server-only"
import {createServiceClient} from "@/lib/supabase/service"
import {type EventType,optionalEvents} from "./templates"
type Payload={campaignId?:string;name?:string;title?:string;message?:string;url?:string}
type Args={recipientEmail:string;eventType:EventType;subject:string;payload:Payload;idempotencyKey:string;scheduledAt?:string}
export async function queueNotification(input:Args){
 const email=input.recipientEmail.trim().toLowerCase()
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return {queued:false,reason:"invalid_email"}
 const db=createServiceClient()
 if(optionalEvents.has(input.eventType)){
  const {data:pref,error}=await db.from("email_preferences")
   .select("opted_in,consent_source,cbt_updates,community_updates,accommodation_updates").eq("email",email).maybeSingle()
  if(error)return {queued:false,reason:"preferences_unavailable"}
  const enabled=input.eventType==="campaign_broadcast"?pref?.opted_in===true&&pref?.consent_source==="student_opt_in":
    input.eventType.startsWith("cbt_")?pref?.cbt_updates:
    input.eventType==="community_post"?pref?.community_updates:pref?.accommodation_updates
  if(!enabled)return {queued:false,reason:"not_subscribed"}
 }
 const {error}=await db.from("notification_outbox").upsert({
  event_type:input.eventType,recipient_email:email,subject:input.subject.slice(0,180),
  payload:input.payload,scheduled_at:input.scheduledAt||new Date().toISOString(),idempotency_key:input.idempotencyKey
 },{onConflict:"idempotency_key",ignoreDuplicates:true})
 return error?{queued:false,reason:"queue_unavailable"}:{queued:true}
}
