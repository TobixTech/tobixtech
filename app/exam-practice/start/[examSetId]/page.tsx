"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, BookOpenCheck, CheckCircle2, Clock3, GraduationCap, ShieldCheck, Sparkles, Target } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { EmailGateModal } from "@/components/email-gate-modal"
import { FrozenExamNotice } from "@/components/study/frozen-exam"
import "../../study-motion.css"

type Mode="practice"|"exam"
type ExamSet={title:string;exam_type:string;duration_minutes:number;is_frozen?:boolean;semester?:string}
export default function StartCbtPage(){
  const {examSetId}=useParams<{examSetId:string}>()
  const router=useRouter()
  const [mode,setMode]=useState<Mode>("exam")
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState("")
  const [signIn,setSignIn]=useState(false)
  const [showStudentModal,setShowStudentModal]=useState(false)
  const [exam,setExam]=useState<ExamSet|null>(null)
  const [loading,setLoading]=useState(true)
  const isPast=exam?.exam_type==="past_question"
  useEffect(()=>{
    let mounted=true
    const db=createClient()
    void (async()=>{
      let {data,error}=await db.from("cbt_exam_sets")
        .select("title,exam_type,duration_minutes,is_frozen,semester").eq("id",examSetId)
        .eq("publish_status","published").maybeSingle()
      if(error && (error.code==="42703"||error.message.includes("is_frozen")||error.message.includes("semester"))){
        const older=await db.from("cbt_exam_sets").select("title,exam_type,duration_minutes")
          .eq("id",examSetId).eq("publish_status","published").maybeSingle()
        data=older.data as typeof data
        error=older.error
      }
      return {data,error}
    })().then(({data,error})=>{
        if(!mounted)return
        if(!error && data){setExam(data as ExamSet);if(data.exam_type==="past_question")setMode("exam")}
        else setError("This set is not available yet. Check that the approved CBT migrations have been applied.")
        setLoading(false)
      })
    return ()=>{mounted=false}
  },[examSetId])
  const start=async()=>{
    if(busy||loading||!exam)return
    if(exam.is_frozen){setError("This exam is frozen for the semester. New attempts are unavailable.");return}
    setBusy(true);setError("")
    try{
      const db=createClient()
      const {data:{user},error:authError}=await db.auth.getUser()
      if(authError||!user){setSignIn(true);setError("This new CBT mode needs a separate authenticated account. The existing student profile modal does not create that session.");return}
      const {data,error:rpcError}=await db.rpc("cbt_start_attempt",{p_exam_set_id:examSetId,p_mode:isPast?"exam":mode})
      if(rpcError||!data||typeof data.attempt_id!=="string"){
        setError("Could not start your exam. Check your connection and try again.")
        return
      }
      router.push(`/exam-practice/test/${data.attempt_id}`)
    }catch{setError("Unable to start your exam. Try again.")}
    finally{setBusy(false)}
  }
  if(!loading && exam?.is_frozen){
    return <main className="min-h-screen bg-[#06101d] px-4 pb-28 pt-28 sm:px-6">
      <div className="mx-auto max-w-4xl"><FrozenExamNotice semester={exam.semester}
        detailsHref={`/exam-practice/sets/${examSetId}`}/></div>
    </main>
  }
  return <main className="min-h-screen bg-[#f5f7f9] px-4 pb-28 pt-8 text-slate-950 dark:bg-[#080e16] dark:text-white lg:pt-28">
    <div className="mx-auto max-w-3xl">
      <Link href="/exam-practice#cbt-pathways" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-800 dark:text-cyan-300"><ArrowLeft size={17}/> Back to Study</Link>
      <header className="study-stage relative mt-4 overflow-hidden rounded-[1.6rem] bg-[#061a29] px-6 py-9 text-white sm:px-9 sm:py-11">
        <div aria-hidden="true" className="absolute -right-28 -top-36 h-80 w-80 rounded-full bg-cyan-400/[.12] blur-3xl"/>
        <div className="study-reveal relative z-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold text-cyan-200"><GraduationCap size={16}/> Your next session</span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">{loading?"Preparing your exam…":exam?.title??"Start your CBT"}</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">Choose how you want to practise. Your answers are saved to your account and results appear after submission.</p>
          <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold text-cyan-100">
            <span className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2"><Clock3 size={16}/>{exam?.duration_minutes??"–"} minutes in exam mode</span>
            <span className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2"><ShieldCheck size={16}/> Answers protected during exams</span>
          </div>
        </div>
      </header>
      <section className="mt-8 rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-[0_18px_60px_-40px_rgba(8,43,63,.3)] dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mb-5 flex items-center gap-3"><Target size={22} className="text-cyan-700 dark:text-cyan-300"/><div><h2 className="text-xl font-bold">Choose your mode</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Pick the experience that fits today's study goal.</p></div></div>
        <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="sr-only">Exam mode</legend>
          {([
            {value:"practice" as const,title:"Learn & practise",desc:"Work at your own pace. Get feedback after each saved answer.",icon:BookOpenCheck,features:["No countdown","Immediate feedback"]},
            {value:"exam" as const,title:"Exam simulation",desc:"Focus with a timer. Check answers only after submission.",icon:Clock3,features:["Timed session","Answers hidden until finish"]},
          ]).map(item=>{
            const Icon=item.icon
            const selected=(isPast?"exam":mode)===item.value
            const disabled=isPast && item.value==="practice"
            return <label key={item.value} className={`study-course-card relative block min-h-[210px] rounded-2xl border-2 p-5 transition ${selected?"border-cyan-600 bg-cyan-50/70 dark:border-cyan-400 dark:bg-cyan-400/10":"border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-950/60"} ${disabled?"cursor-not-allowed opacity-55":"cursor-pointer"}`}>
              <input type="radio" name="mode" className="sr-only" checked={selected} disabled={disabled} onChange={()=>setMode(item.value)}/>
              <div className="flex items-start justify-between gap-2"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-cyan-700 dark:bg-slate-800 dark:text-cyan-300"><Icon size={22}/></span>{selected&&<CheckCircle2 size={22} className="text-cyan-700 dark:text-cyan-300"/>}</div>
              <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{item.desc}</p>
              <div className="mt-4 flex flex-wrap gap-2">{item.features.map(feature=><span key={feature} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{feature}</span>)}</div>
            </label>
          })}
        </fieldset>
        {isPast&&<p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">Past-question sets use Exam Simulation to keep answers hidden until submission.</p>}
        <button onClick={()=>void start()} disabled={busy||loading||!exam} className="study-primary-cta mt-6 flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-cyan-700 px-6 text-sm font-extrabold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50">
          {busy?"Starting your test…":`Start ${isPast||mode==="exam"?"exam simulation":"practice session"}`}<ArrowRight size={18}/>
        </button>
        {error&&<p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">{error}</p>}
        {signIn&&<div className="mt-4 flex flex-wrap gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="w-full text-sm leading-6 text-amber-950">Use your normal student modal to register or reconnect your classic CBT profile. It will not sign you into this separate account-based test yet.</div>
          <button type="button" onClick={()=>setShowStudentModal(true)}
            className="min-h-11 rounded-xl bg-cyan-800 px-4 text-sm font-semibold text-white">
            Connect student profile
          </button>
          <Link href="/exam-practice#exam-library" className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-4 text-sm font-semibold">Go to classic exams</Link>
        </div>}
        <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-slate-500 dark:text-slate-400"><Sparkles size={14}/> One question at a time. Less pressure, better focus.</p>
      </section>
    </div>
    {showStudentModal&&<EmailGateModal context="exam" onComplete={()=>{
      setShowStudentModal(false)
      setError("Student profile connected. Classic CBT is available; this new account-based mode still needs a separate authenticated session.")
    }}/>}
  </main>
}
