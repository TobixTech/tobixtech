import { NextResponse } from "next/server"
import { requireCbtAdmin } from "@/lib/cbt/admin"
import { createServiceClient } from "@/lib/supabase/service"

export const runtime = "nodejs"
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const BUCKET="practice-math-figures"
const MAX_BYTES=2*1024*1024

export async function POST(request:Request) {
  if (!(await requireCbtAdmin())) return NextResponse.json({error:"Forbidden"},{status:403})
  if (Number(request.headers.get("content-length")??0)>MAX_BYTES*1.5+5000)
    return NextResponse.json({error:"Image too large"},{status:413})
  const data=await request.formData().catch(()=>null)
  if(!data) return NextResponse.json({error:"Expected multipart form"},{status:400})
  const questionId=String(data.get("question_id")??"")
  const page=Number(data.get("source_page"))
  const source=String(data.get("source_document")??"").trim()
  const alt=String(data.get("alt_text")??"").trim()
  const image=data.get("image")
  if(!UUID.test(questionId)||!Number.isInteger(page)||page<1||page>10000||source.length<3||source.length>200||alt.length>500)
    return NextResponse.json({error:"Invalid question or source metadata"},{status:400})
  if(!(image instanceof File)||image.size<100||image.size>MAX_BYTES||!["image/png","image/jpeg","image/webp"].includes(image.type))
    return NextResponse.json({error:"Upload PNG, JPEG or WebP under 2 MB"},{status:400})
  const bytes=new Uint8Array(await image.arrayBuffer())
  const png=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71
  const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255
  const webp=String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP"
  if(!((image.type==="image/png"&&png)||(image.type==="image/jpeg"&&jpeg)||(image.type==="image/webp"&&webp)))
    return NextResponse.json({error:"Image bytes do not match file type"},{status:400})
  const db=createServiceClient()
  const {data:question,error:qError}=await db.from("practice_questions")
    .select("id,exam_id").eq("id",questionId).maybeSingle()
  if(qError||!question) return NextResponse.json({error:"Question not found"},{status:404})
  const {data:exam,error:eError}=await db.from("practice_exams")
    .select("id,published").eq("id",question.exam_id).maybeSingle()
  if(eError||!exam||exam.published) return NextResponse.json({error:"Visual edits require an unpublished exam"},{status:409})
  const extension=png?"png":jpeg?"jpg":"webp"
  const path=`${questionId}/${crypto.randomUUID()}.${extension}`
  const {error:uploadError}=await db.storage.from(BUCKET).upload(path,bytes,{contentType:image.type,upsert:false})
  if(uploadError) return NextResponse.json({error:"Private image upload failed"},{status:500})
  const {data:row,error:insertError}=await db.from("practice_question_visuals").insert({
    question_id:questionId,source_page:page,source_document:source,
    storage_path:path,alt_text:alt,image_kind:"source_crop",transcription_status:"pending_review",
  }).select("id").single()
  if(insertError){
    await db.storage.from(BUCKET).remove([path])
    return NextResponse.json({error:"Unable to save figure metadata"},{status:500})
  }
  return NextResponse.json({id:row.id,status:"pending_review"},{status:201})
}
