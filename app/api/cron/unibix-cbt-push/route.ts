import { timingSafeEqual } from "node:crypto"
import { createServiceClient } from "@/lib/supabase/service"
import { dispatchCbtPushBatch } from "@/lib/unibix/cbt-inbox-v12"
import { hasFcmConfig, makeFcmSender } from "@/lib/unibix/fcm"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

const reply = (body: unknown,status=200) =>
  Response.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})

function trusted(request: Request) {
  const expected = process.env.UNIBIX_CBT_CRON_SECRET?.trim()
  const supplied = request.headers.get("authorization")
  if (!expected || expected.length < 16 || !supplied || supplied.length > 1000) return false
  const a = Buffer.from("Bearer "+expected)
  const b = Buffer.from(supplied)
  return a.length === b.length && timingSafeEqual(a,b)
}

const sender=makeFcmSender()

export async function GET(request: Request) {
  if (!trusted(request)) return reply({error:"Unauthorized"},401)
  if(new URL(request.url).searchParams.get("check")==="connection") {
    const connected=hasFcmConfig()&&await sender.canAuthenticate()
    return reply({connected},connected?200:503)
  }
  if (process.env.UNIBIX_CBT_PUSH_ENABLED!=="1" || process.env.UNIBIX_PUSH_ENABLED!=="1"
    || process.env.UNIBIX_PUSH_SEND_ENABLED!=="1" || !hasFcmConfig()) return reply({enabled:false})
  try {
    const result = await dispatchCbtPushBatch(createServiceClient(),sender)
    return result.ready ? reply({enabled:true,claimed:result.claimed,recorded:result.recorded})
      : reply({error:"CBT push queue not ready"},503)
  } catch { return reply({error:"CBT push queue unavailable"},503) }
}
