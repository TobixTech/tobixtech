import {publicData} from "./cbt/public-cache"
import { cache } from "react"
import { createServiceClient } from "@/lib/supabase/service"

export type PracticeExam = {
  id: string
  title: string
  description: string | null
  school: string
  department: string
  level: string
  subject: string
  course_code?: string | null
  duration_minutes: number
  total_questions: number
  semester: "first" | "second"
  is_frozen: boolean
  shared_for_department?: string
}

const SCHOOLS = ["Federal University Oye-Ekiti (FUOYE)", "Federal University Oye-Ekiti"]
const FIELDS = "id, title, description, school, department, level, subject, course_code, duration_minutes, semester, is_frozen, catalog_question_count"
const code = (value:string) => value.toUpperCase().replace(/[^A-Z0-9]/g,"")
const year = (value:string|number) => /^(100|200|300|400|500|600)(?:\s+level)?$/i.exec(String(value).trim())?.[1]
type Course = { department:string; level:number; semester:string; course_code:string }
type Bank = Omit<PracticeExam,"total_questions"> & { catalog_question_count:number }

type Filters={ school?: string; department?: string; level?: string }
export const listPublishedExams = cache(async function listPublishedExams(filters?: Filters) {
  if(!filters?.school&&!filters?.department&&!filters?.level)return publicData("exams",()=>loadCatalog())
  return loadCatalog(filters)
})
async function loadCatalog(filters?: Filters) {
  const db = createServiceClient()
  const school = filters?.school?.trim(), department = filters?.department?.trim(), level = filters?.level?.trim()
  const catalogLevel=level?year(level):undefined
  if ([school,department,level].some(value=>value && value.length>160)) return []
  let query = db
    .from("practice_exams")
    .select(FIELDS)
    .eq("published", true)
    .order("created_at", { ascending: false })

  if (school) query = SCHOOLS.includes(school) ? query.in("school",SCHOOLS) : query.eq("school",school)
  if (department) query = /[%_*\\]/.test(department) ? query.eq("department",department) : query.ilike("department",department)
  if (level) query = catalogLevel ? query.in("level",[catalogLevel,`${catalogLevel} Level`]) : query.eq("level",level)

  const { data, error } = await query
  if (error) throw new Error(error.message)

  // Trigger-maintained counts exclude empty banks without reading the questions.
  const rows = (data ?? []) as Bank[]
  if (department && (!school || SCHOOLS.includes(school)) && (!level || catalogLevel)) {
    let mapping = db.from("academic_practice_links")
      .select("exam_id,academic_course_catalog!inner(department,level,semester,course_code)")
      .eq("match_method","admin_reviewed")
      .eq("academic_course_catalog.verification_status","verified")
      .in("academic_course_catalog.school",SCHOOLS)
      .eq("academic_course_catalog.department",department)
    if(catalogLevel) mapping=mapping.eq("academic_course_catalog.level",Number(catalogLevel))
    const links=await mapping
    if(links.error)throw new Error(links.error.message)
    const seen=new Set(rows.map(bank=>bank.id))
    const courses=new Map<string,Course[]>()
    for(const link of (links.data??[]) as {exam_id:string;academic_course_catalog:Course|Course[]|null}[]){
      const linked=link.academic_course_catalog
      if(seen.has(link.exam_id)||!linked)continue
      courses.set(link.exam_id,[...(courses.get(link.exam_id)??[]),...(Array.isArray(linked)?linked:[linked])])
    }
    const ids=[...courses.keys()]
    for(let offset=0;offset<ids.length;offset+=100){
      const batch=await db.from("practice_exams").select(FIELDS)
        .eq("published",true).in("school",[...SCHOOLS,"All schools"]).in("id",ids.slice(offset,offset+100))
      if(batch.error)throw new Error(batch.error.message)
      for(const bank of (batch.data??[]) as Bank[]){
        const bankCode=code(bank.course_code||bank.subject||""), bankYear=year(bank.level)
        const matched=courses.get(bank.id)?.find(c=>bankCode&&bankYear&&code(c.course_code)===bankCode&&c.semester===bank.semester&&year(c.level)===bankYear)
        if(matched&&!seen.has(bank.id)){
          seen.add(bank.id)
          rows.push({...bank,shared_for_department:matched.department})
        }
      }
    }
  }
  return rows.flatMap(({ catalog_question_count, ...exam }) => {
    const count = catalog_question_count
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) {
      throw new Error("Unable to verify question count for exam catalog")
    }
    return count > 0 ? [{ ...exam, total_questions: count }] : []
  })
}
