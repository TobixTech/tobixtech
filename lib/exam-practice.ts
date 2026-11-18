import { createServiceClient } from "@/lib/supabase/service"

export type ExamSemester = "first" | "second" | "both" | "unspecified"
export type PracticeExam = {
  id: string
  title: string
  description: string | null
  school: string
  department: string
  level: string
  subject: string
  duration_minutes: number
  total_questions: number
  is_frozen: boolean
  semester: ExamSemester
}
const baseColumns = "id,title,description,school,department,level,subject,duration_minutes,total_questions"
const expandedColumns = baseColumns + ",is_frozen,semester"

export async function listPublishedExams(filters?: { school?: string; department?: string; level?: string }) {
  const db = createServiceClient()
  const makeQuery = (columns: string) => {
    let query = db.from("practice_exams").select(columns).eq("published",true)
      .order("created_at",{ascending:false})
    if(filters?.school)query=query.eq("school",filters.school)
    if(filters?.department)query=query.eq("department",filters.department)
    if(filters?.level)query=query.eq("level",filters.level)
    return query
  }
  let {data,error}=await makeQuery(expandedColumns)
  if(error && (error.code==="42703" || error.message.includes("is_frozen") || error.message.includes("semester"))) {
    // Preview deployments can target classic DBs that haven't run the
    // reviewed semester-freeze migration. Keep existing study content visible.
    const older=await makeQuery(baseColumns)
    data=older.data
    error=older.error
  }
  if(error)throw new Error("Unable to load published exam catalog: "+error.message)
  const exams=(data??[]).map(exam=>({
    ...exam,
    is_frozen:typeof exam.is_frozen==="boolean"?exam.is_frozen:false,
    semester:(exam.semester||"unspecified") as ExamSemester,
  })) as PracticeExam[]

  // Verify real question rows instead of stale counts. Never index or link
  // to a published exam containing zero questions.
  const verified=await Promise.all(exams.map(async exam=>{
    const {count,error:countError}=await db.from("practice_questions")
      .select("id",{count:"exact",head:true}).eq("exam_id",exam.id)
    if(countError)throw new Error("Unable to verify question count for "+exam.id)
    return {...exam,total_questions:count??0}
  }))
  return verified.filter(exam=>exam.total_questions>0)
}
