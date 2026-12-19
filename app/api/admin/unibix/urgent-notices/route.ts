import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { hasFcmConfig, makeFcmSender } from "@/lib/unibix/fcm"
import { firstOfficialFuoyeSource,officialFuoyeSource,urgentNoticeId,urgentNoticeKinds } from "@/lib/unibix/urgent-campus-payload.mjs"

export const runtime="nodejs"
export const dynamic="force-dynamic"
export const maxDuration=60
const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const unavailable=()=>reply({error:"Could not confirm the notice operation. Refresh status before retrying."},503)
const enabled=()=>process.env.UNIBIX_URGENT_NOTICE_PUSH_ENABLED==="1"&&process.env.UNIBIX_PUSH_ENABLED==="1"&&process.env.UNIBIX_PUSH_SEND_ENABLED==="1"&&hasFcmConfig()
const states=["queued","sending","accepted","unregistered","not_sent","unknown","skipped"] as const
type Job={device_id:string;claim_id:string;owner_uid:string}

export async function POST(req:Request) {
  if(req.headers.get("sec-fetch-site")==="cross-site"||req.headers.get("origin")!==new URL(req.url).origin)
    return reply({error:"Forbidden"},403)
  try{
    const auth=await createClient()
    const {data:{user},error}=await auth.auth.getUser()
    if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))return reply({error:"Forbidden"},403)
    if(Number(req.headers.get("content-length"))>4096)return reply({error:"Invalid request"},400)
    const raw=await req.text()
    if(Buffer.byteLength(raw)>4096)return reply({error:"Invalid request"},400)
    let v:Record<string,unknown>
    try{v=JSON.parse(raw)}catch{return reply({error:"Invalid request"},400)}
    if(!v||typeof v!=="object"||Array.isArray(v))return reply({error:"Invalid request"},400)
    if(v.action==="status"&&!v.id)return reply({enabled:enabled()})
    // Reviewing eligible devices does not queue or send an alert.
    if(!enabled()&&v.action!=="status"&&v.action!=="preview")return reply({error:"Urgent FUOYE sending is disabled."},503)
    const db=createServiceClient(),actor=user.id
    if(v.action==="preview") {
      const slug=typeof v.slug==="string"?v.slug.trim():"",source=officialFuoyeSource(v.source)
      if(!/^[a-z0-9][a-z0-9-]{0,139}$/.test(slug)||!source||typeof v.kind!=="string"||!Object.hasOwn(urgentNoticeKinds,v.kind)||
        v.scope!=="fuoye-all"||v.verified!==true||typeof v.validHours!=="number"||!Number.isInteger(v.validHours)||v.validHours<1||v.validHours>24)
        return reply({error:"Verify the official source and confirm this affects all of FUOYE. Department or venue-only audiences are not supported."},400)
      const q=await db.from("talk_posts").select("id,slug,title,body,category").eq("slug",slug).eq("is_published",true)
        .in("category",["admission","admissions","campus"]).maybeSingle()
      if(q.error)return unavailable()
      const p=q.data
      if(!p||firstOfficialFuoyeSource(p.body)!==source)
        return reply({error:"Use a published School Updates post whose first official FUOYE link matches this source."},409)
      const title=typeof p.title==="string"?p.title.trim().slice(0,120):""
      if(!title||/[\u0000-\u001f\u007f]/.test(title))return reply({error:"Use a single-line title on the published notice."},400)
      const {data,error}=await db.rpc("unibix_urgent_fuoye_preview",{p_actor:actor,p_post:p.id,p_source:source,p_category:v.kind,
        p_title:p.title,p_body:p.body,p_slug:p.slug,p_post_category:p.category,p_expires:new Date(Date.now()+v.validHours*3_600_000-60_000).toISOString()})
      if(error||!data)return unavailable()
      if(data.code==="duplicate")return reply({error:"This post or official source already has a queued urgent alert."},409)
      if(data.code==="stale")return reply({error:"The notice changed. Review the published post again."},409)
      return reply({...data,title,source},201)
    }
    if(typeof v.id!=="string"||!urgentNoticeId(v.id))return reply({error:"Invalid notice"},400)
    const id=v.id
    const q=await db.from("unibix_urgent_fuoye_notices").select("post_id,title,source_url,audience_count,fingerprint,queued_at,expires_at")
      .eq("id",id).eq("actor",actor).maybeSingle()
    if(q.error)return unavailable()
    if(!q.data)return reply({error:"Notice not found"},404)
    const notice=q.data
    if(v.action==="status"){
      const counts=await Promise.all(states.map(status=>db.from("unibix_urgent_fuoye_deliveries")
        .select("device_id",{count:"exact",head:true}).eq("notice_id",id).eq("status",status)))
      if(counts.some(x=>x.error))return unavailable()
      return reply({id,enabled:enabled(),title:notice.title,source:notice.source_url,eligibleCount:notice.audience_count,
        queued:Boolean(notice.queued_at),counts:Object.fromEntries(states.map((s,i)=>[s,counts[i].count??0]))})
    }
    if(v.confirm!==true)return reply({error:"Explicit confirmation required"},400)
    if(v.action==="queue"){
      const n=v.expectedCount
      if(typeof n!=="number"||!Number.isSafeInteger(n)||n<1)return reply({error:"Review a nonempty eligible audience."},400)
      const {data,error}=await db.rpc("unibix_urgent_fuoye_queue",{p_actor:actor,p_id:id,p_expected:n})
      return error?unavailable():data==="queued"?reply({queued:true}):reply({error:data==="duplicate"?"This notice or source already has a queued urgent alert.":"The preview expired or the post changed. Review it again."},409)
    }
    if(v.action!=="dispatch"||!notice.queued_at)return reply({error:"Queue the reviewed notice first."},400)
    const sender=makeFcmSender()
    if(!await sender.canAuthenticate())return reply({error:"Firebase authorization failed; no jobs were claimed."},503)
    const claim=await db.rpc("unibix_urgent_fuoye_claim",{p_actor:actor,p_id:id,p_limit:12})
    if(claim.error)return unavailable()
    const jobs=(claim.data??[]) as Job[]
    let recorded=0
    async function deliver(job:Job){
      let sendToken:string|null=null
      const r=await sender.sendUrgentCampusNotice(async()=>{
        const valid=await db.rpc("unibix_urgent_fuoye_current",{p_post:notice.post_id,p_fingerprint:notice.fingerprint})
        if(valid.error)throw valid.error
        if(valid.data!==true||Date.parse(notice.expires_at)<=Date.now())return null
        const cutoff=new Date(Date.now()-30*86_400_000).toISOString()
        const device=await db.from("unibix_fcm_devices").select("fcm_token").eq("id",job.device_id).eq("owner_uid",job.owner_uid)
          .gt("updated_at",cutoff).gt("urgent_fuoye_opted_at",cutoff).maybeSingle()
        if(device.error)throw device.error
        if(!device.data)return null
        sendToken=device.data.fcm_token
        return {device:device.data.fcm_token,id:notice.post_id,title:notice.title,expiresAt:notice.expires_at}
      })
      const status=!r?"skipped":r.status==="retry"?"unknown":r.status==="misconfigured"||r.status==="rejected"?"not_sent":r.status
      if(status==="unregistered"&&sendToken)await db.from("unibix_fcm_devices").delete()
        .eq("id",job.device_id).eq("owner_uid",job.owner_uid).eq("fcm_token",sendToken)
      const result=await db.from("unibix_urgent_fuoye_deliveries").update({status}).eq("notice_id",id)
        .eq("device_id",job.device_id).eq("claim_id",job.claim_id).eq("status","sending").select("device_id").maybeSingle()
      if(!result.error&&result.data)recorded++
    }
    for(let i=0;i<jobs.length;i+=4)await Promise.allSettled(jobs.slice(i,i+4).map(deliver))
    return reply({processed:jobs.length,recorded})
  }catch{return unavailable()}
}
