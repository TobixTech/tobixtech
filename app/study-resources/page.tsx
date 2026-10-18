import type { Metadata } from "next"
import StudyResourcesClient from "./study-resources-client"

export const metadata: Metadata = {
  title: "FUOYE Study Resources",
  description: "Browse FUOYE course notes, past questions, study guides, and other learning materials.",
  robots: { index: false, follow: true },
}

export default function Page() {
  return <StudyResourcesClient />
}
