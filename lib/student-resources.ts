import { createServiceClient } from "@/lib/supabase/service"

export type StudentResource = {
  id: string
  title: string
  description: string | null
  school: string
  category: string
  department: string
  level: string
  course_code: string | null
  file_type: string
  resource_url: string
  created_at: string
}

export async function listPublishedStudentResources() {
  const db = createServiceClient()
  const { data, error } = await db
    .from("student_resources")
    .select("id, title, description, school, category, department, level, course_code, file_type, resource_url, created_at")
    .eq("is_published", true)
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return (data ?? []) as StudentResource[]
}

