import type {Metadata} from "next"
import {createServiceClient} from "@/lib/supabase/service"
import {CurriculumDirectory} from "@/components/curriculum-directory"
export const revalidate=900
export const metadata:Metadata={
 title:"FUOYE Department Courses by Level and Semester | TobixFuoye",
 description:"Browse FUOYE departments and verified courses by 100, 200, 300, 400 level and semester. Open exam-practice questions from each course.",
 alternates:{canonical:"https://tobixfuoye.com.ng/curriculum"}
}
function slug(v:string){return v.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/-+$/,"")}
export default async function CurriculumPage(){
 const db=createServiceClient()
 const [d,f,c]=await Promise.all([
  db.from("departments").select("id,name,faculty_id").order("name").limit(150),
  db.from("faculties").select("id,name").limit(35),
  db.from("academic_course_catalog").select("department").eq("verification_status","verified").limit(1000),
 ])
 if(d.error||f.error||c.error)console.error("[curriculum] partial directory read failed",d.error?.code,f.error?.code,c.error?.code)
 const fm=new Map((f.data||[]).map(x=>[x.id,x.name]))
 const counts=new Map<string,number>()
 for(const row of c.data||[])counts.set(row.department,(counts.get(row.department)||0)+1)
 const departments=(d.data||[]).map(x=>({
  name:x.name,faculty:fm.get(x.faculty_id)||"Federal University Oye-Ekiti",
  slug:slug(x.name),verifiedCourses:counts.get(x.name)||0
 }))
 return <main className="min-h-screen bg-[#081420]"><CurriculumDirectory departments={departments}/></main>
}
