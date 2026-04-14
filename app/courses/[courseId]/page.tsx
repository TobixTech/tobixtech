import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import CourseDetailClient from "./client"

interface Props {
  params: Promise<{ courseId: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { courseId } = await params
  const supabase = await createClient()
  const { data: course } = await supabase
    .from("courses")
    .select("title, description")
    .eq("slug", courseId)
    .single()

  if (!course) return { title: "Course Not Found" }
  return {
    title: `${course.title} — Tobix Tech`,
    description: course.description,
  }
}

export default async function CoursePage({ params }: Props) {
  const { courseId } = await params
  const supabase = await createClient()

  const { data: course } = await supabase
    .from("courses")
    .select("*")
    .eq("slug", courseId)
    .single()

  if (!course) notFound()

  const { data: modules } = await supabase
    .from("course_modules")
    .select("id, title, description, duration_minutes, order_index, is_free_preview")
    .eq("course_id", course.id)
    .order("order_index")

  return <CourseDetailClient course={course} modules={modules || []} />
}
