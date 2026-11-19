"use client"
import {useEffect,useState} from "react"
import Link from "next/link"
import {ArrowLeft,ArrowRight,BookOpen,Check,CheckCircle2,RotateCcw,Send,ShieldCheck} from "lucide-react"

type Question={id:string;question_text:string;option_a:string;option_b:string;option_c:string;option_d:string;topic:string|null}
type Quiz={course:string;examTitle:string;examId:string;questions:Question[];token:string}
type Answer="a"|"b"|"c"|"d"
type Grade={correct:number;total:number;percentage:number;results:{id:string;selected:Answer|null;correct:Answer;isCorrect:boolean;explanation:string|null;topic:string|null}[]}
const answerKeys=["a","b","c","d"] as const
export function QuickPracticeClient({course}:{course:string}){
 const [quiz,setQuiz]=useState<Quiz|null>(null)
 const [index,setIndex]=useState(0)
 const [answers,setAnswers]=useState<Record<string,Answer>>({})
 const [loading,setLoading]=useState(Boolean(course))
 const [grading,setGrading]=useState(false)
 const [confirm,setConfirm]=useState(false)
 const [grade,setGrade]=useState<Grade|null>(null)
 const [error,setError]=useState("")
 const [refresh,setRefresh]=useState(0)
 useEffect(()=>{
  if(!course)return
  const controller=new AbortController()
  let live=true
  setLoading(true);setQuiz(null);setAnswers({});setGrade(null);setIndex(0);setError("");setConfirm(false)
  fetch(`/api/exam-practice/quick?course=${encodeURIComponent(course)}`,{cache:"no-store",signal:controller.signal})
   .then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load quick practice");return d as Quiz})
   .then(d=>{if(live)setQuiz(d)}).catch(e=>{if(live && !(e instanceof Error&&e.name==="AbortError"))setError(e instanceof Error?e.message:"Unable to load")})
   .finally(()=>{if(live)setLoading(false)})
  return()=>{live=false;controller.abort()}
 },[course,refresh])
 async function submit(){
  if(!quiz||grading||grade)return
  setConfirm(false);setGrading(true);setError("")
  try{
   const r=await fetch("/api/exam-practice/quick",{method:"POST",
    headers:{"Content-Type":"application/json"},body:JSON.stringify({token:quiz.token,answers})})
   const result=await r.json()
   if(!r.ok)throw new Error(result.error||"Could not grade sprint")
   setGrade(result as Grade);setIndex(0)
  }catch(e){setError(e instanceof Error?e.message:"Unable to grade sprint")}
  finally{setGrading(false)}
 }
 const question=quiz?.questions[index]
 const answered=Object.keys(answers).length
 const optionValue=(q:Question,k:Answer)=>q[`option_${k}` as keyof Question]||""
 return <main className="min-h-screen bg-[#081420] px-3 pb-28 pt-24 text-white sm:px-6 sm:pt-28">
  <div className="mx-auto max-w-3xl">
   <Link href="/curriculum" className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-cyan-300 hover:underline"><ArrowLeft size={16}/> Department courses</Link>
   <header className="mt-3 rounded-2xl border border-cyan-400/20 bg-[#0d2334] p-4 sm:p-6">
    <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">TobixFuoye · Quick 10</p>
    <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Quick practice{course?` · ${course}`:""}</h1>
    <p className="mt-2 text-sm leading-6 text-slate-300">Ten randomly selected questions from a published course bank. No sign-in required. This sprint is for revision and does not affect your official exam score or profile history.</p>
    {quiz&&<p className="mt-3 flex items-center gap-2 text-xs text-cyan-200"><BookOpen size={15}/>{quiz.examTitle}</p>}
   </header>
   {!course&&<div className="mt-5 rounded-xl border border-dashed border-slate-700 p-5 text-sm text-slate-300">Choose a course with an open question bank from the <Link href="/curriculum" className="text-cyan-300 underline">department directory</Link> to begin.</div>}
   {loading&&<p role="status" className="mt-6 rounded-xl border border-slate-700 p-6 text-center text-sm text-slate-300">Preparing ten questions...</p>}
   {error&&<p role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-950/40 p-4 text-sm text-rose-200">{error}</p>}
   {!loading&&!quiz&&course&&<Link href="/exam-practice" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm text-cyan-200 underline">Browse available exams <ArrowRight size={15}/></Link>}
   {quiz&&!grade&&question&&<section className="mt-5 rounded-2xl border border-slate-700 bg-[#0f1f30] p-4 sm:p-6">
    <div className="flex items-center justify-between gap-3 text-xs font-semibold"><span className="text-cyan-300">Question {index+1} of 10</span><span className="text-slate-400">{answered} answered</span></div>
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-cyan-300 transition-all" style={{width:`${(answered/10)*100}%`}}/></div>
    {question.topic&&<p className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{question.topic}</p>}
    <h2 className="mt-2 text-lg font-semibold leading-8 text-white">{question.question_text}</h2>
    <div className="mt-5 space-y-2">{answerKeys.map(k=><button key={k} type="button"
      aria-pressed={answers[question.id]===k} onClick={()=>setAnswers(prev=>({...prev,[question.id]:k}))}
      className={`flex min-h-14 w-full items-start gap-3 rounded-xl border p-3 text-left text-sm leading-6 transition-colors ${answers[question.id]===k?"border-cyan-300 bg-cyan-400/15 text-white":"border-slate-700 bg-[#091625] text-slate-200 hover:border-cyan-400/50"}`}>
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold uppercase ${answers[question.id]===k?"bg-cyan-300 text-slate-950":"bg-slate-800 text-cyan-200"}`}>{k}</span>
      <span className="min-w-0 flex-1">{optionValue(question,k)}</span>
      {answers[question.id]===k&&<Check size={16} className="mt-1 shrink-0 text-cyan-300"/>}
     </button>)}</div>
    <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-slate-700 pt-4">
     <button type="button" disabled={index===0} onClick={()=>setIndex(i=>Math.max(0,i-1))}
      className="min-h-11 rounded-xl border border-slate-600 px-4 text-sm font-semibold disabled:opacity-30">Previous</button>
     {index<9?<button type="button" onClick={()=>setIndex(i=>Math.min(9,i+1))} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950">Next question <ArrowRight size={16}/></button>:
      <button type="button" onClick={()=>setConfirm(true)} disabled={grading} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950"><Send size={16}/> Check my answers</button>}
    </div>
    <div className="mt-5 grid grid-cols-10 gap-1.5" aria-label="Jump to a question">
      {quiz.questions.map((q,i)=><button key={q.id} type="button" onClick={()=>setIndex(i)} aria-label={`Question ${i+1}, ${answers[q.id]?"answered":"unanswered"}`}
        className={`min-h-9 rounded-md border text-[11px] font-bold ${index===i?"border-cyan-300 bg-cyan-300 text-slate-950":answers[q.id]?"border-cyan-400/30 bg-cyan-400/10 text-cyan-200":"border-slate-700 text-slate-400"}`}>{i+1}</button>)}
    </div>
    <button type="button" onClick={()=>setConfirm(true)} disabled={grading} className="mt-5 min-h-11 w-full rounded-xl border border-cyan-400/35 text-sm font-bold text-cyan-200 hover:bg-cyan-400/10">
      {grading?"Checking answers...":"Finish quick practice"}
    </button>
    {confirm&&<div role="alertdialog" aria-modal="true" aria-label="Confirm quick practice submission" className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 p-3">
      <div className="w-full max-w-sm rounded-2xl border border-cyan-400/30 bg-[#0c2032] p-5 shadow-2xl">
       <h3 className="text-lg font-bold">Finish this sprint?</h3>
       <p className="mt-2 text-sm leading-6 text-slate-300">You answered {answered} of 10 questions. Unanswered items will count as unanswered. Your result is shown immediately and isn't saved to your profile.</p>
       <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={()=>setConfirm(false)} className="min-h-11 rounded-xl border border-slate-600 px-3 text-sm font-semibold">Keep practicing</button>
        <button type="button" onClick={()=>void submit()} className="min-h-11 rounded-xl bg-cyan-300 px-3 text-sm font-bold text-slate-950">Submit answers</button>
       </div>
      </div>
     </div>}
   </section>}
   {quiz&&grade&&<section className="mt-5 space-y-4">
    <div className="rounded-2xl border border-emerald-400/25 bg-[#102438] p-5">
      <CheckCircle2 className="text-emerald-300" size={26}/>
      <h2 className="mt-2 text-2xl font-extrabold">You scored {grade.correct} / {grade.total}</h2>
      <p className="mt-2 text-sm text-slate-300">{grade.percentage}% correct · This is a practice sprint, not an official exam record.</p>
      <div className="mt-4 flex flex-wrap gap-2">
       <button type="button" onClick={()=>setRefresh(n=>n+1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950"><RotateCcw size={16}/> New shuffled sprint</button>
       <Link href="/curriculum" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-600 px-4 text-sm font-semibold">Other courses <ArrowRight size={16}/></Link>
      </div>
    </div>
    <h3 className="text-base font-bold">Review your answers</h3>
    {grade.results.map((r,i)=>{
     const q=quiz.questions.find(x=>x.id===r.id)
     return <article key={r.id} className="rounded-xl border border-slate-700 bg-[#0e2030] p-4">
      <p className="text-xs font-semibold text-cyan-300">Question {i+1} {r.isCorrect?"· Correct":"· Review"}</p>
      <p className="mt-2 text-sm font-semibold leading-6 text-white">{q?.question_text}</p>
      <p className="mt-2 text-xs text-slate-300">Your answer: {r.selected?`${r.selected.toUpperCase()}. ${q?optionValue(q,r.selected):""}`:"Not answered"}</p>
      <p className="mt-1 text-xs font-semibold text-emerald-300">Correct: {r.correct.toUpperCase()}. {q?optionValue(q,r.correct):""}</p>
      {r.explanation&&<p className="mt-2 border-t border-slate-700 pt-2 text-xs leading-6 text-slate-400">{r.explanation}</p>}
     </article>
    })}
   </section>}
   <p className="mt-6 flex items-start gap-2 text-xs leading-5 text-slate-400"><ShieldCheck className="mt-0.5 shrink-0" size={16}/> Question text comes from existing published TobixFuoye banks. Report incorrect answers through <Link href="/review-support" className="text-cyan-300 underline">Review & Support</Link>.</p>
  </div>
 </main>
}
