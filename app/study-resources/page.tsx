import type { Metadata } from "next"
import { listDepartmentNames, listPublishedStudentResources } from "@/lib/student-resources"
import { loadCourseDirectory } from "@/lib/cbt/course-directory"
import StudyResourcesClient from "./study-resources-client"

export const metadata: Metadata = {
  title: "Study Materials & Course Resources | TobixFuoye",
  description: "Discover study materials, course notes, revision guides, textbooks and past-question resources for students across universities, polytechnics and colleges.",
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
    title: "Study Materials & Course Resources | TobixFuoye",
    description: "Find study materials, course notes, revision guides and learning resources for students across different institutions.",
    siteName: "TobixFuoye",
  },
  twitter: {
    card: "summary",
    title: "Study Materials & Course Resources | TobixFuoye",
    description: "Explore course materials, revision guides, textbooks and study resources for students across institutions.",
  },
}

export const dynamic = "force-dynamic"

export default async function Page() {
  const courseLinks = loadCourseDirectory().then(({ fuoyeCourses }) => fuoyeCourses
    .filter(course => course.sets.some(set => !set.is_frozen))
    .map(({ code, slug }) => ({ code, slug }))).catch(() => [])
  try {
    const [resources, departmentOptions, practiceCourses] = await Promise.all([listPublishedStudentResources(), listDepartmentNames(), courseLinks])
    return <StudyResourcesClient resources={resources} departmentOptions={departmentOptions} practiceCourses={practiceCourses} />
  } catch (error) {
    console.error("[study-resources] failed to render resource library", error)
    return <StudyResourcesClient resources={[]} departmentOptions={[]} practiceCourses={await courseLinks} loadError="Study resources could not be loaded. Please try again." />
  }
}
