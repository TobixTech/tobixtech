import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { requireCbtAdmin } from "@/lib/cbt/admin"

export const dynamic = "force-dynamic"
type Kind = "classic" | "cbt"
type Semester = "first" | "second" | "both" | "unspecified"
const semesters:Semester[]=["first","second","both","unspecified"]
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function denied(){return NextResponse.json({error:"Admin privileges required (server-managed app role)"},{status:403})}
const noCache={headers:{"Cache-Control":"private, no-store"}}

export async function GET(){
  if(!(await requireCbtAdmin()))return denied()
  const db=createServiceClient()
  const [classic,cbt]=await Promise.all([
    db.from("practice_exams").select("id,title,subject,level,published,is_frozen,semester")
      .order("title",{ascending:true}),
    db.from("cbt_exam_sets").select("id,title,publish_status,is_frozen,semester")
      .order("title",{ascending:true}),
  ])
  if(classic.error||cbt.error){
    console.error("[admin/semester-freeze] list failed",classic.error||cbt.error)
    return NextResponse.json({error:"Exam freeze schema is not installed. Review and apply the migration first."},{status:503})
  }
  return NextResponse.json({classic:classic.data??[],cbt:cbt.data??[]},noCache)
}

export async function PATCH(request:Request){
  if(!(await requireCbtAdmin()))return denied()
  let body:Record<string,unknown>
  try{
    const raw=await request.text()
    if(Buffer.byteLength(raw,"utf8")>2048)return NextResponse.json({error:"Request too large"},{status:413})
    body=JSON.parse(raw) as Record<string,unknown>
    if(!body||typeof body!=="object"||Array.isArray(body))throw Error()
  }catch{return NextResponse.json({error:"Invalid JSON"},{status:400})}

  const kind=body.kind
  if(kind!=="classic"&&kind!=="cbt")return NextResponse.json({error:"Invalid exam engine"},{status:400})
  const table=kind==="classic"?"practice_exams":"cbt_exam_sets"
  const db=createServiceClient()

  if(body.action==="update"){
    if(typeof body.id!=="string"||!uuid.test(body.id))return NextResponse.json({error:"Invalid exam ID"},{status:400})
    const changes:Record<string,unknown>={}
    if(body.is_frozen!==undefined){
      if(typeof body.is_frozen!=="boolean")return NextResponse.json({error:"Freeze must be true or false"},{status:400})
      changes.is_frozen=body.is_frozen
    }
    if(body.semester!==undefined){
      if(typeof body.semester!=="string"||!semesters.includes(body.semester as Semester))return NextResponse.json({error:"Invalid semester"},{status:400})
      changes.semester=body.semester
    }
    if(!Object.keys(changes).length)return NextResponse.json({error:"No changes supplied"},{status:400})
    const {data,error}=await db.from(table).update(changes).eq("id",body.id)
      .select("id,title,is_frozen,semester").maybeSingle()
    if(error){
      console.error("[admin/semester-freeze] update failed",error)
      return NextResponse.json({error:"Unable to save exam status"},{status:500})
    }
    if(!data)return NextResponse.json({error:"Exam not found"},{status:404})
    return NextResponse.json({updated:1,exam:data},noCache)
  }

  if(body.action==="bulk"){
    if(typeof body.semester!=="string"||!["first","second"].includes(body.semester))
      return NextResponse.json({error:"Choose first or second semester"},{status:400})
    if(typeof body.is_frozen!=="boolean")
      return NextResponse.json({error:"Choose Freeze or Unfreeze"},{status:400})
    if(body.confirm!==true)return NextResponse.json({error:"Confirm the semester-wide change"},{status:409})
    // One UPDATE statement per selected engine. Draft items remain unchanged.
    const query=db.from(table).update({is_frozen:body.is_frozen})
      .eq("semester",body.semester)
    const {data,error}=kind==="classic"
      ?await query.eq("published",true).select("id")
      :await query.eq("publish_status","published").select("id")
    if(error){
      console.error("[admin/semester-freeze] bulk update failed",error)
      return NextResponse.json({error:"Unable to update semester"},{status:500})
    }
    return NextResponse.json({updated:data?.length??0,kind,semester:body.semester,is_frozen:body.is_frozen},noCache)
  }
  return NextResponse.json({error:"Unsupported action"},{status:400})
}
