import "server-only"
import { aiReplyAllowed, aiReplyRollout } from "./ai-reply-rollout.mjs"
import type { createServiceClient } from "@/lib/supabase/service"
import { isAiReplyAction, parseAiReply } from "./ai-reply-contract.mjs"
export { isAiReplyAction }

type DB = ReturnType<typeof createServiceClient>
const out = (data:object,status=200) => Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const unavailable = () => out({error:"Reply alerts are not available right now."},503)
const missing = () => out({error:"Reply not found."},404)
export async function aiReplyApi(db:DB,verifiedUid:string,body:Record<string,unknown>) {
  // The verified identity comes from the gateway, never request JSON.
  if(!aiReplyAllowed(aiReplyRollout(process.env),verifiedUid)) return unavailable()
  const input=parseAiReply(body)
  if(!input) return out({error:"Invalid reply request."},400)
  const {requestId,installationId,action}=input
  const selection=()=>db.from("unibix_ai_reply_jobs")
  const where={owner_uid:verifiedUid,installation:installationId,request_id:requestId}
  const current=()=>selection().select("state,answer,revision,failure_reason").match(where).gt("expires_at",new Date().toISOString()).maybeSingle()
  if(action==="ai-reply-start") {
    const metered=process.env.UNIBIX_CENTRE_ENABLED==="1"&&(await (await import("@/lib/revenue/core")).policy())?.ai_meter
    const {data,error}=await db.rpc(metered?"unibix_ai_reply_metered_enqueue":"unibix_ai_reply_enqueue",{p_uid:verifiedUid,p_installation:installationId,p_request:requestId,p_messages:input.messages})
    if(error) return unavailable()
    if(data==="not_registered") return out({error:"This device is not registered for notifications."},403)
    if(data==="credits") return out({error:"Daily AI credits used. Try again tomorrow."},429)
    if(data==="limited") return out({error:"You’ve reached the TobixAI message limit. Try again later."},429)
    if(data==="pending") return out({requestId,status:"pending"},202)
    if(data!=="existing") return unavailable()
  }
  if(action==="ai-reply-presence") {
    const {error}=await selection().update({foreground:input.state==="foreground",revision:input.revision})
      .match(where).eq("acknowledged",false).lt("revision",input.revision).gt("expires_at",new Date().toISOString())
    if(error) return unavailable()
    const row=await current()
    if(row.error) return unavailable()
    return row.data ? out({requestId,revision:row.data.revision}) : missing()
  }
  if(action==="ai-reply-ack") {
    const {data,error}=await db.rpc("unibix_ai_reply_metered_ack",{p_uid:verifiedUid,p_installation:installationId,p_request:requestId})
    return error ? unavailable() : data ? out({requestId,acknowledged:true}) : missing()
  }
  const {data,error}=await current()
  if(error) return unavailable()
  if(!data) return missing()
  const payload={requestId,status:data.state,...(data.state==="ready"?{reply:data.answer}:data.state==="failed"&&data.failure_reason?{failureReason:data.failure_reason}:{})}
  return out(payload,action==="ai-reply-start" && data.state==="pending"?202:200)
}
