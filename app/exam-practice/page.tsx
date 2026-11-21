import type { Metadata } from "next"
import Script from "next/script"
import { listPublishedExams } from "@/lib/exam-practice"
import { listDepartmentNames } from "@/lib/student-resources"
import ExamPracticeClient from "./exam-practice-client"
import { loadCbtCatalog } from "@/lib/cbt/catalog"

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
  const [exams, departmentOptions, catalog] = await Promise.all([listPublishedExams(), listDepartmentNames(), loadCbtCatalog()])
  return <>
    {/* Approved Monetag In-Page Push zone. Publisher requires a direct document
        script; never place the tag inside our restricted Adsterra srcDoc iframe.
        Only on the catalogue page, not on the timed CBT attempt routes. */}
    <Script id="monetag-in-page-12313470" src="https://nap5k.com/tag.min.js"
      data-zone="12313470" strategy="afterInteractive" />
    <ExamPracticeClient initialExams={exams} departmentOptions={departmentOptions} courses={catalog.mode === "cbt" ? catalog.courses : []} />
  </>
}
