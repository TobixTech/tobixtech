import {type NextRequest,NextResponse} from "next/server"
import {canPrepareMedia,fileLimit,uploadStoredFile,type MediaPurpose} from "@/lib/media/service"
export const runtime="nodejs"
export const maxDuration=60
/** Backward-compatible multipart endpoint for small files.
 * Large hostel videos and study PDFs use /api/media/prepare direct browser uploads.
 * Vercel Blob is intentionally no longer used.
 */
export async function POST(request:NextRequest){
 try{
  const length=Number(request.headers.get("content-length")||0)
  if(length>4*1024*1024)return NextResponse.json({error:"Use direct upload for files larger than 4 MB"},{status:413})
  const form=await request.formData()
  const purpose=(form.get("purpose")||"profile") as MediaPurpose
  if(!["profile","hostel","study","advert","general"].includes(purpose))
   return NextResponse.json({error:"Invalid media category"},{status:403})
  const partnerToken=typeof form.get("partnerToken")==="string"?String(form.get("partnerToken")):undefined
  const access=await canPrepareMedia(purpose,partnerToken)
  if(!access.approved)return NextResponse.json({error:"Forbidden"},{status:403})
  const files=form.getAll("files").filter((item):item is File=>item instanceof File&&item.size>0)
  if(!files.length||files.length>4)return NextResponse.json({error:"Upload between 1 and 4 files"},{status:400})
  if(files.some(file=>file.size>3*1024*1024||!fileLimit(purpose,file.type)||file.size>fileLimit(purpose,file.type)))
   return NextResponse.json({error:"Unsupported type or size. Use direct upload for larger files."},{status:413})
  const uploads=[]
  for(const file of files){
   const stored=await uploadStoredFile(file,purpose)
   if(!stored)return NextResponse.json({error:"Media storage is not configured or upload failed"},{status:503})
   uploads.push({url:stored.url,name:file.name,size:file.size,type:file.type})
  }
  return NextResponse.json({uploads},{headers:{"Cache-Control":"no-store"}})
 }catch(error){
  console.error("[media/upload] failed",error instanceof Error?error.name:"unknown")
  return NextResponse.json({error:"Media upload failed"},{status:503})
 }
}
