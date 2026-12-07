import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { hasFcmConfig, makeFcmSender } from "@/lib/unibix/fcm"
import { pushImageId } from "@/lib/unibix/push-image"
import { uidPattern } from "@/lib/unibix/identity"

export const runtime="nodejs"
export const dynamic="force-dynamic"
export const maxDuration=60
const out=(v:unknown,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const notReady=()=>out({error:"Could not confirm the operation; check the queue status before retrying."},503)
type Job={device_id:string;claim_id:string;title:string;body:string;route:"home"|"settings"}
const states=["queued","sending","accepted","unregistered","not_sent","unknown","skipped"] as const

const verifyConnection=makeFcmSender()
export async function GET(req:Request){
  if(req.headers.get("sec-fetch-site")==="cross-site"||new URL(req.url).searchParams.get("action")!=="connection")
    return out({error:"Not found"},404)
  try {
    const normal=await createClient()
    const {data:{user},error}=await normal.auth.getUser()
    if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))return out({error:"Forbidden"},403)
    const connected=hasFcmConfig()&&await verifyConnection.canAuthenticate()
    return out({connected,sendingEnabled:process.env.UNIBIX_PUSH_SEND_ENABLED==="1"},connected?200:503)
  }catch{return out({connected:false},503)}
}

export async function POST(req:Request){
  if(req.headers.get("sec-fetch-site")==="cross-site"||req.headers.get("origin")!==new URL(req.url).origin)
    return out({error:"Forbidden"},403)
  try {
    const normal=await createClient()
    const {data:{user},error}=await normal.auth.getUser()
    if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))return out({error:"Forbidden"},403)
    const s=await req.text()
    if(Buffer.byteLength(s)>4096)return out({error:"Invalid request"},400)
    let b:Record<string,unknown>
    try{b=JSON.parse(s)}catch{return out({error:"Invalid request"},400)}
    if(!b||typeof b!=="object"||Array.isArray(b))return out({error:"Invalid request"},400)
    const db=createServiceClient(),actor=user.id
    const enabled=process.env.UNIBIX_PUSH_ENABLED==="1"&&process.env.UNIBIX_PUSH_SEND_ENABLED==="1"&&hasFcmConfig()
    if(b.action==="status"&&!b.id)return out({enabled})
    if(b.action==="preview"){
      if(!enabled)return out({error:"Campus push sending is not enabled"},503)
      const title=typeof b.title==="string"?b.title.trim():"",body=typeof b.body==="string"?b.body.trim():""
      const route=b.route??"home"
      if(!title||title.length>120||!body||body.length>400||/[\u0000-\u001f\u007f]/.test(title+body)
        ||(route!=="home"&&route!=="settings"))return out({error:"Enter valid notification text"},400)
      const input=b.image
      if(input!==undefined&&typeof input!=="string")return out({error:"Enter a valid public Media Storage image link or ID."},400)
      const imageAssetId=typeof input==="string"&&input.trim()?pushImageId(input):null
      if(typeof input==="string"&&input.trim()&&!imageAssetId)return out({error:"Use a public TobixFuoye Media Storage image link or ID."},400)
      const args={p_actor:actor,p_title:title,p_body:body,p_route:route}
      const {data,error}=imageAssetId
        ?await db.rpc("unibix_fcm_preview_image",{...args,p_image:imageAssetId})
        :await db.rpc("unibix_fcm_preview",args)
      if(data?.code==="invalid_image")return out({error:"Choose a ready, public General or Advert JPG, PNG or WebP image up to 1 MB."},400)
      return error||!data?notReady():out(data,201)
    }
    const id=b.id
    if(typeof id!=="string"||!uidPattern.test(id))return out({error:"Invalid announcement"},400)
    if(b.action==="status"){
      const a=await db.from("unibix_fcm_announcements").select("id,title,body,route,audience_count,queued_at,image_asset_id").eq("actor",actor).eq("id",id).maybeSingle()
      if(a.error)return notReady()
      if(!a.data)return out({error:"Announcement not found"},404)
      const rows=await Promise.all(states.map(status=>db.from("unibix_fcm_deliveries")
        .select("device_id",{head:true,count:"exact"}).eq("campaign_id",id).eq("status",status)))
      if(rows.some(x=>x.error))return notReady()
      return out({enabled,imageAssetId:a.data.image_asset_id,title:a.data.title,body:a.data.body,route:a.data.route,status:a.data.queued_at?"queued":"draft",
        eligibleCount:a.data.audience_count,counts:Object.fromEntries(states.map((s,i)=>[s,rows[i].count??0]))})
    }
    if(!enabled)return out({error:"Campus push sending is not enabled"},503)
    async function reviewedImage(){
      const row=await db.from("unibix_fcm_announcements").select("image_asset_id").eq("actor",actor).eq("id",id).maybeSingle()
      if(row.error)return {failure:notReady()}
      if(!row.data)return {failure:out({error:"Announcement not found"},404)}
      const imageAssetId: string|undefined=row.data.image_asset_id??undefined
      if(imageAssetId){
        const check=await db.rpc("unibix_fcm_image_is_public",{p_id:imageAssetId})
        if(check.error)return {failure:notReady()}
        if(check.data!==true)return {failure:out({error:"This announcement image is no longer public or available. No notifications were sent by this request. Create a new announcement with an available image."},409)}
      }
      return {imageAssetId}
    }
    if(b.action==="queue"){
      if(b.confirm!==true||typeof b.expectedCount!=="number"||!Number.isSafeInteger(b.expectedCount)||b.expectedCount<1)
        return out({error:"Review and confirm the audience"},400)
      const image=await reviewedImage()
      if(image.failure)return image.failure
      const {data,error}=await db.rpc("unibix_fcm_enqueue",{p_actor:actor,p_id:id,p_expected:b.expectedCount})
      if(error)return notReady()
      if(data==="missing")return out({error:"Announcement not found"},404)
      if(data!=="queued")return out({error:"Review expired; preview again"},409)
      return out({id,status:"queued"})
    }
    if(b.action!=="dispatch"||b.confirm!==true)return out({error:"Confirm dispatch explicitly"},400)
    const image=await reviewedImage()
    if(image.failure)return image.failure
    const send=makeFcmSender()
    if(!await send.canAuthenticate())return out({error:"Firebase authorization could not be refreshed; no work claimed."},503)
    const claim=await db.rpc("unibix_fcm_claim",{p_actor:actor,p_id:id,p_limit:12})
    if(claim.error)return notReady()
    const jobs=(claim.data??[]) as Job[]
    let recorded=0
    async function deliver(job:Job){
      const device=await db.from("unibix_fcm_devices").select("fcm_token").eq("id",job.device_id)
        .gt("updated_at",new Date(Date.now()-30*86_400_000).toISOString()).maybeSingle()
      if(device.error)return
      let state="skipped"
      if(device.data){
        const {status}=await send(device.data.fcm_token,{title:job.title,body:job.body,route:job.route,imageAssetId:image.imageAssetId})
        state=status==="retry"?"unknown":status==="misconfigured"||status==="rejected"?"not_sent":status
        if(status==="unregistered")await db.from("unibix_fcm_devices").delete()
          .eq("id",job.device_id).eq("fcm_token",device.data.fcm_token)
      }
      const q=await db.from("unibix_fcm_deliveries").update({status:state}).eq("campaign_id",id)
        .eq("device_id",job.device_id).eq("claim_id",job.claim_id).eq("status","sending").select("device_id").maybeSingle()
      if(!q.error&&q.data)recorded++
    }
    for(let i=0;i<jobs.length;i+=4)await Promise.allSettled(jobs.slice(i,i+4).map(deliver))
    return out({processed:jobs.length,recorded})
  }catch{return notReady()}
}
