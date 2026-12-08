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
  const current=()=>selection().select("state,answer,revision").match(where).gt("expires_at",new Date().toISOString()).maybeSingle()
  if(action==="ai-reply-start") {
    const {data,error}=await db.rpc("unibix_ai_reply_enqueue",{p_uid:verifiedUid,p_installation:installationId,p_request:requestId,p_messages:input.messages})
    if(error) return unavailable()
    if(data==="not_registered") return out({error:"This device is not registered for notifications."},403)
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
    const {data,error}=await selection().update({acknowledged:true,foreground:true,state:"failed",messages:null,answer:null,lease:null})
      .match(where).gt("expires_at",new Date().toISOString()).select("request_id").maybeSingle()
    return error ? unavailable() : data ? out({requestId,acknowledged:true}) : missing()
  }
  const {data,error}=await current()
  if(error) return unavailable()
  if(!data) return missing()
  let continuation: {requestId:string; message:string}|undefined
  if(action==="ai-reply-get" && data.state==="ready" && process.env.UNIBIX_AI_NOTIFICATION_SCHEMA_READY==="1"){
    const related=await selection().select("quick_child,quick_child_message").match(where)
      .gt("expires_at",new Date().toISOString()).maybeSingle()
    if(related.error)return unavailable()
    if(typeof related.data?.quick_child==="string"&&typeof related.data.quick_child_message==="string")
      continuation={requestId:related.data.quick_child,message:related.data.quick_child_message}
  }
  const payload={requestId,status:data.state,...(data.state==="ready"?{reply:data.answer}:{}),...(continuation?{continuation}:{})}
  return out(payload,action==="ai-reply-start" && data.state==="pending"?202:200)
}
