import {NextResponse} from "next/server"
import {createServiceClient} from "@/lib/supabase/service"
import {CODE,UUID,examPublished} from "@/lib/exam-shares"

export const dynamic="force-dynamic"
const headers={"Cache-Control":"no-store","X-Robots-Tag":"noindex"}
const failure=(status:number)=>NextResponse.json({error:"Shared CBT unavailable"},{status,headers})
export async function GET(request:Request){
 const values=new URL(request.url).searchParams
 const code=values.get("code"), direct=values.get("id")
 if((code===null)===(direct===null)||values.getAll("code").length>1||values.getAll("id").length>1||code!==null&&!CODE.test(code)||direct!==null&&!UUID.test(direct))return failure(400)
 try{
  const db=createServiceClient()
  let id=direct
  if(code!==null){
   const {data,error}=await db.from("exam_share_links").select("exam_id").eq("code",code).maybeSingle()
   if(error)return failure(503)
   id=data?.exam_id??null
  }
  if(!id||!UUID.test(id))return failure(404)
  const {data,error}=await db.from("practice_exams").select("id,title,course_code,school").eq("id",id).eq("published",true).maybeSingle()
  if(error)return failure(503)
  if(data)return NextResponse.json({id:data.id,title:data.title,code:data.course_code,native:data.school==="Federal University Oye-Ekiti (FUOYE)"},{headers})
  if(await examPublished(id)==="cbt")return NextResponse.json({id,title:"Shared CBT",native:false},{headers})
  return failure(404)
 }catch{return failure(503)}
}
