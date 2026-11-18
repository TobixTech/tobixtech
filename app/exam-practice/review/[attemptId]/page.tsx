"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { shuffleQuestionsForAttempt } from "@/lib/cbt/attempt-order"

type Option = { id: string; label: string; text: string }
type ReviewedQuestion = {
  question_id: string
  question_text: string
  explanation: string | null
  selected_option_id: string | null
  correct_option_id: string | null
  options: Option[]
}
type FeedbackFilter = "all" | "correct" | "wrong" | "unanswered"

function classification(question: ReviewedQuestion): "correct" | "wrong" | "unanswered" {
  if (!question.selected_option_id) return "unanswered"
  return question.selected_option_id === question.correct_option_id ? "correct" : "wrong"
}

export default function CbtReviewPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const [questions,setQuestions] = useState<ReviewedQuestion[]>([])
  const [bookmarked,setBookmarked] = useState<Record<string,boolean>>({})
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState("")
  const [filter,setFilter] = useState<FeedbackFilter>("all")
  const [savingId,setSavingId] = useState<string|null>(null)
  const dbRef = useState(()=>createClient())[0]

  const load = useCallback(async()=>{
    setLoading(true)
    setError("")
    const {data:{user},error:authError}=await dbRef.auth.getUser()
    if(authError || !user) {setError("Sign in to review your submitted test.");setLoading(false);return}
    const {data,error:reviewError}=await dbRef.rpc("cbt_get_attempt_review",{p_attempt_id:attemptId})
    if(reviewError || !Array.isArray(data)) {
      setError("Review unavailable. Check that this attempt belongs to you and has been submitted.")
      setLoading(false)
      return
    }
    setQuestions(shuffleQuestionsForAttempt((data as ReviewedQuestion[]).map(q=>({...q,id:q.question_id})),attemptId))
    // Bookmarks are not necessary to view an attempt; failure to read them is nonfatal.
    const {data:rows}=await dbRef.from("cbt_bookmarks").select("question_id")
      .in("question_id",(data as ReviewedQuestion[]).map(q=>q.question_id).length
        ? (data as ReviewedQuestion[]).map(q=>q.question_id)
        : ["00000000-0000-0000-0000-000000000000"])
    const lookup: Record<string,boolean>={}
    for(const row of rows ?? []) lookup[row.question_id]=true
    setBookmarked(lookup)
    setLoading(false)
  },[attemptId,dbRef])

  useEffect(()=>{void load()},[load])

  const toggle = async (questionId:string)=>{
    if(savingId) return
    setSavingId(questionId)
    const {data,error:toggleError}=await dbRef.rpc("cbt_toggle_bookmark",{p_question_id:questionId})
    if(toggleError || typeof data?.bookmarked!=="boolean") {
      setError("Bookmark could not be updated. Please retry.")
    } else {
      setBookmarked(previous=>({...previous,[questionId]:data.bookmarked}))
      setError("")
    }
    setSavingId(null)
  }
  const visible = questions.filter(q=>filter==="all" || classification(q)===filter)
  const counts = {
    all:questions.length,
    correct:questions.filter(q=>classification(q)==="correct").length,
    wrong:questions.filter(q=>classification(q)==="wrong").length,
    unanswered:questions.filter(q=>classification(q)==="unanswered").length,
  }

  return <main className="mx-auto min-h-screen max-w-3xl bg-white px-4 pb-28 pt-8 text-slate-900 lg:pt-28 sm:px-7">
    <Link href={`/exam-practice/result/${attemptId}`} className="text-sm font-medium text-cyan-800 underline">Back to results</Link>
    <header className="mt-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-cyan-800">TobixFuoye Study</p>
      <h1 className="mt-2 text-2xl font-bold">Review your answers</h1>
      <p className="mt-2 text-sm text-slate-600">Compare your choice with the correct answer in the same shuffled order you saw during the test. Bookmark any question to revisit later.</p>
    </header>
    {loading && <p className="mt-10 text-slate-600" role="status">Loading your submitted answers…</p>}
    {error && <p role="alert" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}
    {!loading && questions.length>0 && <>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter answer review">
        {(["all","correct","wrong","unanswered"] as const).map(value=><button key={value}
          onClick={()=>setFilter(value)} aria-pressed={filter===value}
          className={`min-h-11 rounded-lg border px-4 text-sm font-medium capitalize ${filter===value?"border-cyan-800 bg-cyan-50 text-cyan-950":"border-slate-200 text-slate-700"}`}>
          {value} ({counts[value]})
        </button>)}
      </div>
      {visible.length===0 && <p className="mt-8 text-sm text-slate-600">No questions match this filter.</p>}
      <div className="mt-6 space-y-5">
        {visible.map(question=>{
          const status=classification(question)
          return <article key={question.question_id} className="rounded-xl border border-slate-200 p-4 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className={`rounded-md px-2 py-1 text-xs font-semibold capitalize ${status==="correct"?"bg-emerald-50 text-emerald-800":status==="wrong"?"bg-red-50 text-red-800":"bg-amber-50 text-amber-800"}`}>{status}</span>
              <button disabled={savingId===question.question_id} onClick={()=>void toggle(question.question_id)}
                aria-pressed={!!bookmarked[question.question_id]}
                className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-medium disabled:opacity-50">
                {bookmarked[question.question_id]?"★ Bookmarked":"☆ Bookmark"}
              </button>
            </div>
            <h2 className="text-base font-semibold leading-relaxed">{question.question_text}</h2>
            <ul className="mt-4 space-y-2">
              {question.options.map(option=>{
                const correct=option.id===question.correct_option_id
                const chosen=option.id===question.selected_option_id
                return <li key={option.id}
                  className={`rounded-lg border p-3 text-sm ${correct?"border-emerald-400 bg-emerald-50":chosen?"border-red-300 bg-red-50":"border-slate-200"}`}>
                  <span className="mr-2 font-semibold uppercase">{option.label}.</span>{option.text}
                  {correct && <span className="ml-2 font-semibold text-emerald-800">(Correct)</span>}
                  {chosen && <span className="ml-2 font-semibold text-slate-700">(Your choice)</span>}
                </li>
              })}
            </ul>
            {!question.selected_option_id && <p className="mt-3 text-sm font-medium text-amber-800">You did not answer this question.</p>}
            {question.explanation && <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm leading-relaxed">
              <p className="font-semibold">Explanation</p>
              <p className="mt-1 text-slate-700">{question.explanation}</p>
            </div>}
          </article>
        })}
      </div>
    </>}
    {!loading && !error && questions.length===0 && <p className="mt-8 text-slate-600">There are no review questions for this attempt.</p>}
  </main>
}
