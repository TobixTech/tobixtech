"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"

type Result = {
  attempt_id: string
  total_questions: number
  correct_answers: number
  wrong_answers: number
  unanswered_questions: number
  percentage: number
  started_at: string
  submitted_at: string
  timed_out: boolean
}
function number(value: unknown): number { return typeof value === "number" && Number.isFinite(value) ? value : 0 }
function readableTime(raw: string) { const value = new Date(raw); return Number.isNaN(value.getTime()) ? "Unknown" : value.toLocaleString() }

export default function CbtResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const [result,setResult] = useState<Result | null>(null)
  const [error,setError] = useState("")
  const [loading,setLoading] = useState(true)

  useEffect(()=>{
    let mounted = true
    async function load() {
      const db=createClient()
      const {data:{user}} = await db.auth.getUser()
      if (!mounted) return
      if (!user) {setError("Sign in to view your results.");setLoading(false);return}
      const {data,error:loadError}=await db.rpc("cbt_get_attempt_result",{p_attempt_id:attemptId})
      if (!mounted)return
      if (loadError || !data) setError("Results not available. Only the owner can view a submitted attempt.")
      else setResult(data as Result)
      setLoading(false)
    }
    void load()
    return ()=>{mounted=false}
  },[attemptId])

  const score=number(result?.percentage)
  const passed=score>=50 && !result?.timed_out
  return <main className="mx-auto min-h-screen max-w-2xl bg-white px-4 pb-28 pt-8 text-slate-900 lg:pt-28 sm:px-7">
    <Link href="/exam-practice" className="text-sm font-medium text-cyan-800 underline">Study home</Link>
    <header className="mt-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-cyan-800">TobixFuoye Study</p>
      <h1 className="mt-2 text-2xl font-bold">Your CBT result</h1>
    </header>
    {loading && <p className="mt-10 text-slate-600" role="status">Loading your result…</p>}
    {error && <p className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900" role="alert">{error}</p>}
    {result && <div className="mt-7 space-y-6">
      <section className="rounded-2xl border border-slate-200 p-6 text-center">
        <p className="text-sm text-slate-600">Final score</p>
        <p className="mt-2 text-6xl font-bold tabular-nums text-slate-950">{score.toFixed(1)}%</p>
        <p className={`mt-3 text-sm font-semibold ${passed?"text-emerald-700":"text-amber-800"}`}>
          {result.timed_out?"Submitted after the time limit":passed?"Passed the 50% practice benchmark":"Below the 50% practice benchmark"}
        </p>
        <p className="mt-2 text-xs text-slate-500">Practice benchmark only, not an official university grade.</p>
      </section>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Score breakdown">
        {[
          ["Correct",result.correct_answers,"text-emerald-700"],
          ["Wrong",result.wrong_answers,"text-red-700"],
          ["Unanswered",result.unanswered_questions,"text-amber-700"],
          ["Total",result.total_questions,"text-slate-800"],
        ].map(([label,value,color])=><div key={String(label)} className="rounded-xl border border-slate-200 p-4 text-center">
          <p className="text-xs text-slate-500">{label}</p>
          <p className={`mt-2 text-2xl font-bold tabular-nums ${color}`}>{number(value)}</p>
        </div>)}
      </section>
      <section className="rounded-xl border border-slate-200 p-4 text-sm">
        <h2 className="font-semibold">Attempt details</h2>
        <p className="mt-2 text-slate-600">Started: {readableTime(result.started_at)}</p>
        <p className="mt-1 text-slate-600">Submitted: {readableTime(result.submitted_at)}</p>
      </section>
      <Link href={`/exam-practice/review/${attemptId}`}
        className="flex min-h-12 items-center justify-center rounded-xl bg-cyan-800 px-5 font-semibold text-white">
        Review your answers
      </Link>
    </div>}
  </main>
}
