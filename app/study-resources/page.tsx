import type { Metadata } from "next"
import { listDepartmentNames, listPublishedStudentResources } from "@/lib/student-resources"
import { loadCourseDirectory } from "@/lib/cbt/course-directory"
import StudyResourcesClient from "./study-resources-client"

const title = "FUOYE 100 Level Study Resources & Past Questions | Tobix Technology"
const description = "Find FUOYE 100 level past questions, course notes and revision guides. Browse first- and second-semester resources by course or department."

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: [
    "study materials for university students",
    "course materials",
    "student revision notes",
    "university study resources",
    "polytechnic study materials",
    "college course resources",
    "past questions and answers",
    "exam revision resources",
    "student textbooks",
    "TobixFuoye study resources",
  ],
  alternates: { canonical: "https://tobixfuoye.com.ng/study-resources" },
  openGraph: {
    type: "website",
    url: "https://tobixfuoye.com.ng/study-resources",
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
  const courseLinks = loadCourseDirectory().then(({ fuoyeCourses }) => fuoyeCourses
    .map(({ code, slug }) => ({ code, slug }))).catch(() => [])
  try {
    const [resources, departmentOptions, practiceCourses] = await Promise.all([listPublishedStudentResources(), listDepartmentNames(), courseLinks])
    return <StudyResourcesClient resources={resources} departmentOptions={departmentOptions} practiceCourses={practiceCourses} />
  } catch (error) {
    console.error("[study-resources] failed to render resource library", error)
    return <StudyResourcesClient resources={[]} departmentOptions={[]} practiceCourses={await courseLinks} loadError="Study resources could not be loaded. Please try again." />
  }
}
