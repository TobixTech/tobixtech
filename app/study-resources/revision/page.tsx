"use client"

import Link from "next/link"
import {useEffect,useState} from "react"
import {getDeviceId,getLocalEmail} from "@/lib/user-profile"

type Question={id:string;question_text:string;option_a:string;option_b:string;option_c:string;option_d:string;topic:string|null}
type Feedback={correct:boolean;correct_option:string;explanation:string|null;due_at:string}
export default function SmartRevisionPage(){
  const [questions,setQuestions]=useState<Question[]>([])
  const [index,setIndex]=useState(0)
  const [selected,setSelected]=useState("")
  const [feedback,setFeedback]=useState<Feedback|null>(null)
  const [loading,setLoading]=useState(true)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState("")
  const [completed,setCompleted]=useState(0)
  const [identity,setIdentity]=useState<{email:string;deviceId:string}|null>(null)
  useEffect(()=>{
    const email=getLocalEmail()
    if(!email){setError("Connect your student profile from Study Resources first.");setLoading(false);return}
    const profile={email,deviceId:getDeviceId()}
    setIdentity(profile)
    fetch("/api/exam-practice/revision",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(profile)})
      .then(async r=>{const b=await r.json();if(!r.ok)throw Error(b.error||"Unable to load revision");setQuestions(b.questions||[])})
      .catch(e=>setError(e instanceof Error?e.message:"Unable to load revision"))
      .finally(()=>setLoading(false))
  },[])
  const current=questions[index]
  async function check(){
    if(!current||!selected||!identity||saving||feedback)return
    setSaving(true);setError("")
    try{
      const response=await fetch("/api/exam-practice/revision",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...identity,questionId:current.id,choice:selected})})
      const data=await response.json()
      if(!response.ok)throw Error(data.error||"Could not save revision")
      setFeedback(data)
      setCompleted(v=>v+1)
    }catch(e){setError(e instanceof Error?e.message:"Could not save revision")}
    finally{setSaving(false)}
  }
  function next(){setIndex(v=>v+1);setSelected("");setFeedback(null)}
  return <main className="min-h-screen bg-[#061322] px-4 py-8 text-white sm:py-12">
    <div className="mx-auto max-w-2xl">
      <Link href="/study-resources" className="text-sm font-semibold text-cyan-300">← Study Resources</Link>
      <div className="mt-6 rounded-3xl border border-cyan-500/20 bg-[#0d2438] p-5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">TobixFuoye · Study Resources · Smart Revision</p>
        <h1 className="mt-2 text-2xl font-bold">Practise what you missed</h1>
        <p className="mt-2 text-sm leading-6 text-slate-300">Questions you previously answered incorrectly return for a fresh attempt. Solutions stay hidden until you answer.</p>
        {error&&<p role="alert" className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
        {loading?<p className="mt-8 text-slate-300">Preparing your revision questions…</p>:!current?<div className="mt-8 rounded-2xl border border-slate-700 bg-[#071a2b] p-6 text-center">
          <h2 className="text-xl font-semibold">{completed?"Revision complete!":"You're all caught up"}</h2>
          <p className="mt-2 text-sm text-slate-300">{completed?"You reviewed "+completed+" question(s). We'll bring them back on their scheduled review dates.":"Finish a mock exam first. Incorrect answers will appear here for revision."}</p>
          <Link href="/exam-practice" className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-cyan-300 px-5 font-bold text-slate-950">Browse mock exams</Link>
        </div>:<div className="mt-7">
          <div className="flex justify-between gap-2 text-xs text-slate-400"><span>Question {index+1} of {questions.length}</span><span>{current.topic||"General revision"}</span></div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-700"><div className="h-full bg-cyan-300" style={{width:((index+1)/questions.length*100)+"%"}}/></div>
          <h2 className="mt-7 whitespace-pre-wrap text-lg font-semibold leading-8">{current.question_text}</h2>
          <div className="mt-5 grid gap-3">{(["a","b","c","d"] as const).map(key=><button key={key} type="button" disabled={!!feedback} aria-pressed={selected===key} onClick={()=>setSelected(key)}
            className={"min-h-14 rounded-xl border px-4 py-3 text-left text-sm leading-6 "+(selected===key?"border-cyan-300 bg-cyan-400/15":"border-slate-600 bg-[#081a2a]")+" disabled:cursor-default"}><span className="mr-3 font-bold uppercase text-cyan-300">{key}.</span>{current[("option_"+key) as keyof Question]}</button>)}</div>
          {feedback?<div className="mt-5 rounded-xl border border-slate-600 bg-[#071a2b] p-4">
            <p className={"font-semibold "+(feedback.correct?"text-emerald-300":"text-amber-300")}>{feedback.correct?"Correct. Nice work!":"Not quite. Here's how to solve it."}</p>
            <p className="mt-2 text-sm">Correct answer: <strong>{feedback.correct_option.toUpperCase()}</strong></p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{feedback.explanation||"Revisit the topic notes and try a similar question."}</p>
            <p className="mt-3 text-xs text-slate-400">Next review: {new Date(feedback.due_at).toLocaleDateString()}</p>
            <button type="button" onClick={next} className="mt-4 min-h-12 w-full rounded-xl bg-cyan-300 px-4 font-bold text-slate-950">{index+1===questions.length?"Finish revision":"Next question"}</button>
          </div>:<button type="button" disabled={!selected||saving} onClick={check} className="mt-5 min-h-12 w-full rounded-xl bg-cyan-300 px-4 font-bold text-slate-950 disabled:opacity-50">{saving?"Checking…":"Check my answer"}</button>}
        </div>}
      </div>
    </div>
  </main>
}
