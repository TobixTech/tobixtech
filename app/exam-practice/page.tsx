import type { Metadata } from "next"
import { listPublishedExams } from "@/lib/exam-practice"
import { listDepartmentNames } from "@/lib/student-resources"
import ExamPracticeClient from "./exam-practice-client"
import { loadCourseDirectory } from "@/lib/cbt/course-directory"

export const metadata: Metadata = {
  title: "CBT Practice Tests & Exam Revision | TobixFuoye",
  description: "Prepare for school exams with CBT-style practice, timed tests, instant scoring and answer review. Explore practice by subject, course, department and institution.",
  keywords: [
    "CBT practice questions",
    "online CBT exams",
    "exam practice Nigeria",
    "university exam revision",
    "polytechnic exam practice",
    "college exam practice",
    "timed practice tests",
    "computer based test preparation",
    "student practice questions",
    "TobixFuoye exam practice",
  ],
  alternates: { canonical: "https://tobixfuoye.com.ng/exam-practice" },
  openGraph: {
    type: "website",
    url: "https://tobixfuoye.com.ng/exam-practice",
    title: "CBT Practice Tests & Exam Revision | TobixFuoye",
    description: "Prepare for exams with CBT-style practice, timed tests, scoring and answer review across subjects and institutions.",
    siteName: "TobixFuoye",
  },
  twitter: {
    card: "summary",
    title: "CBT Practice Tests & Exam Revision | TobixFuoye",
    description: "Practice for school exams with timed CBT-style tests, scoring and answer review.",
  },
}

export const dynamic = "force-dynamic"

export default async function Page() {
  const [exams, departmentOptions, catalog] = await Promise.all([listPublishedExams(), listDepartmentNames(), loadCourseDirectory()])
  const courses = [...catalog.fuoyeCourses, ...(catalog.mode === "cbt" ? catalog.otherCourses : [])]
  return <ExamPracticeClient initialExams={exams} departmentOptions={departmentOptions} courses={courses} />
}
