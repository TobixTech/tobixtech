import "server-only"
import {aiNotificationAllowed,aiNotificationScope} from "@/lib/unibix/ai-notification-scope.mjs"
import {aiReplyRollout} from "@/lib/unibix/ai-reply-rollout.mjs"
import {createHmac,timingSafeEqual} from "node:crypto"
import {createServiceClient} from "@/lib/supabase/service"
import {generateTobixAiReply} from "@/lib/unibix/tobix-ai-v12"
import {hasFcmConfig,makeFcmSender} from "@/lib/unibix/fcm"

export const runtime="nodejs"
export const dynamic="force-dynamic"
export const maxDuration=60
const out=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const sender=makeFcmSender()
function trusted(req:Request) {
  const key=process.env.UNIBIX_AI_REPLY_CRON_SECRET?.trim()
  const signed=req.headers.get("x-unibix-ai-run")
  if(!key || !/^[a-f0-9]{64}$/.test(key) || !signed || signed.length!==112 || new URL(req.url).search) return null
  const m=/^(\d{10})\.([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})\.([a-f0-9]{64})$/.exec(signed)
  if(!m)return null
  const [,stamp,nonce,signature]=m
  const age=Math.floor(Date.now()/1000)-Number(stamp)
  if(age < -10 || age > 90)return null
  const expected=createHmac("sha256",key).update("unibix-ai-reply-v1:"+stamp+":"+nonce).digest()
  return timingSafeEqual(expected,Buffer.from(signature,"hex"))?nonce:null
}
export async function GET(req:Request) {
  const nonce=trusted(req)
  if(!nonce) return out({error:"Not found."},404)
  const rollout=aiReplyRollout(process.env)
  if(!rollout) return out({error:"Not available."},503)
  const scope={p_owner:rollout.scopedOwner}
  const v2=aiNotificationScope(process.env,rollout)
  try {
    const db=createServiceClient()
    const proof=await db.rpc("unibix_ai_reply_scheduler_consume",{p_nonce:nonce})
    if(proof.error) return out({error:"Unavailable."},503)
    if(proof.data!==true) return out({error:"Not found."},404)
    const claim=await db.rpc("unibix_ai_reply_claim",scope)
    if(claim.error || !Array.isArray(claim.data)) return out({error:"Unavailable."},503)
    const row=claim.data[0]
    if(row) {
      const answer=await generateTobixAiReply(row.messages)
      if(answer || row.attempts>=3) {
        const params={p_uid:row.owner_uid,p_installation:row.installation,p_request:row.request_id,p_lease:row.lease,p_answer:answer}
        const quickReady=v2!==null&&aiNotificationAllowed(v2,row.owner_uid)&&process.env.UNIBIX_AI_NOTIFICATION_QUICK_REPLY_ENABLED==="1"
        const finish=quickReady && v2 ? await db.rpc("unibix_ai_notification_finish",{...params,p_quick_ready:true,p_tag:v2.tag})
          : await db.rpc("unibix_ai_reply_finish",params)
        if(finish.error) return out({error:"Unavailable."},503)
      }
    }
    if(process.env.UNIBIX_AI_REPLY_PUSH_ENABLED==="1" && process.env.UNIBIX_PUSH_ENABLED==="1"
        && process.env.UNIBIX_PUSH_SEND_ENABLED==="1" && hasFcmConfig()){
      await sender.sendAiReply(async()=>{
        const selected=v2 ? await db.rpc("unibix_ai_notification_claim",{p_scope:rollout.scopedOwner,p_v2_scope:v2.owner,p_tag:v2.tag})
          : await db.rpc("unibix_ai_reply_claim_push",scope)
        if(selected.error || !Array.isArray(selected.data))throw Error("Dispatch unavailable")
        const target=selected.data[0]
        return target ? {requestId:target.request_id,device:target.fcm_token,preview:v2!==null && target.preview===true} : null
      })
      // An ambiguous provider response is never automatically re-sent. Reply stays available in Get.
    }
    return out({processed:row?1:0})
  } catch {
    return out({error:"Unavailable."},503)
  }
}
