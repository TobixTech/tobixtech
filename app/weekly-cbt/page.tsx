import { launchEnabled, readLaunchState } from "@/lib/unibix/launch-controls"
import type { Metadata } from "next"
import Link from "next/link"
import { WeeklyCbtWeb } from "./weekly-cbt-web"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Weekly CBT challenge | Tobix Fuoye", robots: { index: false, follow: false } }

export default async function WeeklyCbtPage() {
  if (!await launchEnabled("weeklyCbt").catch(() => false)) return <main className="mx-auto max-w-3xl px-4 py-12">
    <section className="space-y-4 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-6 sm:p-8">
      <p className="text-sm font-semibold text-muted-foreground">FUOYE exam practice</p>
      <h1 className="text-3xl font-bold">Weekly CBT challenge</h1>
      <p>No challenge is open right now. You can still practise any published CBT or read a study guide.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/exam-practice" className="inline-flex min-h-11 items-center rounded-xl bg-cyan-300 px-4 font-semibold text-slate-950">Find a practice set</Link>
        <Link href="/study-resources" className="inline-flex min-h-11 items-center rounded-xl border px-4 font-semibold">Browse study guides</Link>
      </div>
    </section>
  </main>
  const features = await readLaunchState().catch(() => null)
  return <main className="mx-auto max-w-3xl space-y-6 px-4 py-12">
    <a href="/exam-practice" className="text-sm underline">Back to exam practice</a>
    <WeeklyCbtWeb dropsEnabled={features?.drops}/>
  </main>
}
