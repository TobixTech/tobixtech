"use client"
import {AppLink,useDevice} from "./unibix/install-prompt"
import { Smartphone } from "lucide-react"

export function UniBixStudyRecommendation({ activity, compact = false }: { activity: "practice" | "reading"; compact?: boolean }) {
  const device=useDevice()
  if(device==="installed"||device==="embedded")return null
  if (compact) return <AppLink className="inline-flex min-h-11 max-w-full flex-wrap items-center gap-2 rounded-xl border border-cyan-600/25 bg-cyan-500/5 px-3 py-2 text-xs font-semibold text-cyan-800 hover:bg-cyan-500/10 focus-visible:outline-2 focus-visible:outline-cyan-500 dark:text-cyan-200" />
  const reading = activity === "reading"
  return <aside aria-label="UniBix study recommendation" className="mx-auto my-4 flex w-full max-w-5xl flex-wrap items-center gap-3 rounded-2xl border border-cyan-600/25 bg-cyan-500/5 px-4 py-3">
    <Smartphone className="size-5 text-cyan-700 dark:text-cyan-300" aria-hidden="true"/>
    <div className="min-w-0 flex-1">
      <p className="text-sm font-semibold">{reading ? "Read and revise with UniBix" : "Practise CBT on UniBix"}</p>
      <p className="text-sm text-muted-foreground">{reading ? "Save guides for offline reading and track your daily goal." : "Find practice exams and revisit your results."}</p>
    </div>
    <AppLink className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-cyan-800 underline underline-offset-4 dark:text-cyan-200"/>
  </aside>
}
