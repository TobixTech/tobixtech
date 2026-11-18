import { redirect } from "next/navigation"

// Preserve old links and bookmarks after making Review & Support a site-wide feature.
export default function LegacyExamSupportPage() {
  redirect("/review-support")
}
