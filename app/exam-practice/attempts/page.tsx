"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock3, GraduationCap, RefreshCw, ShieldCheck } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { getDeviceId, getLocalEmail } from "@/lib/user-profile"
import { EmailGateModal } from "@/components/email-gate-modal"
import { recommendRevision } from "@/lib/study-recommendations"

type ClassicAttempt={
  attemptId:string;examId:string;examTitle:string;subject:string;durationMinutes:number
  startedAt:string;submittedAt:string|null;status:string;percentage:number|null
  totalQuestions:number;correctAnswers:number|null
  available:boolean;unavailableReason:string|null
}
type AccountAttempt={
  attempt_id:string;exam_set_id:string;exam_title:string;status:"in_progress"|"submitted"
  mode:"practice"|"exam";started_at:string;percentage:number|null;total_questions:number
  correct_answers:number|null
}
type State="loading"|"ready"|"unavailable"|"profile_missing"|"signed_out"
type Tab="classic"|"account"
function dateLabel(input:string){
  const value=new Date(input)
  return Number.isNaN(value.getTime())?"Unknown date":value.toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})
}

export default function MyAttemptsPage(){
  const [tab,setTab]=useState<Tab>("classic")
  const [classic,setClassic]=useState<ClassicAttempt[]>([])
  const [account,setAccount]=useState<AccountAttempt[]>([])
  const [classicStatus,setClassicStatus]=useState<State>("loading")
  const [accountStatus,setAccountStatus]=useState<State>("loading")
  const [refresh,setRefresh]=useState(0)
  const [showProfileModal,setShowProfileModal]=useState(false)

  useEffect(()=>{
    let active=true
    async function load(){
      setClassicStatus("loading")
      const email=getLocalEmail()
      if(!email){if(active)setClassicStatus("profile_missing");return}
      try{
        const response=await fetch("/api/exam-practice/history",{
          method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
          body:JSON.stringify({deviceId:getDeviceId(),email}),
        })
        const body=await response.json()
        if(!active)return
        if(!response.ok||!Array.isArray(body.attempts)){setClassicStatus("unavailable");return}
        setClassic(body.attempts as ClassicAttempt[])
        setClassicStatus("ready")
      }catch{if(active)setClassicStatus("unavailable")}
    }
    void load()
    return()=>{active=false}
  },[refresh])

  useEffect(()=>{
    let active=true
    async function load(){
      setAccountStatus("loading")
      try{
        const db=createClient()
        const {data:{user}}=await db.auth.getUser()
        if(!active)return
        if(!user){setAccountStatus("signed_out");return}
        const {data,error}=await db.rpc("cbt_get_recent_attempts",{p_limit:30})
        if(!active)return
        if(error||!Array.isArray(data)){setAccountStatus("unavailable");return}
        setAccount(data as AccountAttempt[])
        setAccountStatus("ready")
      }catch{if(active)setAccountStatus("unavailable")}
    }
    void load()
    return()=>{active=false}
  },[refresh])

  const state=tab==="classic"?classicStatus:accountStatus
  return <main className="min-h-screen bg-[#f5f7f9] px-4 pb-32 pt-28 text-slate-900 dark:bg-[#080e16] dark:text-white lg:pt-36 sm:px-6">
    <div className="mx-auto max-w-5xl">
      <Link href="/exam-practice" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-800 dark:text-cyan-300"><ArrowLeft size={17}/> Back to Study</Link>
      <header className="relative mt-4 overflow-hidden rounded-[1.7rem] bg-[#061b2b] px-6 py-9 text-white sm:px-10 sm:py-11">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl"/>
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold text-cyan-200"><GraduationCap size={16}/> Your learning progress</p>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">My CBT attempts</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">Resume an unfinished exam or revisit your completed results. Your classic and new CBT attempts are shown separately.</p>
          <p className="mt-5 inline-flex items-center gap-2 text-xs text-cyan-100/80"><ShieldCheck size={15}/> Classic attempts are linked to your current student device profile</p>
        </div>
      </header>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="CBT history types">
        <button type="button" aria-pressed={tab==="classic"} onClick={()=>setTab("classic")}
          className={`min-h-11 rounded-full border px-5 text-sm font-semibold ${tab==="classic"?"border-cyan-700 bg-cyan-700 text-white":"border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"}`}>
          Classic practice {classicStatus==="ready"?`(${classic.length})`:""}
        </button>
        <button type="button" aria-pressed={tab==="account"} onClick={()=>setTab("account")}
          className={`min-h-11 rounded-full border px-5 text-sm font-semibold ${tab==="account"?"border-cyan-700 bg-cyan-700 text-white":"border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"}`}>
          New CBT {accountStatus==="ready"?`(${account.length})`:""}
        </button>
      </div>

      {state==="loading"&&<p className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300" role="status">Loading your exam history…</p>}
      {(state==="profile_missing"||state==="signed_out")&&<section className="mt-6 rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-bold">{tab==="classic"?"Connect your student profile":"Sign in to view account-based CBT history"}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{tab==="classic"
          ?"Start by opening a classic practice exam and connecting your student profile. Your future attempts will appear here."
          :"The New CBT engine uses a separate authenticated account session. The existing TobixFuoye student registration modal does not create that session, so this tab cannot be unlocked through the confidential admin login. Your classic practice history remains available."}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={()=>{
            if(tab==="account")setTab("classic")
            if(!getLocalEmail())setShowProfileModal(true)
            else setRefresh(n=>n+1)
          }} className="inline-flex min-h-12 items-center rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white">
            {tab==="classic"?"Register or connect student profile":"Go to classic practice"}
          </button>
          <Link href="/exam-practice" className="inline-flex min-h-12 items-center rounded-xl border border-slate-300 px-5 text-sm font-semibold dark:border-slate-700">Study home</Link>
        </div>
      </section>}
      {state==="unavailable"&&<section className="mt-6 rounded-2xl border border-amber-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-bold">History isn't available right now</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">Your existing exams are still available. {tab==="account"?"The new CBT database functions may not have been enabled yet.":"Check your student profile connection or try again."}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={()=>setRefresh(n=>n+1)} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white"><RefreshCw size={17}/> Try again</button>
          <Link href="/exam-practice" className="inline-flex min-h-12 items-center rounded-xl border border-slate-300 px-5 text-sm font-semibold dark:border-slate-700">Browse exams</Link>
        </div>
      </section>}

      {tab==="classic" && state==="ready" && classic.length>0 && (
        <section className="mt-6 rounded-2xl border border-cyan-500/20 bg-cyan-400/5 p-5 sm:p-6" aria-labelledby="personal-revision-heading">
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-700 dark:text-cyan-300">Your personal revision plan</p>
          <h2 id="personal-revision-heading" className="mt-2 text-xl font-bold">Recommended next practice</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">Based on your completed practice results, not AI guesses. Lower-scoring courses are prioritised.</p>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {recommendRevision(classic).map(item=>(
              <article key={item.examId} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-bold text-cyan-700 dark:text-cyan-300">{item.subject}</p>
                <h3 className="mt-2 text-sm font-bold">{item.title}</h3>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{item.averageScore}% average across {item.attempts} completed attempt{item.attempts===1?"":"s"}</p>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{item.reason}</p>
                <Link href={`/exam-practice/${item.examId}`} className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-cyan-700 dark:text-cyan-300">Practise again <ArrowRight size={15}/></Link>
              </article>
            ))}
          </div>
        </section>
      )}
      {tab==="classic" && state==="ready" && <>
        {!classic.length&&<section className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <BookOpen size={28} className="mx-auto text-cyan-700 dark:text-cyan-300"/>
          <h2 className="mt-4 text-lg font-bold">No classic attempts yet</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Start your first exam and come back here to resume or review it.</p>
          <Link href="/exam-practice#exam-library" className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-semibold text-white">Find an exam <ArrowRight size={16}/></Link>
        </section>}
        <div className="mt-6 space-y-3">
          {classic.map(item=>{
            const ongoing=item.status==="in_progress"
            return <article key={item.attemptId} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">{ongoing?<Clock3 size={16}/>:<CheckCircle2 size={16}/>}
                  {ongoing?"In progress":"Completed"} · {dateLabel(item.startedAt)}
                </p>
                <h2 className="mt-2 text-lg font-bold">{item.examTitle}</h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{item.totalQuestions} questions{ongoing?"":` · ${Number(item.percentage??0).toFixed(1)}% score`}</p>
              </div>
              {item.available
                ? <Link href={`/exam-practice/${item.examId}?attempt=${item.attemptId}`}
                    className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-semibold text-white">
                    {ongoing?"Resume exam":"Review result"} <ArrowRight size={16}/>
                  </Link>
                : <div className="max-w-xs rounded-xl border border-amber-300/40 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:bg-amber-500/10 dark:text-amber-200">
                    {item.unavailableReason||"This exam is currently unavailable."}
                    <p className="mt-1 text-xs">Your attempt history is kept here. No new attempt can be started from this record.</p>
                  </div>}
            </article>
          })}
        </div>
      </>}

      {tab==="account" && state==="ready" && <>
        {!account.length&&<section className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold">No new CBT attempts yet</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Account-based tests will appear here after you complete or start one.</p>
        </section>}
        <div className="mt-6 space-y-3">
          {account.map(item=><article key={item.attempt_id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">{item.status==="submitted"?"Completed":"In progress"} · {item.mode} · {dateLabel(item.started_at)}</p>
              <h2 className="mt-2 text-lg font-bold">{item.exam_title}</h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{item.total_questions} questions{item.status==="submitted"?` · ${Number(item.percentage??0).toFixed(1)}%`:""}</p>
            </div>
            <Link href={item.status==="submitted"?`/exam-practice/result/${item.attempt_id}`:`/exam-practice/test/${item.attempt_id}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-semibold text-white">
              {item.status==="submitted"?"View result":"Resume test"}<ArrowRight size={16}/>
            </Link>
          </article>)}
        </div>
      </>}
    </div>
    {showProfileModal && <EmailGateModal context="exam" onComplete={()=>{
      setShowProfileModal(false)
      setTab("classic")
      setRefresh(n=>n+1)
    }}/>}
  </main>
}
