import type { Metadata } from "next"
import { listPublishedStudentResources } from "@/lib/student-resources"
import StudyResourcesClient from "./study-resources-client"

export const metadata: Metadata = {
  title: "University Study Resources and Past Questions",
  description: "Browse course notes, past questions, study guides, and learning materials by school, department, course, and level.",
  alternates: { canonical: "https://tobixfuoye.com.ng/study-resources" },
}

export const dynamic = "force-dynamic"

export default async function Page() {
  try {
    const resources = await listPublishedStudentResources()
    return <StudyResourcesClient resources={resources} />
  } catch (error) {
    console.error("[study-resources] failed to render resource library", error)
    return <StudyResourcesClient resources={[]} loadError="Study resources could not be loaded. Please try again." />
  }
}
