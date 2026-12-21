import "server-only"
import { createServiceClient } from "@/lib/supabase/service"
import { listPublishedExams } from "@/lib/exam-practice"

export type CatalogSet = {
  id: string
  course_id: string
  title: string
  description: string | null
  duration_minutes: number
  exam_type: "practice" | "timed" | "past_question"
  question_count: number
  legacy: boolean
  semester: "first" | "second"
  is_frozen: boolean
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

async function loadLegacyCatalog(): Promise<Catalog> {
  const exams = await listPublishedExams()
  const byCourse = new Map<string, CatalogCourse>()
  for (const exam of exams) {
    const code = exam.course_code?.trim() || exam.subject
    const key = JSON.stringify([exam.school, exam.department, exam.level, code, exam.subject])
    const set: CatalogSet = {
      id: exam.id, course_id: exam.id, title: exam.title, description: exam.description,
      duration_minutes: exam.duration_minutes, exam_type: "timed", question_count: exam.total_questions,
      legacy: true, semester: exam.semester, is_frozen: exam.is_frozen,
    }
    const existing = byCourse.get(key)
    if (existing) existing.sets.push(set)
    else byCourse.set(key, {
      id: exam.id, school: exam.school, department: exam.department, level: exam.level,
      code, title: exam.subject, sets: [set],
    })
  }
  return { mode: "legacy", courses: [...byCourse.values()] }
}

/** Safe server-side catalog: no questions, answer keys or draft sets leave the server. */
export async function loadCbtCatalog(): Promise<Catalog> {
  const db = createServiceClient()
  // Production still uses the legacy catalogue. Detect its missing normalized
  // schema with one request instead of four failed queries on every course load.
  const schools = await db.from("cbt_schools").select("id,name")
  if (schools.error) return loadLegacyCatalog()
  const [departments, courses, sets] = await Promise.all([
    db.from("cbt_departments").select("id,school_id,name"),
    db.from("cbt_courses").select("id,department_id,level,code,title"),
    db.from("cbt_exam_sets").select("id,course_id,title,description,duration_minutes,exam_type,legacy_exam_id,semester,is_frozen")
      .eq("publish_status","published").order("created_at",{ascending:false}),
  ])
  if (departments.error || courses.error || sets.error) return loadLegacyCatalog()

  const schoolMap = new Map((schools.data??[]).map(s=>[s.id,s.name]))
  const deptMap = new Map((departments.data??[]).map(d=>[d.id,d]))
  const published = sets.data??[]
  const ids = published.map(s=>s.id)
  const counts = new Map<string,number>()
  if(ids.length) {
    const {data:rows,error} = await db.from("cbt_questions").select("exam_set_id").in("exam_set_id",ids)
    if(!error) for(const row of rows??[]) counts.set(row.exam_set_id,(counts.get(row.exam_set_id)??0)+1)
  }
  const byCourse=new Map<string,CatalogSet[]>()
  for(const set of published) {
    const existing=byCourse.get(set.course_id)??[]
    existing.push({id:set.id,course_id:set.course_id,title:set.title,description:set.description,
      duration_minutes:set.duration_minutes,exam_type:set.exam_type as CatalogSet["exam_type"],
      question_count:counts.get(set.id)??0,legacy:false,semester:set.semester as "first" | "second",is_frozen:set.is_frozen})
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
