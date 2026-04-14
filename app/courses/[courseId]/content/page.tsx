import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import CourseContentClient from "./client"

interface Props {
  params: Promise<{ courseId: string }>
}

export default async function CourseContentPage({ params }: Props) {
  const { courseId } = await params
  const supabase = await createClient()

  const { data: course } = await supabase
    .from("courses")
    .select("id, title, slug, description")
    .eq("slug", courseId)
    .single()

  if (!course) notFound()

  const { data: modules } = await supabase
    .from("course_modules")
    .select("*")
    .eq("course_id", course.id)
    .order("order_index")

  const { data: quizzes } = await supabase
    .from("quizzes")
    .select("*")
    .eq("course_id", course.id)
    .order("order_index")

  return (
    <CourseContentClient
      course={course}
      modules={modules || []}
      quizzes={quizzes || []}
    />
  )
}
