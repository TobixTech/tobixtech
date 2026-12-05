import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"

export const dynamic="force-dynamic"
const bucket="learning-contributions"
const uuid=/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i
const headers={"Cache-Control":"private, no-store"}
const json=(body:object,status=200)=>NextResponse.json(body,{status,headers})
async function canReview(){
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  return !error&&hasTrustedAdminRole(user)
}
export async function GET(req:Request){
  if(!await canReview())return json({error:"Forbidden"},403)
  if(process.env.LEARNING_CONTRIBUTIONS_ENABLED!=="true")return json({error:"Contributions are not available yet"},404)
  const id=new URL(req.url).searchParams.get("download")
  const db=createServiceClient()
  if(id!==null){
    if(!uuid.test(id))return json({error:"Invalid file ID"},400)
    const {data,error}=await db.from("learning_contributions").select("file_name,status").eq("id",id).eq("kind","pdf").maybeSingle()
    if(error)return json({error:"Could not load the contribution"},503)
    if(!data?.file_name||data.status==="uploading"||data.status==="rejected")return json({error:"File not found"},404)
    const {data:file,error:fileError}=await db.storage.from(bucket).download(id+".pdf")
    if(fileError||!file)return json({error:"File unavailable"},404)
    return new Response(file,{headers:{...headers,"Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="'+data.file_name.replace(/[^a-z0-9._ -]/gi,"_")+'"',"X-Content-Type-Options":"nosniff"}})
  }
  const status=new URL(req.url).searchParams.get("status")||"new"
  if(!["new","reviewed","rejected"].includes(status))return json({error:"Invalid status"},400)
  const {data,error}=await db.from("learning_contributions").select("id,course_code,department,kind,status,file_name,question_text,notes,created_at").eq("status",status).order("created_at",{ascending:false}).limit(200)
  return error?json({error:"Could not load contributions"},503):json({items:data??[]})
}
export async function PATCH(req:Request){
  if(req.headers.get("sec-fetch-site")==="cross-site"||!await canReview())return json({error:"Forbidden"},403)
  if(process.env.LEARNING_CONTRIBUTIONS_ENABLED!=="true")return json({error:"Contributions are not available yet"},404)
  let b:unknown
  try{b=await req.json()}catch{return json({error:"Invalid request"},400)}
  if(!b||typeof b!=="object"||!("id" in b)||!("status" in b)||typeof b.id!=="string"||!uuid.test(b.id)||!(b.status==="reviewed"||b.status==="rejected"))
    return json({error:"Invalid review update"},400)
  const {data,error}=await createServiceClient().from("learning_contributions").update({status:b.status}).eq("id",b.id).eq("status","new").select("id").maybeSingle()
  if(error)return json({error:"Could not save review"},503)
  return data?json({success:true}):json({error:"No pending contribution found"},404)
}
