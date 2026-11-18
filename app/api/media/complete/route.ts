import {NextResponse} from "next/server"
import {createServiceClient} from "@/lib/supabase/service"
import {matchesAccessToken,objectMetadata} from "@/lib/media/s3"
import {publicMediaUrl} from "@/lib/media/service"

export const runtime="nodejs"
export async function POST(request:Request) {
 try{
  const body=await request.json()
  const id=typeof body.id==="string"?body.id:""
  const token=typeof body.uploadToken==="string"?body.uploadToken:""
  if(!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id))return NextResponse.json({error:"Invalid media ID"},{status:400})
  const db=createServiceClient()
  const {data,error}=await db.from("media_assets")
   .select("id,object_key,bytes,mime_type,status,r2_ready,b2_ready,access_secret_hash")
   .eq("id",id).maybeSingle()
  if(error||!data||!matchesAccessToken(token,data.access_secret_hash))
    return NextResponse.json({error:"Upload not found"},{status:404})
  if(data.status==="ready") return NextResponse.json({url:publicMediaUrl(id),r2:data.r2_ready,b2:data.b2_ready})
  const [r2,b2]=await Promise.all([objectMetadata("r2",data.object_key),objectMetadata("b2",data.object_key)])
  const valid=(meta:{size:number;contentType:string}|null)=>meta!==null&&meta.size===data.bytes
    && meta.contentType.split(";")[0].trim()===data.mime_type
  const r2Ready=valid(r2),b2Ready=valid(b2)
  if(!r2Ready&&!b2Ready)return NextResponse.json({error:"No verified upload found. Retry uploading before finalizing."},{status:409})
  const {error:saveError}=await db.from("media_assets").update({
   status:"ready",r2_ready:r2Ready,b2_ready:b2Ready,primary_provider:r2Ready?"r2":"b2",
   updated_at:new Date().toISOString()
  }).eq("id",id).eq("status","pending")
  if(saveError)return NextResponse.json({error:"Unable to finalize media"},{status:503})
  return NextResponse.json({url:publicMediaUrl(id),r2:r2Ready,b2:b2Ready,
    backupPending:!r2Ready||!b2Ready},{headers:{"Cache-Control":"no-store"}})
 }catch{return NextResponse.json({error:"Unable to finalize upload"},{status:400})}
}
