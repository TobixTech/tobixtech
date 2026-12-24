import Link from "next/link"
import { Trophy } from "lucide-react"
import { StudyPartnerEntry } from "@/components/study-partner-entry"
import { UniBixStudyRecommendation } from "@/components/unibix-study-recommendation"
import { launchEnabled } from "@/lib/unibix/launch-controls"
import type { Metadata } from "next"
import { listPublishedExams } from "@/lib/exam-practice"
import { listDepartmentNames } from "@/lib/student-resources"
import ExamPracticeClient from "./exam-practice-client"

const title = "FUOYE 100 Level CBT Past Questions & Practice | Tobix Technology"
const description = "Browse free FUOYE 100 level CBT past questions. Prepare for first- and second-semester exams with timed practice and review your answers after submission."

export const metadata: Metadata = {
  title: { absolute: title },
  description,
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
    title,
    description,
    siteName: "TobixFuoye",
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
}

export const dynamic = "force-dynamic"

export default async function Page() {
  const [exams, departmentOptions, weekly] = await Promise.all([listPublishedExams(), listDepartmentNames(), launchEnabled("weeklyCbt").catch(()=>false)])
  return <ExamPracticeClient
    initialExams={exams}
    departmentOptions={departmentOptions}
    contributionsEnabled={process.env.LEARNING_CONTRIBUTIONS_ENABLED === "true"}
    studyTools={<>
      <StudyPartnerEntry compact />
      {weekly && <Link href="/weekly-cbt" prefetch={false} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border border-cyan-600/25 bg-cyan-500/5 px-3 text-xs font-semibold text-cyan-800 hover:bg-cyan-500/10 focus-visible:outline-2 focus-visible:outline-cyan-500 dark:text-cyan-200"><Trophy aria-hidden="true" size={16} className="shrink-0"/>Weekly CBT</Link>}
      <UniBixStudyRecommendation activity="practice" compact />
    </>}
  />
}
