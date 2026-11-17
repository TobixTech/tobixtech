"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock3, GraduationCap, RefreshCw, ShieldCheck } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

type Attempt = {
  attempt_id: string
  exam_set_id: string
  exam_title: string
  status: "in_progress" | "submitted"
  mode: "practice" | "exam"
  started_at: string
  percentage: number | null
  total_questions: number
  correct_answers: number | null
}
type View = "all" | "in_progress" | "submitted"
type LoadStatus = "loading" | "ready" | "signed_out" | "unavailable"

function dateLabel(input: string) {
  const date = new Date(input)
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
}

export default function MyAttemptsPage() {
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [status, setStatus] = useState<LoadStatus>("loading")
  const [view, setView] = useState<View>("all")
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    const load = async () => {
      setStatus("loading")
      try {
        const supabase = createClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (!active) return
        if (authError || !user) { setStatus("signed_out"); return }
        const { data, error } = await supabase.rpc("cbt_get_recent_attempts", { p_limit: 30 })
        if (!active) return
        if (error || !Array.isArray(data)) {
          // Graceful fallback if the new CBT migrations are not enabled yet.
          setStatus("unavailable")
          return
        }
        setAttempts(data as Attempt[])
        setStatus("ready")
      } catch {
        if (active) setStatus("unavailable")
      }
    }
    void load()
    return () => { active = false }
  }, [reload])

  const visible = useMemo(() => attempts.filter(item => view === "all" || item.status === view), [attempts, view])
  const completed = attempts.filter(item => item.status === "submitted").length
  const ongoing = attempts.filter(item => item.status === "in_progress").length

  return <main className="min-h-screen bg-[#f5f7fa] px-4 pb-32 pt-8 text-slate-900 dark:bg-[#080e16] dark:text-white lg:pt-28 sm:px-6">
    <div className="mx-auto max-w-4xl">
      <Link href="/exam-practice" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-800 hover:underline dark:text-cyan-300">
        <ArrowLeft size={17} /> Back to Study
      </Link>
      <header className="relative mt-4 overflow-hidden rounded-[1.7rem] bg-[#061b2b] px-6 py-9 text-white sm:px-9 sm:py-11">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold text-cyan-200">
            <GraduationCap size={15} /> Your learning journey
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">My CBT attempts</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">Pick up where you stopped, or revisit a completed exam and understand your score.</p>
          <p className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-cyan-100/85"><ShieldCheck size={15} /> Your history is private to your account</p>
        </div>
      </header>

      {status === "loading" && <div className="mt-7 space-y-3" role="status" aria-label="Loading exam history">
        {[1, 2, 3].map(i => <div key={i} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />)}
      </div>}

      {status === "signed_out" && <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-bold">Sign in to see your attempts</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">This history is for account-based CBT tests. Your existing classic practice exams are still available in Study.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/auth/login" className="inline-flex min-h-12 items-center rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white">Sign in</Link>
          <Link href="/exam-practice#exam-library" className="inline-flex min-h-12 items-center rounded-xl border border-slate-300 px-5 text-sm font-semibold dark:border-slate-700">Browse exams</Link>
        </div>
      </section>}

      {status === "unavailable" && <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-bold">Your history isn't available yet</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">The new account-based CBT history may not be active yet. This doesn't affect the existing practice exams.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={() => setReload(v => v + 1)} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white"><RefreshCw size={16} /> Try again</button>
          <Link href="/exam-practice#exam-library" className="inline-flex min-h-12 items-center rounded-xl border border-slate-300 px-5 text-sm font-semibold dark:border-slate-700">Browse exams</Link>
        </div>
      </section>}

      {status === "ready" && <>
        <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Filter attempts">
          {([
            { value: "all" as View, text: "All attempts", count: attempts.length },
            { value: "in_progress" as View, text: "In progress", count: ongoing },
            { value: "submitted" as View, text: "Completed", count: completed },
          ]).map(item => <button key={item.value} type="button" onClick={() => setView(item.value)} aria-pressed={view === item.value}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${view === item.value ? "border-cyan-700 bg-cyan-700 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"}`}>
            {item.text} <span className="ml-1 opacity-70">{item.count}</span>
          </button>)}
        </div>
        {visible.length === 0 && <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <BookOpen size={27} className="mx-auto text-cyan-700 dark:text-cyan-300" />
          <h2 className="mt-4 text-lg font-bold">{attempts.length === 0 ? "No CBT attempts yet" : "No attempts in this category"}</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Start a test from a course to build your study history.</p>
          <Link href="/exam-practice" className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-semibold text-white">Explore courses <ArrowRight size={16} /></Link>
        </div>}
        <div className="mt-5 space-y-3">
          {visible.map(item => <article key={item.attempt_id} className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-cyan-300 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                {item.status === "submitted" ? <CheckCircle2 size={15} /> : <Clock3 size={15} />}
                {item.status === "submitted" ? "Completed" : "In progress"} · {item.mode}
              </p>
              <h2 className="mt-2 text-lg font-bold">{item.exam_title || "CBT practice"}</h2>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{dateLabel(item.started_at)} · {item.total_questions} questions
                {item.status === "submitted" && <span> · {Number(item.percentage ?? 0).toFixed(1)}% score</span>}
              </p>
            </div>
            <Link href={item.status === "submitted" ? `/exam-practice/result/${item.attempt_id}` : `/exam-practice/test/${item.attempt_id}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#082b3e] px-5 text-sm font-semibold text-white hover:bg-cyan-800">
              {item.status === "submitted" ? "View result" : "Resume test"} <ArrowRight size={16} />
            </Link>
          </article>)}
        </div>
      </>}
    </div>
  </main>
}
