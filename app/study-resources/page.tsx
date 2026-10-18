import type { Metadata } from "next"
import { listPublishedStudentResources } from "@/lib/student-resources"
import StudyResourcesClient from "./study-resources-client"

export const metadata: Metadata = {
  title: "FUOYE Study Resources",
  description: "Browse FUOYE course notes, past questions, study guides, and other learning materials.",
  robots: { index: false, follow: true },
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
