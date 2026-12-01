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
}

export const listPublishedExams = cache(async function listPublishedExams(filters?: { school?: string; department?: string; level?: string }) {
  const db = createServiceClient()
  let query = db
    .from("practice_exams")
    .select("id, title, description, school, department, level, subject, course_code, duration_minutes, total_questions, semester, is_frozen")
    .eq("published", true)
    .order("created_at", { ascending: false })

  if (filters?.school) query = query.eq("school", filters.school)
  if (filters?.department) query = query.eq("department", filters.department)
  if (filters?.level) query = query.eq("level", filters.level)

  const { data, error } = await query
  if (error) throw new Error(error.message)

  // The metadata total_questions can become stale after question edits.
  // Only display exams with real question rows, and use the verified count
  // instead of linking students to published-but-empty exam cards.
  const exams=(data??[]) as PracticeExam[]
  const checked=await Promise.all(exams.map(async exam=>{
    const {count,error:countError}=await db.from("practice_questions")
      .select("id",{count:"exact",head:true}).eq("exam_id",exam.id)
    if(countError)throw new Error("Unable to verify question count for "+exam.id)
    return {...exam,total_questions:count??0}
  }))
  return checked.filter(exam=>exam.total_questions>0)
})
