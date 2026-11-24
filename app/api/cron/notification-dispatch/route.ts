import {NextRequest,NextResponse} from "next/server"
import {isAuthorizedCron} from "@/lib/notifications/cron-auth"
import {createServiceClient} from "@/lib/supabase/service"
import {sendEmail} from "@/lib/email"
import {renderNotification,type EventType} from "@/lib/notifications/templates"
export const runtime="nodejs"
export const dynamic="force-dynamic"
export const maxDuration=60

const allowed=new Set<EventType>(["cbt_result","cbt_revision","community_post","accommodation_update","occupant_message","campaign_broadcast","account_security"])
export async function GET(request:NextRequest){
 if(!isAuthorizedCron(request))return NextResponse.json({error:"Forbidden"},{status:403})
 const db=createServiceClient()
 const {data:rows,error}=await db.rpc("notification_claim_due",{p_limit:12})
 if(error){console.error("[notifications] claim failed",error.code);return NextResponse.json({error:"Notification queue unavailable"},{status:503})}
 let sent=0,failed=0
 for(const row of rows||[]){
  const type=row.event_type as EventType
  const valid=allowed.has(type)&&typeof row.recipient_email==="string"&&typeof row.subject==="string"
  const payload=row.payload&&typeof row.payload==="object"&&!Array.isArray(row.payload)?row.payload:{}
  const {data:preferences,error:prefError}=await db.from("email_preferences")
    .select("unsubscribe_token,opted_in,consent_source,cbt_updates,community_updates,accommodation_updates")
    .eq("email",row.recipient_email).maybeSingle()
  const eventAllowed=type==="campaign_broadcast"?preferences?.opted_in===true&&preferences?.consent_source==="student_opt_in":
    type==="account_security"?
    true:type==="cbt_result"||type==="cbt_revision"?preferences?.cbt_updates===true:
    type==="community_post"||type==="occupant_message"?preferences?.community_updates===true:
    type==="accommodation_update"?preferences?.accommodation_updates===true:false
  if(prefError||!eventAllowed){
    await db.from("notification_outbox").update({
      status:prefError?"failed":"canceled",updated_at:new Date().toISOString(),
      last_error:prefError?"Preferences unavailable":"Recipient unsubscribed"
    }).eq("id",row.id).eq("status","sending")
    continue
  }
  const withUnsubscribe={...payload,...(preferences?.unsubscribe_token?{
    unsubscribeUrl:"https://tobixfuoye.com.ng/api/email/unsubscribe?token="+encodeURIComponent(preferences.unsubscribe_token)
  }:{})}
  const result=valid?await sendEmail({
    to:row.recipient_email,subject:row.subject,html:renderNotification(type,withUnsubscribe),idempotencyKey:row.idempotency_key
  }):{ok:false,error:"Invalid notification event",id:undefined}
  const successful=result.ok===true
  if(successful)sent++;else failed++
  // Keep retryable failures bounded. No arbitrary requests may call this worker.
  const retryAt=new Date(Date.now()+Math.min(3600000,Math.pow(2,Math.min(6,row.attempts))*60000)).toISOString()
  await db.from("notification_outbox").update({
   status:successful?"sent":"failed",provider_id:successful&&('id' in result)?result.id??null:null,
   last_error:successful?null:"Provider delivery failure",
   sent_at:successful?new Date().toISOString():null,
   scheduled_at:retryAt,updated_at:new Date().toISOString()
  }).eq("id",row.id).eq("status","sending")
  if(type==="campaign_broadcast"&&typeof payload.campaignId==="string"){
    const campaignId=payload.campaignId
    await db.from("email_campaign_sends").upsert({
      campaign_id:campaignId,email:row.recipient_email,
      status:successful?"sent":"failed",provider_id:successful&&"id" in result?result.id??null:null,
      error:successful?null:"Delivery failed",
      sent_at:successful?new Date().toISOString():null
    },{onConflict:"campaign_id,email"})
    const [sentCount,failedCount,pendingCount]=await Promise.all([
      db.from("email_campaign_sends").select("id",{head:true,count:"exact"}).eq("campaign_id",campaignId).eq("status","sent"),
      db.from("email_campaign_sends").select("id",{head:true,count:"exact"}).eq("campaign_id",campaignId).eq("status","failed"),
      db.from("email_campaign_sends").select("id",{head:true,count:"exact"}).eq("campaign_id",campaignId).eq("status","pending")
    ])
    const remain=pendingCount.count||0
    await db.from("email_campaigns").update({
      sent_count:sentCount.count||0,failed_count:failedCount.count||0,
      status:remain?"queued":failedCount.count?"sent_with_errors":"sent",
      updated_at:new Date().toISOString()
    }).eq("id",campaignId)
  }
 }
 return NextResponse.json({claimed:(rows||[]).length,sent,failed},{headers:{"Cache-Control":"no-store"}})
}
