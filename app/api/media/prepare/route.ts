import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { canPrepareMedia,fileLimit,MIME,mediaIpHash, type MediaPurpose } from "@/lib/media/service"
import { hashAccessToken,secureAccessToken,signedObjectUrl,storageConfigured } from "@/lib/media/s3"
import { studyFilename } from "@/lib/media/study-filename"

export const runtime="nodejs"
export const dynamic="force-dynamic"
const purposes=new Set(["hostel","profile","study","advert","general"])
const MAX_PENDING_HOUR=12

export async function POST(request:Request) {
 try {
  const body=await request.json()
  if (!body||typeof body!=="object")return NextResponse.json({error:"Invalid request"},{status:400})
  const purpose=body.purpose as MediaPurpose
  if (!purposes.has(purpose)) return NextResponse.json({error:"Invalid or protected upload category"},{status:403})
  const mime=typeof body.contentType==="string"?body.contentType:""
  const size=Number(body.size)
  const max=fileLimit(purpose,mime)
  if (!max || !Number.isSafeInteger(size) || size<1 || size>max)
   return NextResponse.json({error:"Unsupported file type or size"},{status:413})
  const name=typeof body.fileName==="string"?body.fileName.slice(0,180).trim():""
  if (!name) return NextResponse.json({error:"Filename required"},{status:400})
  const access=await canPrepareMedia(purpose,body.partnerToken)
  if(!access.approved)return NextResponse.json({error:"Not permitted to upload this media"},{status:403})
  if (!storageConfigured("r2")&&!storageConfigured("b2"))
    return NextResponse.json({error:"Storage is being configured. Try again after setup."},{status:503})
  if(!process.env.MEDIA_TOKEN_SECRET || process.env.MEDIA_TOKEN_SECRET.length<32)
    return NextResponse.json({error:"Media storage is not fully configured yet"},{status:503})
  const db=createServiceClient()
  const ip=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown"
  const ipHash=mediaIpHash(ip)
  const since=new Date(Date.now()-3600000).toISOString()
  const {count,error:countError}=await db.from("media_assets").select("id",{head:true,count:"exact"})
   .eq("ip_hash",ipHash).gte("created_at",since)
  if(countError)return NextResponse.json({error:"Unable to verify upload allowance"},{status:503})
  if((count??0)>=(access.uploaderId?60:MAX_PENDING_HOUR))
    return NextResponse.json({error:"Hourly upload limit reached"},{status:429})
  const id=crypto.randomUUID()
  const fileName=purpose==="study"?studyFilename(name,mime):name
  const key=purpose==="study"?`study/${id}/${fileName}`:`${purpose}/${id}.${MIME[mime].ext}`
  const token=secureAccessToken()
  const candidates:{provider:"r2"|"b2";url:string|null}[]=[
   {provider:"r2",url:signedObjectUrl("r2","PUT",key,300)},
   {provider:"b2",url:signedObjectUrl("b2","PUT",key,300)}
  ]
  const signed=candidates.filter((item):item is {provider:"r2"|"b2";url:string}=>item.url!==null)
  if(!signed.length)return NextResponse.json({error:"Storage temporarily unavailable"},{status:503})
  const {error}=await db.from("media_assets").insert({
   id,object_key:key,file_name:fileName,mime_type:mime,bytes:size,purpose,visibility:"public",
   status:"pending",access_secret_hash:hashAccessToken(token),ip_hash:ipHash,uploader_id:access.uploaderId
  })
  if(error){console.error("[media/prepare] inventory error",error.code);return NextResponse.json({error:"Could not prepare upload"},{status:503})}
  return NextResponse.json({
   id,uploadToken:token,uploads:signed.map(({provider,url})=>({provider,url})),
   expiresIn:300,maxBytes:max
  },{headers:{"Cache-Control":"no-store"}})
 }catch{return NextResponse.json({error:"Could not prepare upload"},{status:400})}
}
