import type { Metadata } from "next"
import { listDepartmentNames, listPublishedStudentResources } from "@/lib/student-resources"
import StudyResourcesClient from "./study-resources-client"

export const metadata: Metadata = {
  title: "FUOYE Study Resources, Course Materials and Past Questions",
  description: "Explore university study materials, course resources, revision guides and past-question links. Browse by department and level, with coverage expanding across FUOYE programmes.",
  alternates: { canonical: "https://tobixfuoye.com.ng/study-resources" },
}

export const dynamic = "force-dynamic"

export default async function Page() {
  try {
    const [resources, departmentOptions] = await Promise.all([listPublishedStudentResources(), listDepartmentNames()])
    return <StudyResourcesClient resources={resources} departmentOptions={departmentOptions} />
  } catch (error) {
    console.error("[study-resources] failed to render resource library", error)
    return <StudyResourcesClient resources={[]} departmentOptions={[]} loadError="Study resources could not be loaded. Please try again." />
  }
}
