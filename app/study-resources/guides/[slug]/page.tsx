import readings1 from "@/content/study-drafts/dec02-reconciliation-1.json"
import readings9 from "@/content/study-drafts/dec02-reconciliation-9.json"
import readings17 from "@/content/study-drafts/dec02-reconciliation-17.json"
import readings25 from "@/content/study-drafts/dec02-reconciliation-25.json"
import readings33 from "@/content/study-drafts/dec02-reconciliation-33.json"
import { notFound } from "next/navigation"
import Reader from "./reader"
import guides from "./guides.json"
import caseGuides from "./case-guides.json"

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const additional = [readings1, readings9, readings17, readings25, readings33].flat().find(entry => entry.slug === slug)
  if (!additional && !guides.some(guide => guide.code.toLowerCase().replace(" ", "-") === slug) && !caseGuides.some(guide => guide.slug === slug)) notFound()
  return <Reader key={slug} slug={slug} additional={additional} />
}
