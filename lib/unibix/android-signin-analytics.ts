import "server-only"
import { uidPattern } from "./identity"
import type { createServiceClient } from "@/lib/supabase/service"

type DB = ReturnType<typeof createServiceClient>
const out=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
export async function markAndroidSignIn(db:DB,request:Request,verifiedUid:string,body:Record<string,unknown>) {
  // Only called after gateway Auth getUser and canonical profile ownership checks.
  // Refuse body-supplied identity, session and timestamps; they're from the verified bearer + Auth DB.
  if (Object.keys(body).length!==1 || body.action!=="record-android-sign-in") return out({error:"Invalid sign-in marker."},400)
  if (process.env.VERCEL_ENV!=="production") return out({recorded:false})
  let id: string
  try {
    const bearer=/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(request.headers.get("authorization")??"")
    const payload=bearer?.[1].split(".")[1]
    if(!payload)return out({recorded:false})
    const proof: unknown = JSON.parse(Buffer.from(payload,"base64url").toString("utf8"))
    if(!proof || typeof proof!=="object" || !("sub" in proof) || proof.sub!==verifiedUid ||
       !("session_id" in proof) || typeof proof.session_id!=="string" || !uidPattern.test(proof.session_id)) return out({recorded:false})
    id=proof.session_id
  } catch {
    return out({recorded:false})
  }
  try {
    const {data,error}=await db.rpc("unibix_record_android_signin",{p_uid:verifiedUid,p_session:id})
      .abortSignal(AbortSignal.timeout(2500))
    return error ? out({recorded:false},503) : out({recorded:data===true})
  } catch {
    return out({recorded:false},503)
  }
}
