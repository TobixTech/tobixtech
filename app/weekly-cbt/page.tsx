import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { WeeklyCbtWeb } from "./weekly-cbt-web"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Weekly CBT challenge | Tobix Fuoye", robots: { index: false, follow: false } }

export default function WeeklyCbtPage() {
  if (process.env.UNIBIX_WEEKLY_CBT_ENABLED !== "1") notFound()
  return <main className="mx-auto max-w-3xl space-y-6 px-4 py-12">
    <a href="/exam-practice" className="text-sm underline">Back to exam practice</a>
    <WeeklyCbtWeb />
  </main>
}
