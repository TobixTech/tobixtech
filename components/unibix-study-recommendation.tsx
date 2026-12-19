import Link from "next/link"
import { Smartphone } from "lucide-react"

export function UniBixStudyRecommendation({ activity }: { activity: "practice" | "reading" }) {
  const reading = activity === "reading"
  return <aside aria-label="UniBix Android recommendation" className="mx-auto my-4 flex w-full max-w-5xl flex-wrap items-center gap-3 rounded-2xl border border-cyan-600/25 bg-cyan-500/5 px-4 py-3">
    <Smartphone className="size-5 text-cyan-700 dark:text-cyan-300" aria-hidden="true"/>
    <div className="min-w-0 flex-1">
      <p className="text-sm font-semibold">{reading ? "Read and revise with UniBix" : "Practise CBT on UniBix"}</p>
      <p className="text-sm text-muted-foreground">{reading ? "Browse study guides and save offline practice for supported courses." : "Use timed practice and download offline packs for supported courses."}</p>
    </div>
    <Link href="/unibix" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-cyan-800 underline underline-offset-4 dark:text-cyan-200">Get UniBix for Android</Link>
  </aside>
}
