import { automaticPushCutoff } from "@/lib/unibix/push-cutover"
import { createHmac, timingSafeEqual } from "node:crypto"
import { createServiceClient } from "@/lib/supabase/service"
import { dispatchCbtPushBatch } from "@/lib/unibix/cbt-inbox-v12"
import { hasFcmConfig, makeFcmSender } from "@/lib/unibix/fcm"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

const reply = (body: unknown,status=200) =>
  Response.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})

function trusted(request: Request) {
  const key = process.env.UNIBIX_CBT_CRON_SECRET?.trim()
  const signed = request.headers.get("x-unibix-cbt-run")
  if (!key || !/^[a-f0-9]{64}$/.test(key) || !signed || signed.length > 135) return null
  const m = /^(\d{10})\.([a-f0-9-]{36})\.(probe|dispatch)\.([a-f0-9]{64})$/.exec(signed)
  if (!m) return null
  const [,stamp,nonce,action,signature]=m
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(nonce))return null
  const delta=Math.floor(Date.now()/1000)-Number(stamp)
  if(delta < -10 || delta > 90)return null
  const expected=createHmac("sha256",key).update("unibix-cbt-v1:"+stamp+":"+nonce+":"+action).digest()
  if(!timingSafeEqual(expected,Buffer.from(signature,"hex")))return null
  return {nonce, action}
}

const sender=makeFcmSender()

export async function GET(request: Request) {
  const run=trusted(request)
  if (!run || new URL(request.url).search) return reply({error:"Unauthorized"},401)
  try {
    const db=createServiceClient()
    const {data:claimed,error}=await db.rpc("unibix_cbt_scheduler_consume",{p_nonce:run.nonce,p_action:run.action})
    if(error)return reply({error:"Scheduler authorization unavailable"},503)
    if(claimed!==true)return reply({error:"Unauthorized"},401)
    if(run.action==="probe") {
      const connected=hasFcmConfig()&&await sender.canAuthenticate()
      return reply({connected},connected?200:503)
    }
    if (process.env.UNIBIX_CBT_PUSH_ENABLED!=="1" || process.env.UNIBIX_PUSH_ENABLED!=="1"
      || process.env.UNIBIX_PUSH_SEND_ENABLED!=="1" || !hasFcmConfig()) return reply({enabled:false})
    const cutoff = automaticPushCutoff()
    if (cutoff === null) return reply({enabled:false})
    const result = await dispatchCbtPushBatch(db,sender,cutoff)
    return result.ready ? reply({enabled:true,claimed:result.claimed,recorded:result.recorded})
      : reply({error:"CBT push queue not ready"},503)
  } catch { return reply({error:"CBT push queue unavailable"},503) }
}
