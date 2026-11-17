"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"

type SavedQuestion = {
  question_id:string
  question_text:string
  topic:string|null
  exam_set_id:string
  exam_title:string
  course_id:string
  created_at:string
}

export default function BookmarksPage() {
  const [items,setItems]=useState<SavedQuestion[]>([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState("")
  const [removing,setRemoving]=useState<string|null>(null)
  const db=useState(()=>createClient())[0]
  const load=useCallback(async()=>{
    setLoading(true);setError("")
    const {data:{user}}=await db.auth.getUser()
    if(!user){setError("Please sign in to see saved questions.");setLoading(false);return}
    const {data,error:loadError}=await db.rpc("cbt_get_bookmarks")
    if(loadError || !Array.isArray(data)) setError("Unable to load saved questions. Check that the student-library migration is installed.")
    else setItems(data as SavedQuestion[])
    setLoading(false)
  },[db])
  useEffect(()=>{void load()},[load])

  async function remove(id:string){
    if(removing)return
    setRemoving(id)
    const {data,error:removeError}=await db.rpc("cbt_toggle_bookmark",{p_question_id:id})
    if(removeError || data?.bookmarked!==false) setError("Could not remove bookmark. Try again.")
    else {setItems(previous=>previous.filter(item=>item.question_id!==id));setError("")}
    setRemoving(null)
  }

  return <main className="mx-auto min-h-screen max-w-3xl px-4 pb-28 pt-8 text-slate-900 lg:pt-28">
    <Link href="/exam-practice" className="text-sm font-semibold text-cyan-800 underline">Back to Study</Link>
    <h1 className="mt-6 text-2xl font-bold">Saved questions</h1>
    <p className="mt-2 text-sm leading-6 text-slate-600">
      Questions you've bookmarked for revision. Correct answers are only shown after finishing a test.
    </p>
    {loading && <p className="mt-8 text-slate-600" role="status">Loading saved questions…</p>}
    {error && <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">{error}</p>}
    {!loading && !error && items.length===0 && <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
      <p className="font-semibold">No bookmarks yet</p>
      <p className="mt-2 text-sm text-slate-600">After finishing a CBT, open your answer review and save questions you'd like to revisit.</p>
      <Link href="/exam-practice" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-cyan-800 px-5 font-semibold text-white">Explore courses</Link>
    </div>}
    <div className="mt-6 space-y-3">
      {items.map((item,i)=><article key={item.question_id} className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase text-cyan-800">{item.topic || item.exam_title}</p>
        <h2 className="mt-2 font-semibold leading-relaxed">{i+1}. {item.question_text}</h2>
        <p className="mt-2 text-xs text-slate-600">{item.exam_title}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href={`/exam-practice/course/${item.course_id}`}
            className="inline-flex min-h-11 items-center rounded-lg bg-cyan-800 px-4 text-sm font-semibold text-white">Review this course</Link>
          <button disabled={removing===item.question_id} onClick={()=>void remove(item.question_id)}
            className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-medium disabled:opacity-50">
            {removing===item.question_id?"Removing…":"Remove bookmark"}
          </button>
        </div>
      </article>)}
    </div>
  </main>
}
