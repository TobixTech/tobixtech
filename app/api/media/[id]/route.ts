import {NextRequest,NextResponse} from "next/server"
import {createServiceClient} from "@/lib/supabase/service"
import {createClient} from "@/lib/supabase/server"
import {isBookingPhotoKey,readPrivateBookingPhoto} from "@/lib/media/private-booking-photos"
import {matchesAccessToken,objectMetadata,signedObjectUrl,type StorageProvider} from "@/lib/media/s3"

export const dynamic="force-dynamic"
export const runtime="nodejs"

export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {id}=await params
 if(!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id))
  return NextResponse.json({error:"Not found"},{status:404})
 const db=createServiceClient()
 const {data,error}=await db.from("media_assets")
  .select("object_key,visibility,status,r2_ready,b2_ready,access_secret_hash,mime_type,bytes,purpose,uploader_id")
  .eq("id",id).maybeSingle()
 if(error||!data||data.status!=="ready")return NextResponse.json({error:"Media unavailable"},{status:404})
 if(isBookingPhotoKey(data.object_key)){
  const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}
  const auth=await createClient()
  const {data:{user},error:authError}=await auth.auth.getUser()
  if(authError||!user?.email_confirmed_at||data.purpose!=="verification"||
     data.visibility!=="private"||data.uploader_id!==user.id)
   return NextResponse.json({error:"Media unavailable"},{status:404,headers})
  try{
   const body=await readPrivateBookingPhoto(id,data.object_key,data.mime_type,data.bytes)
   if(!body)return NextResponse.json({error:"Temporarily unavailable"},{status:503,headers})
   return new NextResponse(body,{headers:{...headers,"Content-Type":data.mime_type,"Content-Security-Policy":"default-src 'none'","Cross-Origin-Resource-Policy":"same-origin"}})
  }catch{
   return NextResponse.json({error:"Temporarily unavailable"},{status:503,headers})
  }
 }
 if(data.visibility==="private"){
  const token=request.nextUrl.searchParams.get("access")||""
  if(!matchesAccessToken(token,data.access_secret_hash))
   return NextResponse.json({error:"Forbidden"},{status:403})
 }
 // Check the first origin before redirect, so transient provider failures use
 // an already existing backup copy rather than leading to a broken media URL.
 const choices:StorageProvider[]=data.r2_ready?["r2","b2"]:["b2","r2"]
 for(const provider of choices){
  if(provider==="r2"&&!data.r2_ready || provider==="b2"&&!data.b2_ready)continue
  const head=await objectMetadata(provider,data.object_key)
  if(!head||head.size!==data.bytes)continue
  const location=signedObjectUrl(provider,"GET",data.object_key,180)
  if(!location)continue
  return NextResponse.redirect(location,{
   status:307,headers:{
    "Cache-Control":"private, no-store",
    "Referrer-Policy":"no-referrer",
    "X-Content-Type-Options":"nosniff",
   }
  })
 }
 return NextResponse.json({error:"Temporarily unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})
}
