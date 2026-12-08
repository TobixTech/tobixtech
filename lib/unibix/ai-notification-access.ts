import "server-only"
import {createHash,randomBytes} from "node:crypto"
import {uidPattern} from "./identity"
import type {createServiceClient} from "@/lib/supabase/service"
import {aiReplyAllowed,aiReplyRollout} from "./ai-reply-rollout.mjs"
import {parseAiReply} from "./ai-reply-contract.mjs"
import {parseNotificationAccess,parseNotificationCredential,parseNotificationProvision} from "./ai-notification-contract.mjs"

type DB=ReturnType<typeof createServiceClient>
const out=(data:object,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const unavailable=()=>out({error:"Notification replies are unavailable."},503)
const missing=()=>out({error:"Notification reply not found."},404)
const hash=(secret:string)=>createHash("sha256").update(secret,"utf8").digest("hex")
const schemaReady=()=>process.env.UNIBIX_AI_NOTIFICATION_SCHEMA_READY==="1"
const previewReady=()=>schemaReady()&&process.env.UNIBIX_AI_NOTIFICATION_PREVIEW_ENABLED==="1"
const quickReady=()=>process.env.UNIBIX_AI_NOTIFICATION_QUICK_REPLY_ENABLED==="1"

function verifiedSession(request:Request,owner:string):string|null {
  try {
    const token=/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(request.headers.get("authorization")??"")?.[1]
    if(!token || token.length>9000)return null
    const data=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString("utf8"))
    return data?.sub===owner&&typeof data.session_id==="string"&&uidPattern.test(data.session_id)?data.session_id:null
  } catch {return null}
}

// Only called after the existing mobile getUser bearer and profile ownership checks.
export async function aiNotificationProvision(db:DB,request:Request,owner:string,body:unknown) {
  if(!schemaReady()||!aiReplyAllowed(aiReplyRollout(process.env),owner))return unavailable()
  const p=parseNotificationProvision(body)
  if(!p)return out({error:"Invalid notification capability."},400)
  if(p.preview&&!previewReady()||p.quickReply&&!quickReady())return unavailable()
  const session=verifiedSession(request,owner)
  if(!session)return missing()
  const secret=p.preview?randomBytes(32).toString("hex"):null
  try {
    const {data,error}=await db.rpc("unibix_ai_notification_provision",{
      p_owner:owner,p_installation:p.installationId,p_session:session,p_revision:p.revision,
      p_hash:secret?hash(secret):null,p_quick:p.quickReply
    })
    if(error)return unavailable()
    if(typeof data!=="string"||!uidPattern.test(data))return out({error:"Device not registered or credential revision already used."},409)
    return secret?out({deviceId:data,secret,expiresInSeconds:14400,revision:p.revision}):out({revoked:true,revision:p.revision})
  }catch{return unavailable()}
}

export async function aiNotificationNativeAccess(db:DB,request:Request) {
  const rollout=aiReplyRollout(process.env)
  if(!rollout||!previewReady())return unavailable()
  if(request.headers.has("origin")||Number(request.headers.get("content-length"))>32768)return missing()
  const auth=parseNotificationCredential(request.headers.get("authorization"))
  if(!auth)return missing()
  try {
    const raw=await request.text()
    if(raw.length>32768)return missing()
    const input=parseNotificationAccess(JSON.parse(raw),parseAiReply)
    if(!input)return out({error:"Invalid notification action."},400)
    const scoped={p_device:auth.deviceId,p_installation:input.installationId,p_hash:hash(auth.secret),p_scope:rollout.scopedOwner}
    if(input.action==="preview"){
      const {data,error}=await db.rpc("unibix_ai_notification_preview",{...scoped,p_request:input.requestId})
      if(error)return unavailable()
      const row=Array.isArray(data)?data[0]:null
      return typeof row?.reply==="string"&&row.reply?out({requestId:input.requestId,reply:row.reply,canQuickReply:quickReady()&&row.can_quick_reply===true}):missing()
    }
    if(!quickReady())return unavailable()
    const {data,error}=await db.rpc("unibix_ai_notification_submit",{
      ...scoped,p_parent:input.parentRequestId,p_child:input.requestId,p_message:input.message
    })
    if(error)return unavailable()
    if(data==="pending"||data==="existing")return out({requestId:input.requestId,accepted:true},202)
    if(data==="limited")return out({error:"TobixAI message limit reached."},429)
    if(data==="used")return out({error:"This notification has already been answered."},409)
    return missing()
  }catch{return unavailable()}
}
