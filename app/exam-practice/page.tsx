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
  return <>
    <StudyPartnerEntry/><div className="px-4"><UniBixStudyRecommendation activity="practice"/></div>
    {weekly && <div className="mx-auto max-w-5xl px-4 py-3"><a href="/weekly-cbt" className="font-semibold underline">Weekly CBT challenge</a></div>}
    <ExamPracticeClient initialExams={exams} departmentOptions={departmentOptions} contributionsEnabled={process.env.LEARNING_CONTRIBUTIONS_ENABLED === "true"} />
  </>
}
