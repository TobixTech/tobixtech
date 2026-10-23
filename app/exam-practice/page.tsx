import type { Metadata } from "next"
import { listPublishedExams } from "@/lib/exam-practice"
import ExamPracticeClient from "./exam-practice-client"

export const metadata: Metadata = {
  title: "Online Exam Practice for University Students",
  description: "Prepare with timed CBT-style practice exams, instant results, and focused review. Browse study papers by school, department, level, and subject.",
  alternates: { canonical: "https://tobixfuoye.com.ng/exam-practice" },
}

export const dynamic = "force-dynamic"

export default async function Page() {
  const exams = await listPublishedExams()
  return <ExamPracticeClient initialExams={exams} />
}
