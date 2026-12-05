import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

export const runtime = "nodejs"
const max = 4_000_000
const bucket = "learning-contributions"
const types = new Set(["past_questions", "study_guide", "both", "request_pdf", "pdf", "question_text"])
const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })

export async function POST(req: Request) {
  if (process.env.LEARNING_CONTRIBUTIONS_ENABLED!=="true") return json({error:"Contributions are not available yet."},404)
  if (req.headers.get("sec-fetch-site") === "cross-site") return json({error:"Invalid submission."},403)
  const auth = await createClient()
  const {data:{user},error:authError} = await auth.auth.getUser()
  if (authError || !user) return json({error:"Sign in to send a request or contribution."},401)
  if (Number(req.headers.get("content-length")) > max + 15000) return json({error:"Use a PDF under 4 MB."},413)
  let form: FormData
  try { form = await req.formData() } catch { return json({error:"Invalid submission."},400) }
  const read = (name:string) => { const v=form.get(name); return typeof v==="string"?v.trim():"" }
  const code=read("course_code").toUpperCase(), department=read("department"), kind=read("kind"), notes=read("notes")
  const pasted=read("question_text")
  const sharing=kind==="pdf"||kind==="question_text"
  if (!types.has(kind) || department.length<2 || department.length>100 || notes.length>500 ||
      (code ? !/^[A-Z0-9][A-Z0-9 -]{1,31}$/.test(code) : sharing))
    return json({error:"Enter a department and a valid course code if known. Contributions need a course code."},400)
  if (sharing && read("rights")!=="yes") return json({error:"Confirm you have permission to share these past questions."},400)
  if (kind==="question_text" ? pasted.length<20 || pasted.length>12000 : pasted.length>0)
    return json({error:"Paste between 20 and 12,000 characters under Share past questions as text."},400)

  const file=form.get("file")
  let bytes: Buffer | undefined
  let fileName: string | null = null
  if (kind==="pdf") {
    if (!file || typeof file==="string" || !file.name.toLowerCase().endsWith(".pdf") || file.size<12 || file.size>max || (file.type && file.type!=="application/pdf"))
      return json({error:"Choose one PDF under 4 MB."},400)
    bytes=Buffer.from(await file.arrayBuffer())
    if (bytes.subarray(0,5).toString()!=="%PDF-" || !/%%EOF\s*$/.test(bytes.subarray(-1024).toString("latin1")))
      return json({error:"This file does not appear to be a valid PDF."},400)
    fileName=(file.name.replace(/[^a-z0-9._ -]/gi,"_").slice(0,100).replace(/\.pdf$/i,"")||"past-paper")+".pdf"
  } else if (file && typeof file!=="string" && file.size>0) {
    return json({error:"Choose Share a PDF to attach a file."},400)
  }
  const db=createServiceClient()
  const id=randomUUID()
  const {error}=await db.from("learning_contributions").insert({id,student_id:user.id,course_code:code||null,department,kind,status:bytes?"uploading":"new",file_name:fileName,rights_confirmed:sharing,question_text:pasted||null,notes:notes||null})
  if (error) return error.message.includes("Daily contribution limit")
    ?json({error:"You’ve reached the daily limit. Try again tomorrow."},429)
    :json({error:"Could not submit right now."},503)
  if (bytes) {
    const key=id+".pdf"
    try {
      const {error:uploadError}=await db.storage.from(bucket).upload(key,bytes,{contentType:"application/pdf",upsert:false})
      if(uploadError) throw uploadError
      const {error:statusError}=await db.from("learning_contributions").update({status:"new"}).eq("id",id).eq("status","uploading")
      if(statusError) throw statusError
    } catch {
      const {error:removed}=await db.storage.from(bucket).remove([key])
      if(!removed) await db.from("learning_contributions").delete().eq("id",id).eq("status","uploading")
      return json({error:"Could not store the PDF. Please try again."},503)
    }
  }
  return json({message:bytes?"PDF received for private review.":sharing?"Questions received for private review.":"Request received."},201)
}
