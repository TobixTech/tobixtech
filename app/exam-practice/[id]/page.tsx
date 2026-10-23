import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { createServiceClient } from "@/lib/supabase/service"
import ExamAttemptClient from "./exam-attempt-client"

type PageProps = { params: Promise<{ id: string }> }

export const metadata: Metadata = {
  title: "Take a Practice Exam",
  description: "Complete a timed university practice exam and review your results.",
  robots: { index: false, follow: false },
}

export default async function ExamAttemptPage({ params }: PageProps) {
  const { id } = await params
  const db = createServiceClient()
  const [{ data: exam, error: examError }, { data: questions, error: questionsError }] = await Promise.all([
    db.from("practice_exams")
      .select("id, title, description, school, department, level, subject, duration_minutes, total_questions")
      .eq("id", id)
      .eq("published", true)
      .maybeSingle(),
    db.from("practice_questions")
      .select("id, question_text, option_a, option_b, option_c, option_d, topic")
      .eq("exam_id", id)
      .order("created_at", { ascending: true }),
  ])

  if (examError || questionsError) {
    console.error("[exam-practice] failed to load exam", examError ?? questionsError)
    throw new Error("Unable to load this practice exam")
  }
  if (!exam) notFound()

  return (
    <ExamAttemptClient
      exam={exam}
      questions={questions ?? []}
    />
  )
}
