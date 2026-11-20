"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowLeft, ArrowRight, BookOpenCheck, CheckCircle2, Clock3, RotateCcw, Target, Trophy, XCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import "../../study-motion.css"

type Result={
  attempt_id:string;total_questions:number;correct_answers:number;wrong_answers:number
  unanswered_questions:number;percentage:number;started_at:string;submitted_at:string;timed_out:boolean
}
function number(value:unknown):number{return typeof value==="number"&&Number.isFinite(value)?value:0}
function readableTime(raw:string){const value=new Date(raw);return Number.isNaN(value.getTime())?"Unknown":value.toLocaleString()}

export default function CbtResultPage(){
  const {attemptId}=useParams<{attemptId:string}>()
  const [result,setResult]=useState<Result|null>(null)
  const [error,setError]=useState("")
  const [loading,setLoading]=useState(true)
  useEffect(()=>{
    let mounted=true
    async function load(){
      const db=createClient()
      const {data:{user}}=await db.auth.getUser()
      if(!mounted)return
      if(!user){setError("Sign in to view your result.");setLoading(false);return}
      const {data,error:loadError}=await db.rpc("cbt_get_attempt_result",{p_attempt_id:attemptId})
      if(!mounted)return
      if(loadError||!data)setError("Result unavailable. Only the owner can view a submitted attempt.")
      else setResult(data as Result)
      setLoading(false)
    }
    void load()
    return ()=>{mounted=false}
  },[attemptId])

  const score=Math.min(100,Math.max(0,number(result?.percentage)))
  const passed=score>=50&&!result?.timed_out
  const stats=[
    {label:"Correct",value:result?.correct_answers??0,icon:CheckCircle2,color:"text-emerald-700",background:"bg-emerald-50"},
    {label:"Incorrect",value:result?.wrong_answers??0,icon:XCircle,color:"text-red-700",background:"bg-red-50"},
    {label:"Unanswered",value:result?.unanswered_questions??0,icon:RotateCcw,color:"text-amber-700",background:"bg-amber-50"},
    {label:"Total questions",value:result?.total_questions??0,icon:BookOpenCheck,color:"text-cyan-700",background:"bg-cyan-50"},
  ]
  return <main className="relative min-h-screen overflow-hidden bg-[#f5f7f9] px-4 pb-32 pt-8 text-slate-950 dark:bg-[#080e16] dark:text-white lg:pt-28 sm:px-6">
    <div aria-hidden="true" className="pointer-events-none absolute left-[-20%] top-0 h-[35rem] w-[35rem] rounded-full bg-cyan-400/[.07] blur-[100px]"/>
    <div className="relative mx-auto max-w-3xl">
      <Link href="/exam-practice" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-800 dark:text-cyan-300"><ArrowLeft size={17}/> Study home</Link>
      {loading&&<p className="mt-10 text-sm text-slate-600 dark:text-slate-300" role="status">Loading your result…</p>}
      {error&&<p role="alert" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}
      {result&&<>
        <header className="study-stage study-reveal relative mt-4 overflow-hidden rounded-[2rem] bg-[#061a29] px-5 py-9 text-center text-white sm:px-10 sm:py-12">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-cyan-400/[.15] blur-3xl"/>
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold text-cyan-200"><Trophy size={16}/> Session complete</p>
            <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Every test is a step forward.</h1>
            <div className="mx-auto mt-7 flex h-48 w-48 items-center justify-center rounded-full p-3" style={{background:`conic-gradient(#67e8f9 ${score}%,rgba(255,255,255,.13) ${score}% 100%)`}}
              role="img" aria-label={`Your result is ${score.toFixed(1)} percent`}>
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#08283a]">
                <span className="text-5xl font-bold tracking-tight tabular-nums">{score.toFixed(1)}%</span>
                <span className="mt-1 text-[11px] font-bold uppercase tracking-[.15em] text-cyan-200">Your score</span>
              </div>
            </div>
            <p className="mt-6 text-base font-semibold">{result.timed_out?"Submitted after the time limit":passed?"50% practice benchmark reached":"Keep practising, your next session can improve."}</p>
            <p className="mt-2 text-xs text-slate-300">Practice benchmark only, not an official university grade.</p>
          </div>
        </header>
        <section className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Score breakdown">
          {stats.map((stat,i)=>{
            const Icon=stat.icon
            return <div key={stat.label} className="study-entrance rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900" style={{animationDelay:`${i*90}ms`}}>
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.background} ${stat.color}`}><Icon size={18}/></div>
              <p className="mt-4 text-2xl font-bold tabular-nums">{stat.value}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{stat.label}</p>
            </div>
          })}
        </section>
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2"><Target size={19} className="text-cyan-700 dark:text-cyan-300"/><h2 className="font-bold">Your next step: review and improve</h2></div>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">See the questions you missed, understand the correct options and bookmark difficult ones for later.</p>
          <Link href={`/exam-practice/review/${attemptId}`} className="study-primary-cta mt-5 flex min-h-12 items-center justify-between rounded-xl bg-cyan-700 px-5 text-sm font-bold text-white transition hover:bg-cyan-800">
            Review every answer <ArrowRight size={18}/>
          </Link>
        </section>
        <Link href="/exam-practice/progress" className="mt-4 flex min-h-12 items-center justify-between rounded-xl border border-cyan-200 bg-cyan-50 px-5 text-sm font-bold text-cyan-900 hover:border-cyan-400 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-200">
          See my classic CBT study progress <ArrowRight size={17}/>
        </Link>
        <div className="mt-5 flex flex-wrap justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5"><Clock3 size={15}/> Started: {readableTime(result.started_at)}</span>
          <span>Submitted: {readableTime(result.submitted_at)}</span>
        </div>
      </>}
    </div>
  </main>
}
