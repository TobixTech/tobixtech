import {NextRequest,NextResponse} from "next/server"
import {createServiceClient} from "@/lib/supabase/service"

export const dynamic="force-dynamic"
type Semester="first"|"second"
function slug(s:string){return s.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/-+$/,"")}
function codeKey(s:string|null|undefined){return (s||"").toUpperCase().replace(/[^A-Z0-9]/g,"")}
function validLevel(v:string|null){return v && /^[1-6]00$/.test(v)?Number(v):null}
const cache={"Cache-Control":"public, max-age=60, stale-while-revalidate=300"}

export async function GET(request:NextRequest){
 const query=request.nextUrl.searchParams
 const requested=(query.get("department")||"").trim().slice(0,120)
 const level=validLevel(query.get("level"))
 const semester=query.get("semester")==="first"||query.get("semester")==="second"
  ?query.get("semester") as Semester:null
 const term=(query.get("q")||"").trim().toLowerCase().slice(0,100)
 const db=createServiceClient()
 const [departmentResult,facultyResult]=await Promise.all([
  db.from("departments").select("id,name,faculty_id").order("name",{ascending:true}).limit(150),
  db.from("faculties").select("id,name").limit(30)
 ])
 if(departmentResult.error||facultyResult.error)
  return NextResponse.json({error:"Department directory temporarily unavailable"},{status:503})
 const departments=departmentResult.data||[]
 const facultyMap=new Map((facultyResult.data||[]).map(f=>[f.id,f.name]))
 const directory=departments.map(d=>({name:d.name,slug:slug(d.name),faculty:facultyMap.get(d.faculty_id)||"FUOYE"}))
 if(!requested){
  // Fast directory endpoint. Do not claim that a department has a verified curriculum until it is imported.
  const {data:existing,error}=await db.from("academic_course_catalog")
   .select("department").eq("verification_status","verified").limit(1000)
  if(error)return NextResponse.json({error:"Curriculum directory temporarily unavailable"},{status:503})
  const covered=new Set((existing||[]).map(row=>row.department))
  return NextResponse.json({departments:directory.map(d=>({...d,hasVerifiedCurriculum:covered.has(d.name)}))},{headers:cache})
 }
 const resolved=directory.find(d=>d.name.toLowerCase()===requested.toLowerCase()||d.slug===slug(requested))
 if(!resolved)return NextResponse.json({error:"Department not found"},{status:404})
 let fetchCourses=db.from("academic_course_catalog")
  .select("id,department,course_code,course_title,level,semester,credit_units,requirement_status,source_url,last_source_checked_at,verification_status")
  .eq("department",resolved.name).eq("verification_status","verified")
  .order("level",{ascending:true}).order("semester",{ascending:true}).order("course_code",{ascending:true})
  .limit(400)
 if(level)fetchCourses=fetchCourses.eq("level",level)
 if(semester)fetchCourses=fetchCourses.eq("semester",semester)
 const [{data,error},exams]=await Promise.all([
  fetchCourses,
  db.from("practice_exams").select("id,title,department,course_code,semester,total_questions,is_frozen")
   .eq("published",true).gt("total_questions",0).limit(350)
 ])
 if(error||exams.error)return NextResponse.json({error:"Curriculum temporarily unavailable"},{status:503})
 const courses=(data||[]).filter(c=>!term||`${c.course_code} ${c.course_title}`.toLowerCase().includes(term))
 const enriched=courses.map(c=>{
  const options=(exams.data||[]).filter(e=>
    codeKey(e.course_code)===codeKey(c.course_code) && e.semester===c.semester &&
    (e.department===resolved.name||/general studies|offered course|all departments|general/i.test(e.department||""))
  )
  return {...c,examSets:options.map(e=>({id:e.id,title:e.title,questionCount:e.total_questions,available:!e.is_frozen}))}
 })
 return NextResponse.json({department:resolved,courses:enriched,availableCount:enriched.filter(c=>c.examSets.some(e=>e.available)).length},{headers:cache})
}
