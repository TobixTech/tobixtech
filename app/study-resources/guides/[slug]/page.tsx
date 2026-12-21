import { UniBixStudyRecommendation } from "@/components/unibix-study-recommendation"
import type { Metadata } from "next"
import { cache } from "react"
import { loadManagedStudyGuide } from "@/lib/cbt/published-study-pairs"
import { notFound } from "next/navigation"
import Reader from "./reader"

type GuidePageProps = { params: Promise<{ slug: string }>; searchParams: Promise<{ exam?: string | string[] }> }

export const dynamic = "force-dynamic"

const resolveGuide = cache(async (slug: string) => {
  const managed = await loadManagedStudyGuide(slug)
  if (managed.registered) {
    if (!managed.guide) notFound()
    return { guide: managed.guide, additional: managed.guide, managedExamId: managed.examId }
  }
  const { findBundledStudyGuide } = await import("@/lib/cbt/bundled-study-guides")
  const bundled = findBundledStudyGuide(slug)
  if (!bundled) notFound()
  return { ...bundled, managedExamId: undefined }
})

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
  return <><Reader key={slug} slug={slug} additional={additional} managedExamId={managedExamId} sourceExamId={typeof exam === "string" ? exam : undefined} /><div className="px-4"><UniBixStudyRecommendation activity="reading"/></div></>
}
