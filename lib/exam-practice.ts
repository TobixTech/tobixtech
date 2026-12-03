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
    .select("id, title, description, school, department, level, subject, course_code, duration_minutes, semester, is_frozen, practice_questions!practice_questions_exam_id_fkey(count)")
    .eq("published", true)
    .order("created_at", { ascending: false })

  if (filters?.school) query = query.eq("school", filters.school)
  if (filters?.department) query = query.eq("department", filters.department)
  if (filters?.level) query = query.eq("level", filters.level)

  const { data, error } = await query
  if (error) throw new Error(error.message)

  // Count related rows in the same database request. Do not trust the stored
  // metadata total or include question bodies or answer keys in catalog results.
  const rows = (data ?? []) as Array<
    Omit<PracticeExam, "total_questions"> & { practice_questions: { count: number }[] }
  >
  return rows.flatMap(({ practice_questions, ...exam }) => {
    const count = practice_questions?.[0]?.count
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) {
      throw new Error("Unable to verify question count for exam catalog")
    }
    return count > 0 ? [{ ...exam, total_questions: count }] : []
  })
})
