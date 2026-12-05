import sePilotDec04 from "@/content/study-drafts/dec04-se-pilot-guides.json"
import dec04WaveG from "@/content/study-drafts/dec04-catchup-wave-g-guides.json"
import dec04WaveF from "@/content/study-drafts/dec04-catchup-wave-f-guides.json"
import dec04WaveE from "@/content/study-drafts/dec04-catchup-wave-e-guides.json"
import dec04WaveD from "@/content/study-drafts/dec04-catchup-wave-d-guides.json"
import dec04Recovery from "@/content/study-drafts/dec04-recovery-guides.json"
import csc206 from "@/content/study-drafts/dec04-csc206-guide.json"
import waveEleven from "@/content/study-drafts/dec03-cbt-wave-eleven-guides.json"
import waveTen from "@/content/study-drafts/dec03-cbt-wave-ten-guides.json"
import waveNine from "@/content/study-drafts/dec03-cbt-wave-nine-guides.json"
import waveEight from "@/content/study-drafts/dec03-cbt-wave-eight-guides.json"
import waveSeven from "@/content/study-drafts/dec03-cbt-wave-seven-guides.json"
import waveSix from "@/content/study-drafts/dec03-cbt-wave-six-guides.json"
import waveFive from "@/content/study-drafts/dec03-cbt-wave-five-guides.json"
import waveFour from "@/content/study-drafts/dec03-cbt-wave-four-guides.json"
import waveThree from "@/content/study-drafts/dec03-cbt-wave-three-guides.json"
import waveTwo from "@/content/study-drafts/dec03-cbt-wave-two-guides.json"
import waveOne from "@/content/study-drafts/dec03-cbt-wave-one-guides.json"
import type { Metadata } from "next"
import readings1 from "@/content/study-drafts/dec02-reconciliation-1.json"
import readings9 from "@/content/study-drafts/dec02-reconciliation-9.json"
import readings17 from "@/content/study-drafts/dec02-reconciliation-17.json"
import readings25 from "@/content/study-drafts/dec02-reconciliation-25.json"
import readings33 from "@/content/study-drafts/dec02-reconciliation-33.json"
import computingGuides from "@/content/study-drafts/dec03-computing-guides.json"
import revisionGuides from "@/content/study-drafts/legacy-revision-guides.json"
import { loadManagedStudyGuide } from "@/lib/cbt/published-study-pairs"
import { notFound } from "next/navigation"
import Reader from "./reader"
import guides from "./guides.json"
import caseGuides from "./case-guides.json"

type GuidePageProps = { params: Promise<{ slug: string }>; searchParams: Promise<{ exam?: string | string[] }> }

export const dynamic = "force-dynamic"

async function resolveGuide(slug: string) {
  const managed = await loadManagedStudyGuide(slug)
  if (managed.registered) {
    if (!managed.guide) notFound()
    return { guide: managed.guide, additional: managed.guide, managedExamId: managed.examId }
  }
  const additional = [sePilotDec04, csc206, dec04Recovery, dec04WaveD, dec04WaveE, dec04WaveF, dec04WaveG, readings1, readings9, readings17, readings25, readings33, computingGuides, revisionGuides, waveOne, waveTwo, waveThree, waveFour, waveFive, waveSix, waveSeven, waveEight, waveNine, waveTen, waveEleven].flat().find(entry => entry.slug === slug)
  const guide = additional
    ?? caseGuides.find(entry => entry.slug === slug)
    ?? guides.find(entry => entry.code.toLowerCase().replace(" ", "-") === slug)
  if (!guide) notFound()
  return { guide, additional, managedExamId: undefined }
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const { slug } = await params
  const { guide } = await resolveGuide(slug)
  const title = `${guide.code}: ${guide.title} | TobixFuoye`
  const description = `Study ${guide.code} at FUOYE: ${guide.title}. Read the guide and follow the worked examples on TobixFuoye.`
  const url = `https://tobixfuoye.com.ng/study-resources/guides/${slug}`

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: "TobixFuoye", url, title, description },
    twitter: { card: "summary", title, description },
  }
}

export default async function Page({ params, searchParams }: GuidePageProps) {
  const [{ slug }, { exam }] = await Promise.all([params, searchParams])
  const { additional, managedExamId } = await resolveGuide(slug)
  return <Reader key={slug} slug={slug} additional={additional} managedExamId={managedExamId} sourceExamId={typeof exam === "string" ? exam : undefined} />
}
