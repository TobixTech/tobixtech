import { createServiceClient } from "@/lib/supabase/service"

export type PracticeExam = {
  id: string
  title: string
  description: string | null
  department: string
  level: string
  subject: string
  duration_minutes: number
  total_questions: number
}

export async function listPublishedExams(filters?: { department?: string; level?: string }) {
  const db = createServiceClient()
  let query = db
    .from("practice_exams")
    .select("id, title, description, department, level, subject, duration_minutes, total_questions")
    .eq("published", true)
    .order("created_at", { ascending: false })

  if (filters?.department) query = query.eq("department", filters.department)
  if (filters?.level) query = query.eq("level", filters.level)

  const { data, error } = await query
  if (error) throw new Error(error.message)
  return (data ?? []) as PracticeExam[]
}
