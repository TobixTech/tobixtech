import type { Metadata } from "next"
import { listPublishedExams } from "@/lib/exam-practice"
import { listDepartmentNames } from "@/lib/student-resources"
import ExamPracticeClient from "./exam-practice-client"

export const metadata: Metadata = {
  title: "FUOYE CBT Exam Practice and Revision",
  description: "Prepare with timed CBT-style practice, instant scoring and review as question banks are published. Browse by FUOYE department and level.",
  alternates: { canonical: "https://tobixfuoye.com.ng/exam-practice" },
}

export const dynamic = "force-dynamic"

export default async function Page() {
  const [exams, departmentOptions] = await Promise.all([listPublishedExams(), listDepartmentNames()])
  return <ExamPracticeClient initialExams={exams} departmentOptions={departmentOptions} />
}
