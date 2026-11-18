import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { createServiceClient } from "@/lib/supabase/service"
import ExamAttemptClient from "./exam-attempt-client"
import { FrozenExamNotice } from "@/components/study/frozen-exam"
import "../study-motion.css"

type PageProps = { params: Promise<{ id: string }> }

export const metadata: Metadata = {
  title: "Take a Practice Exam",
  description: "Complete a timed university practice exam and review your results.",
  robots: { index: false, follow: false },
}

export default async function ExamAttemptPage({ params }: PageProps) {
  const { id } = await params
  // Named Study routes must never fall through to the legacy UUID exam loader.
  // Invalid slugs get a normal 404 instead of crashing on a Postgres uuid cast.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound()
  }
  const db = createServiceClient()
  const [firstExam, { data: questions, error: questionsError }] = await Promise.all([
    db.from("practice_exams")
      .select("id, title, description, school, department, level, subject, duration_minutes, total_questions, is_frozen, semester")
      .eq("id", id)
      .eq("published", true)
      .maybeSingle(),
    db.from("practice_questions")
      .select("id, question_text, option_a, option_b, option_c, option_d, topic")
      .eq("exam_id", id)
      .order("created_at", { ascending: true }),
  ])

  let {data:exam,error:examError}=firstExam
  if(examError && (examError.code==="42703" || examError.message.includes("is_frozen") || examError.message.includes("semester"))){
    const fallback=await db.from("practice_exams")
      .select("id, title, description, school, department, level, subject, duration_minutes, total_questions")
      .eq("id",id).eq("published",true).maybeSingle()
    exam=fallback.data as typeof exam
    examError=fallback.error
  }
  if (examError || questionsError) {
    console.error("[exam-practice] failed to load exam", examError ?? questionsError)
    throw new Error("Unable to load this practice exam")
  }
  if (!exam) notFound()

  if(exam.is_frozen){
    return <main className="min-h-screen bg-[#06101d] px-4 pb-28 pt-28 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <FrozenExamNotice semester={exam.semester||"unspecified"}
          detailsHref={`/exam-practice/exams/${exam.id}`}/>
      </div>
    </main>
  }

  // A record can still be published after all its questions were removed.
  // Preserve its URL and show a helpful explanation instead of a blank exam.
  if (!questions?.length) {
    return (
      <main className="min-h-screen bg-[#070f1c] px-4 pb-24 pt-24 text-slate-100 sm:px-6">
        <div className="mx-auto max-w-2xl rounded-3xl border border-slate-700 bg-[#102136] p-7 text-center sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">TobixFuoye Study</p>
          <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">This exam has no questions available</h1>
          <p className="mt-4 text-sm leading-7 text-slate-300">
            {exam.title} is listed in our records, but its question set is currently empty.
            We have kept previous attempt records. You can open another exam or return to your history.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a href="/exam-practice" className="inline-flex min-h-12 items-center rounded-xl bg-cyan-300 px-5 text-sm font-bold text-slate-950">
              Browse available exams
            </a>
            <a href="/exam-practice/attempts" className="inline-flex min-h-12 items-center rounded-xl border border-slate-600 px-5 text-sm font-semibold text-white">
              My CBT attempts
            </a>
          </div>
        </div>
      </main>
    )
  }

  return (
    <ExamAttemptClient
      exam={exam}
      questions={questions ?? []}
    />
  )
}
