import "server-only"
import { createServiceClient } from "@/lib/supabase/service"
import { listPublishedExams, type ExamSemester } from "@/lib/exam-practice"

export type CatalogSet = {
  id: string
  course_id: string
  title: string
  description: string | null
  duration_minutes: number
  exam_type: "practice" | "timed" | "past_question"
  question_count: number
  legacy: boolean
  is_frozen: boolean
  semester: ExamSemester
}
export type CatalogCourse = {
  id: string
  school: string
  department: string
  level: string
  code: string
  title: string
  sets: CatalogSet[]
}
export type Catalog = {
  courses: CatalogCourse[]
  mode: "cbt" | "legacy"
}

/** Safe server-side catalog: no questions, answer keys or draft sets leave the server. */
export async function loadCbtCatalog(): Promise<Catalog> {
  const db = createServiceClient()
  const [schools, departments, courses, initialSets] = await Promise.all([
    db.from("cbt_schools").select("id,name"),
    db.from("cbt_departments").select("id,school_id,name"),
    db.from("cbt_courses").select("id,department_id,level,code,title"),
    db.from("cbt_exam_sets").select("id,course_id,title,description,duration_minutes,exam_type,legacy_exam_id,is_frozen,semester")
      .eq("publish_status","published").order("created_at",{ascending:false}),
  ])
  let sets=initialSets
  if(initialSets.error && (initialSets.error.code==="42703" || initialSets.error.message.includes("is_frozen") || initialSets.error.message.includes("semester"))) {
    // Compatible with existing deployments until the reviewed schema is installed.
    sets=await db.from("cbt_exam_sets")
      .select("id,course_id,title,description,duration_minutes,exam_type,legacy_exam_id")
      .eq("publish_status","published").order("created_at",{ascending:false}) as typeof initialSets
  }
  if (schools.error || departments.error || courses.error || sets.error) {
    // Existing content must remain discoverable until the approved migration is applied.
    const exams = await listPublishedExams()
    return {
      mode:"legacy",
      courses:exams.reduce<CatalogCourse[]>((items,exam)=>{
        const existing=items.find(item=>item.school===exam.school && item.department===exam.department &&
          item.level===exam.level && item.code===exam.subject)
        const entry: CatalogSet={id:exam.id,course_id:exam.id,title:exam.title,description:exam.description,
          duration_minutes:exam.duration_minutes,exam_type:"timed",question_count:exam.total_questions,legacy:true,
          is_frozen:exam.is_frozen,semester:exam.semester}
        if(existing) existing.sets.push(entry)
        else items.push({id:exam.id,school:exam.school,department:exam.department,level:exam.level,
          code:exam.subject,title:exam.subject,sets:[entry]})
        return items
      },[]),
    }
  }

  const schoolMap = new Map((schools.data??[]).map(s=>[s.id,s.name]))
  const deptMap = new Map((departments.data??[]).map(d=>[d.id,d]))
  const published = sets.data??[]
  const ids = published.map(s=>s.id)
  const counts = new Map<string,number>()
  if(ids.length) {
    // COUNT rather than fetching question rows; avoids PostgREST's default
    // row limit silently hiding some published sets from the catalog/sitemap.
    const results=await Promise.all(ids.map(async id=>{
      const {count,error}=await db.from("cbt_questions").select("id",{count:"exact",head:true})
        .eq("exam_set_id",id)
      if(error)throw error
      return {id,count:count??0}
    }))
    for(const {id,count} of results)counts.set(id,count)
  }
  const byCourse=new Map<string,CatalogSet[]>()
  for(const set of published) {
    if((counts.get(set.id)??0)===0)continue // Never offer an empty set as a live exam.
    const existing=byCourse.get(set.course_id)??[]
    existing.push({id:set.id,course_id:set.course_id,title:set.title,description:set.description,
      duration_minutes:set.duration_minutes,exam_type:set.exam_type as CatalogSet["exam_type"],
      question_count:counts.get(set.id)??0,legacy:false,
      is_frozen:typeof set.is_frozen==="boolean"?set.is_frozen:false,
      semester:(set.semester||"unspecified") as ExamSemester})
    byCourse.set(set.course_id,existing)
  }
  const entries:CatalogCourse[]=[]
  for(const course of courses.data??[]) {
    const examSets=byCourse.get(course.id)
    if(!examSets?.length) continue
    const department=deptMap.get(course.department_id)
    if(!department)continue
    entries.push({id:course.id,school:schoolMap.get(department.school_id)??"School",
      department:department.name,level:course.level,code:course.code,title:course.title,sets:examSets})
  }
  entries.sort((a,b)=>[a.school,a.department,a.level,a.code].join("|").localeCompare([b.school,b.department,b.level,b.code].join("|")))
  return {mode:"cbt",courses:entries}
}
