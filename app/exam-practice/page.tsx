import type { Metadata } from "next"
import ExamPracticeClient from "./exam-practice-client"

export const metadata: Metadata = { title: "Exam Practice", description: "Practice FUOYE exams with timed CBT-style tests and instant review.", robots: { index: false, follow: true } }

export default function Page() {
  return <ExamPracticeClient />
}
