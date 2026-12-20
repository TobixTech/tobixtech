"use client"

import {usePathname} from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, BookOpen, Clock3, GraduationCap, Layers3, Trash2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import {
  getSavedExams,getSavedReviewQuestions,toggleSavedExam,toggleSavedReviewQuestion,
  type SavedExam,type SavedReviewQuestion,
} from "@/lib/cbt/legacy-library"

type CloudQuestion={
  question_id:string;question_text:string;topic:string|null
  exam_title:string;course_id:string
}
type Tab="exams"|"questions"

export default function SavedStudyPage(){
  const app=usePathname()==="/uni/cbt/bookmarks"
  const [tab,setTab]=useState<Tab>("exams")
  const [exams,setExams]=useState<SavedExam[]>([])
  const [questions,setQuestions]=useState<SavedReviewQuestion[]>([])
  const [cloud,setCloud]=useState<CloudQuestion[]>([])
  const [cloudAvailable,setCloudAvailable]=useState(false)
  const [saving,setSaving]=useState("")
  const [error,setError]=useState("")
  const client=useState(()=>createClient())[0]

  const sync=useCallback(()=>{
    setExams(getSavedExams())
    setQuestions(getSavedReviewQuestions())
  },[])
  useEffect(()=>{
    sync()
    window.addEventListener("storage",sync)
    window.addEventListener("tobix-study-saved",sync)
    return()=>{
      window.removeEventListener("storage",sync)
      window.removeEventListener("tobix-study-saved",sync)
    }
  },[sync])

  useEffect(()=>{
    let active=true
    async function getCloud(){
      try{
        const {data:{user}}=await client.auth.getUser()
        if(!active || !user)return
        const {data,error:rpcError}=await client.rpc("cbt_get_bookmarks")
        if(!active)return
        if(!rpcError && Array.isArray(data)){
          setCloud(data as CloudQuestion[])
          setCloudAvailable(true)
        }
        // When the new CBT migration is not installed, keep the local library
        // usable. Never claim those bookmarks are cloud-synced.
      }catch{/* local saved exams and reviews still work */}
    }
    void getCloud()
    return()=>{active=false}
  },[client])

  async function removeCloud(id:string){
    if(saving)return
    setSaving(id)
    setError("")
    const {data,error:rpcError}=await client.rpc("cbt_toggle_bookmark",{p_question_id:id})
    if(rpcError || data?.bookmarked!==false)setError("Unable to remove that account bookmark. Try again.")
    else setCloud(items=>items.filter(q=>q.question_id!==id))
    setSaving("")
  }

  return <main className="min-h-screen bg-[#f5f7f9] px-4 pb-32 pt-8 text-slate-900 dark:bg-[#080e16] dark:text-white lg:pt-28 sm:px-6">
    <div className="mx-auto max-w-5xl">
      <a href={app?"/uni#cbt":"/exam-practice"} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-800 hover:underline dark:text-cyan-300"><ArrowLeft size={17}/> Back to Study</a>
      <header className="relative mt-4 overflow-hidden rounded-[1.7rem] bg-[#061b2b] px-6 py-9 text-white sm:px-10 sm:py-11">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl"/>
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold text-cyan-200"><GraduationCap size={16}/> Your revision library</p>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">Saved for later.</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">Keep your favourite exams and return to questions you want to practise again.</p>
        </div>
      </header>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Saved study items">
        <button type="button" aria-pressed={tab==="exams"} onClick={()=>setTab("exams")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold ${tab==="exams"?"border-cyan-700 bg-cyan-700 text-white":"border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"}`}>
          <BookOpen size={16}/> Saved exams <span className="opacity-70">{exams.length}</span>
        </button>
        <button type="button" aria-pressed={tab==="questions"} onClick={()=>setTab("questions")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold ${tab==="questions"?"border-cyan-700 bg-cyan-700 text-white":"border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"}`}>
          <Bookmark size={16}/> Saved questions <span className="opacity-70">{questions.length+cloud.length}</span>
        </button>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
        Classic exam saves are kept on this browser and can disappear if you clear site data or switch devices.
        {cloudAvailable?" Your signed-in CBT bookmarks can also appear below.":""}
      </p>
      {error&&<p role="alert" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}

      {tab==="exams" && <>
        {!exams.length && <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <Bookmark size={29} className="mx-auto text-cyan-700 dark:text-cyan-300"/>
          <h2 className="mt-4 text-lg font-bold">No saved exams yet</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">Tap the Save button on an exam card in Study to find it here.</p>
          <a href={app?"/uni#cbt":"/exam-practice#exam-library"} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-semibold text-white">Browse exams <ArrowRight size={16}/></a>
        </div>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {exams.map(item=><article key={item.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_42px_-32px_rgba(8,43,63,.4)] dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">{item.subject} · {item.level}</p>
            <h2 className="mt-3 text-lg font-bold">{item.title}</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{item.department}</p>
            <div className="mt-auto">
              <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="inline-flex items-center gap-1"><Layers3 size={15}/>{item.questionCount} questions</span>
                <span className="inline-flex items-center gap-1"><Clock3 size={15}/>{item.durationMinutes} minutes</span>
              </div>
              <div className="mt-4 flex gap-2">
                <a href={app?"/uni/cbt/"+encodeURIComponent(item.id):`/exam-practice/${item.id}`} className="flex min-h-12 flex-1 items-center justify-between rounded-xl bg-cyan-800 px-4 text-sm font-semibold text-white">Open exam <ArrowRight size={16}/></a>
                <button type="button" onClick={()=>{toggleSavedExam({...item});sync()}} aria-label={`Remove ${item.title} from saved exams`}
                  className="flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-slate-300 text-slate-600 hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:text-slate-300"><Trash2 size={18}/></button>
              </div>
            </div>
          </article>)}
        </div>
      </>}
      {tab==="questions"&&<>
        {!questions.length&&!cloud.length&&<div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <BookmarkCheck size={30} className="mx-auto text-cyan-700 dark:text-cyan-300"/>
          <h2 className="mt-4 text-lg font-bold">No questions saved yet</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">Finish a classic exam, then tap Save question beside anything you'd like to revise again.</p>
          <a href={app?"/uni#cbt":"/exam-practice"} className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-cyan-800 px-5 text-sm font-semibold text-white">Find practice exams</a>
        </div>}
        <div className="mt-6 space-y-4">
          {questions.map((item,index)=><article key={item.examId+item.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">Saved question {index+1} · {item.examTitle}</p>
              <button type="button" onClick={()=>{toggleSavedReviewQuestion({...item});sync()}}
                aria-label="Remove saved question" className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700"><Trash2 size={17}/></button>
            </div>
            <h2 className="mt-3 text-base font-semibold leading-7">{item.questionText}</h2>
            {item.topic&&<p className="mt-1 text-xs text-slate-500">Topic: {item.topic}</p>}
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {(["a","b","c","d"] as const).map(letter=><div key={letter}
                className={`rounded-lg border px-4 py-3 text-sm ${item.correctOption===letter?"border-emerald-400 bg-emerald-50 text-emerald-950 dark:bg-emerald-500/10 dark:text-emerald-200":item.selectedOption===letter?"border-red-300 bg-red-50 text-red-950 dark:bg-red-500/10 dark:text-red-200":"border-slate-200 dark:border-slate-700"}`}>
                <strong className="mr-2 uppercase">{letter}.</strong>{item.options[letter]}
                {item.correctOption===letter&&<span className="ml-2 text-xs font-bold">(Correct)</span>}
              </div>)}
            </div>
            {item.explanation&&<p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700 dark:bg-slate-800 dark:text-slate-300"><strong>Explanation: </strong>{item.explanation}</p>}
          </article>)}
          {cloud.map(item=><article key={item.question_id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">{item.exam_title} · Account bookmark</p>
            <h2 className="mt-3 text-base font-semibold leading-7">{item.question_text}</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={app?"/uni#cbt":`/exam-practice/course/${item.course_id}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-800 px-4 text-sm font-semibold text-white">{app?"Browse CBT":"Open course"} <ArrowRight size={15}/></a>
              <button disabled={saving===item.question_id} onClick={()=>void removeCloud(item.question_id)} className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold disabled:opacity-50 dark:border-slate-700">Remove bookmark</button>
            </div>
          </article>)}
        </div>
      </>}
    </div>
  </main>
}
