import "server-only"
import {timingSafeEqual} from "node:crypto"
import {createServiceClient} from "@/lib/supabase/service"
import {generateTobixAiReply} from "@/lib/unibix/tobix-ai-v12"

export const runtime="nodejs"
export const dynamic="force-dynamic"
export const maxDuration=60
const out=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}})
function authorized(req:Request) {
  const secret=process.env.CRON_SECRET
  if(!secret || secret.length<32) return false
  const expected=Buffer.from("Bearer "+secret)
  const actual=Buffer.from(req.headers.get("authorization")??"")
  return expected.length===actual.length && timingSafeEqual(expected,actual)
}
export async function GET(req:Request) {
  if(!authorized(req)) return out({error:"Not found."},404)
  if(process.env.UNIBIX_AI_REPLY_JOBS_ENABLED!=="1" || process.env.UNIBIX_TOBIX_AI_ENABLED!=="1") return out({error:"Not available."},503)
  try {
    const db=createServiceClient()
    const cleanup=await db.rpc("unibix_ai_reply_cleanup")
    if(cleanup.error) return out({error:"Unavailable."},503)
    const claim=await db.rpc("unibix_ai_reply_claim")
    if(claim.error || !Array.isArray(claim.data)) return out({error:"Unavailable."},503)
    const row=claim.data[0]
    if(!row) return out({processed:0})
    const where={owner_uid:row.owner_uid,installation:row.installation,request_id:row.request_id,lease:row.lease,state:"pending",acknowledged:false}
    const answer=await generateTobixAiReply(row.messages)
    // The lease CAS prevents cancelled, expired, or reassigned jobs from being overwritten.
    if(answer || row.attempts>=3) {
      const result=await db.from("unibix_ai_reply_jobs").update({
        state:answer?"ready":"failed",answer:answer??null,messages:null,lease:null
      }).match(where).gt("expires_at",new Date().toISOString())
      if(result.error) return out({error:"Unavailable."},503)
    }
    // A transient generation failure inherits the lease backoff and is retried by a later run.
    // Intentionally no FCM send in this foundation. Do not enable until delivery/cleanup checks pass.
    return out({processed:1})
  } catch {
    return out({error:"Unavailable."},503)
  }
}
