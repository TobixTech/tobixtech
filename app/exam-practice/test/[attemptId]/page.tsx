"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { shuffleQuestionsForAttempt } from "@/lib/cbt/attempt-order"
import { EmailGateModal } from "@/components/email-gate-modal"

type Option = { id: string; label: string; text: string }
type Question = { id: string; question_text: string; topic: string | null; options: Option[] }
type SavedAnswer = { question_id: string; option_id: string }
type AttemptState = {
  attempt_id: string; exam_set_id: string; attempt_mode: "practice" | "exam"
  attempt_status: "in_progress" | "submitted"; started_at: string; ends_at: string | null
  total_questions: number; answers: SavedAnswer[]
}
type Feedback = { is_correct?: boolean; explanation?: string | null }
type QueuedAnswer = SavedAnswer & { updated_at: number }
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const queueKey = (id: string) => `tobix-cbt-pending:${id}`
const positionKey = (id: string) => `tobix-cbt-position:${id}`
function readQueue(id: string): QueuedAnswer[] {
  try {
    const raw = window.localStorage.getItem(queueKey(id))
    const value: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(value)) return []
    return value.filter((x): x is QueuedAnswer => !!x && typeof x === "object" &&
      typeof x.question_id === "string" && typeof x.option_id === "string" &&
      typeof x.updated_at === "number")
  } catch { return [] }
}
function formatClock(total: number) {
  const seconds = Math.max(0, Math.floor(total))
  return `${Math.floor(seconds / 60).toString().padStart(2,"0")}:${(seconds % 60).toString().padStart(2,"0")}`
}

export default function CbtTestPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId
  const router = useRouter()
  const [state,setState] = useState<AttemptState | null>(null)
  const [questions,setQuestions] = useState<Question[]>([])
  const [answers,setAnswers] = useState<Record<string,string>>({})
  const [feedback,setFeedback] = useState<Record<string,Feedback>>({})
  const [index,setIndex] = useState(0)
  const [pending,setPending] = useState(0)
  const [busy,setBusy] = useState(false)
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState("")
  const [secondsLeft,setSecondsLeft] = useState<number | null>(null)
  const [online,setOnline] = useState(true)
  const [canSubmit,setCanSubmit] = useState(false)
  const [confirmSubmit,setConfirmSubmit] = useState(false)
  const [showStudentModal,setShowStudentModal] = useState(false)
  const answersRef = useRef<Record<string,string>>({})
  const stateRef = useRef<AttemptState | null>(null)
  const flushLock = useRef(false)
  const lastServerSync = useRef(0)
  const dbRef = useRef(createClient())

  const putAnswers = useCallback((next: Record<string,string>) => {
    answersRef.current = next
    setAnswers(next)
  }, [])

  const flush = useCallback(async (): Promise<boolean> => {
    if (!uuid.test(attemptId) || flushLock.current) return false
    flushLock.current = true
    const db = dbRef.current
    try {
      // Always reread storage, so choices made before a network failure survive reload.
      const items = readQueue(attemptId).sort((a,b)=>a.updated_at-b.updated_at)
      for (const item of items) {
        const { data, error: saveError } = await db.rpc("cbt_save_answer", {
          p_attempt_id:attemptId,p_question_id:item.question_id,p_option_id:item.option_id,
        })
        if (saveError) {
          setError("Some answers are waiting to sync. Keep this tab open or return when connected.")
          return false
        }
        if (stateRef.current?.attempt_mode === "practice" && data && typeof data === "object") {
          const result = data as Feedback
          setFeedback(prev=>({...prev,[item.question_id]:{
            is_correct:result.is_correct,explanation:result.explanation,
          }}))
        }
        // Do not delete a newer answer saved while this request was running.
        const remaining = readQueue(attemptId).filter(next =>
          next.question_id !== item.question_id || next.updated_at !== item.updated_at)
        window.localStorage.setItem(queueKey(attemptId),JSON.stringify(remaining))
        setPending(remaining.length)
      }
      setError("")
      lastServerSync.current = Date.now()
      return true
    } finally { flushLock.current = false }
  },[attemptId])

  useEffect(()=>{
    let active = true
    const db = dbRef.current
    async function load() {
      setLoading(true)
      if (!uuid.test(attemptId)) {setError("Invalid attempt link.");setLoading(false);return}
      const { data: { user } } = await db.auth.getUser()
      if (!active) return
      if (!user) {setError("Sign in before opening your test. Your existing attempts will remain saved.");setLoading(false);return}
      const { data: attempt, error: stateError } = await db.rpc("cbt_get_attempt_state",{p_attempt_id:attemptId})
      if (!active) return
      if (stateError || !attempt) {setError("Unable to load this attempt. Check your connection and try again.");setLoading(false);return}
      const current = attempt as AttemptState
      if (current.attempt_status === "submitted") {
        router.replace(`/exam-practice/result/${attemptId}`)
        return
      }
      const { data: questionRows, error: questionError } = await db.rpc("cbt_get_attempt_questions",{p_attempt_id:attemptId})
      if (!active) return
      if (questionError || !Array.isArray(questionRows)) {
        setError("Could not load questions. If the timer expired, submit from a connected device.");setLoading(false);return
      }
      const list = questionRows as Question[]
      stateRef.current=current
      setState(current)
      setQuestions(shuffleQuestionsForAttempt(list,attemptId))
      // Restore the same question position when a student refreshes mid-test.
      try {
        const savedRaw=window.localStorage.getItem(positionKey(attemptId))
        const saved=savedRaw===null?0:Number(savedRaw)
        setIndex(Number.isInteger(saved) && saved>=0 ? Math.min(saved,Math.max(0,list.length-1)) : 0)
      } catch { setIndex(0) }
      const saved: Record<string,string>={}
      for(const a of current.answers ?? []) saved[a.question_id]=a.option_id
      const queue = readQueue(attemptId)
      for(const a of queue) saved[a.question_id]=a.option_id
      putAnswers(saved)
      setPending(queue.length)
      setOnline(navigator.onLine)
      setLoading(false)
      void flush()
    }
    void load()
    return ()=>{active=false}
  },[attemptId,flush,putAnswers,router])

  useEffect(()=>{
    const onConnection = () => {setOnline(navigator.onLine);if(navigator.onLine) void flush()}
    window.addEventListener("online",onConnection)
    window.addEventListener("offline",onConnection)
    const interval = window.setInterval(()=>{ if (navigator.onLine && readQueue(attemptId).length) void flush() },4000)
    return ()=>{window.removeEventListener("online",onConnection);window.removeEventListener("offline",onConnection);window.clearInterval(interval)}
  },[flush,attemptId])

  useEffect(()=>{
    if (!state?.ends_at) {setSecondsLeft(null);return}
    const tick=()=>setSecondsLeft(Math.max(0,Math.ceil((new Date(state.ends_at!).getTime()-Date.now())/1000)))
    tick()
    const interval=window.setInterval(tick,1000)
    return ()=>window.clearInterval(interval)
  },[state?.ends_at])

  useEffect(()=>{
    if(!questions.length || !uuid.test(attemptId)) return
    try { window.localStorage.setItem(positionKey(attemptId),String(index)) } catch {}
  },[attemptId,index,questions.length])

  const select = (questionId: string, optionId: string) => {
    if (busy || secondsLeft === 0 || state?.attempt_status !== "in_progress") return
    if(state?.attempt_mode==="practice" && feedback[questionId]) return
    putAnswers({...answersRef.current,[questionId]:optionId})
    const queue=readQueue(attemptId).filter(item=>item.question_id!==questionId)
    queue.push({question_id:questionId,option_id:optionId,updated_at:Date.now()})
    window.localStorage.setItem(queueKey(attemptId),JSON.stringify(queue))
    setPending(queue.length)
    setCanSubmit(false)
    if(navigator.onLine) void flush()
  }

  const submit = async () => {
    if(busy) return
    setBusy(true)
    setError("")
    try {
      // Do not submit while unsynced answers exist. The server is the only scorer.
      if(readQueue(attemptId).length && !(await flush())) {
        setError("Your answers are not synced yet. Reconnect before submitting.")
        return
      }
      if(readQueue(attemptId).length) {
        setError("Please retry after your latest answer finishes saving.")
        return
      }
      const { error: submitError } = await dbRef.current.rpc("cbt_submit_attempt",{p_attempt_id:attemptId})
      if(submitError) {setError("Unable to submit. Check your connection and retry.");return}
      window.localStorage.removeItem(queueKey(attemptId))
      window.localStorage.removeItem(positionKey(attemptId))
      router.replace(`/exam-practice/result/${attemptId}`)
    } finally {setBusy(false)}
  }

  const current=questions[index]
  const answeredCount=Object.keys(answers).filter(key=>questions.some(q=>q.id===key)).length
  const expired=state?.ends_at ? secondsLeft===0 : false

  return <main className="mx-auto min-h-screen max-w-4xl bg-white px-4 pb-28 pt-5 text-slate-900 lg:pt-28 sm:px-7">
    <header className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-800">TobixFuoye Study</p>
        <h1 className="mt-1 text-xl font-bold">CBT test</h1>
        <p className="mt-1 text-xs text-slate-500">Questions shuffled per attempt. Refreshing keeps your order.</p>
      </div>
      {secondsLeft!==null && <div className={`rounded-lg px-3 py-2 text-lg font-bold tabular-nums ${secondsLeft<60?"bg-amber-100 text-amber-900":"bg-slate-100"}`}
        aria-label="Time remaining" role="timer">{formatClock(secondsLeft)}</div>}
      {secondsLeft===null && <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm">Untimed practice</span>}
    </header>

    {loading && <p className="py-12 text-center text-slate-600" role="status">Loading your saved test…</p>}
    {error && <div role="alert" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">{error}</div>}
    {!loading && !state && <div className="mt-5 rounded-xl border border-slate-200 p-5 text-sm text-slate-700">
      <p>The account-based CBT requires its own authenticated session. The confidential admin login is not a student sign-in page.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={()=>setShowStudentModal(true)}
          className="min-h-11 rounded-lg border border-cyan-700 px-4 font-semibold text-cyan-900">Connect student profile</button>
        <Link href="/exam-practice#exam-library" className="inline-flex min-h-11 items-center rounded-lg bg-cyan-800 px-4 font-semibold text-white">
          Return to classic practice
        </Link>
      </div>
      <p className="mt-3 text-xs text-slate-500">The student profile works with classic exams; it does not automatically authenticate this new CBT session.</p>
    </div>}

    {state && current && <>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
        <span>Question {index+1} of {questions.length}</span>
        <span aria-live="polite">{answeredCount} answered · {pending} pending sync · {online?"Online":"Offline"}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-cyan-700" style={{width:`${questions.length ? answeredCount/questions.length*100 : 0}%`}} /></div>
      <section className="mt-6 rounded-xl border border-slate-200 p-5 sm:p-7">
        {current.topic && <p className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">{current.topic}</p>}
        <h2 className="text-lg font-semibold leading-relaxed">{current.question_text}</h2>
        <fieldset className="mt-6 space-y-3" disabled={busy || expired || !!feedback[current.id]}>
          <legend className="sr-only">Select an answer</legend>
          {current.options?.map(option=><label key={option.id} className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${answers[current.id]===option.id?"border-cyan-700 bg-cyan-50":"border-slate-200 hover:bg-slate-50"}`}>
            <input type="radio" name={current.id} checked={answers[current.id]===option.id} onChange={()=>select(current.id,option.id)}
              className="mt-1 accent-cyan-700" />
            <span className="font-medium uppercase">{option.label}.</span><span>{option.text}</span>
          </label>)}
        </fieldset>
        {state.attempt_mode==="practice" && feedback[current.id] && <div className="mt-5 rounded-lg border border-slate-200 p-3" role="status">
          <p className={feedback[current.id].is_correct?"font-semibold text-green-700":"font-semibold text-red-700"}>
            {feedback[current.id].is_correct?"Correct answer saved":"Answer saved: incorrect"}
          </p>
          {feedback[current.id].explanation && <p className="mt-1 text-sm text-slate-700">{feedback[current.id].explanation}</p>}
        </div>}
      </section>
      <nav aria-label="Question navigation" className="mt-6 flex flex-wrap justify-between gap-3">
        <button className="min-h-11 rounded-lg border border-slate-300 px-5 disabled:opacity-40" disabled={index===0}
          onClick={()=>setIndex(v=>Math.max(0,v-1))}>Previous</button>
        <button className="min-h-11 rounded-lg bg-cyan-800 px-6 font-semibold text-white disabled:opacity-40"
          disabled={index===questions.length-1} onClick={()=>setIndex(v=>Math.min(questions.length-1,v+1))}>Next</button>
      </nav>
      <div className="mt-8 grid grid-cols-6 gap-2 sm:grid-cols-10" aria-label="Jump to question">
        {questions.map((question,i)=><button key={question.id} onClick={()=>setIndex(i)}
          aria-label={`Question ${i+1}${answers[question.id]?", answered":""}`} aria-current={i===index?"step":undefined}
          className={`min-h-11 rounded-lg border text-sm font-semibold ${i===index?"border-cyan-800 ring-2 ring-cyan-300":answers[question.id]?"border-cyan-700 bg-cyan-50":"border-slate-200"}`}>{i+1}</button>)}
      </div>
      <footer className="mt-8 border-t border-slate-200 pt-5">
        {expired && <p className="mb-3 text-sm text-amber-800">Time is up. Submit to finalize the answers saved on the server.</p>}
        {!canSubmit && !expired && <button className="min-h-11 rounded-lg border border-slate-300 px-5"
          onClick={()=>setCanSubmit(true)}>Finish test</button>}
        {(canSubmit || expired) && <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm">{questions.length-answeredCount} unanswered. Submit your test?</p>
          <button disabled={busy || pending>0 || !online} onClick={()=>setConfirmSubmit(true)}
            className="min-h-11 rounded-lg bg-slate-900 px-6 font-semibold text-white disabled:opacity-40">
            {busy?"Submitting…":"Submit test"}
          </button>
          {!expired && <button className="min-h-11 px-3 text-sm underline" onClick={()=>setCanSubmit(false)}>Keep answering</button>}
        </div>}
      </footer>
    </>}
    {showStudentModal && <EmailGateModal context="exam" onComplete={()=>{
      setShowStudentModal(false)
      setError("Student profile connected. Return to classic practice; account-based CBT still needs separate authentication.")
    }}/>}
    {confirmSubmit && state && !busy && <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onMouseDown={event=>{if(event.currentTarget===event.target)setConfirmSubmit(false)}}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="cbt-confirm-title" aria-describedby="cbt-confirm-detail"
        onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();setConfirmSubmit(false)}}}
        className="w-full max-w-md rounded-2xl border border-cyan-200/30 bg-white p-6 text-slate-900 shadow-2xl sm:p-8">
        <h2 id="cbt-confirm-title" className="text-2xl font-bold">Submit your test?</h2>
        <p id="cbt-confirm-detail" className="mt-3 text-sm leading-6 text-slate-600">
          You answered <strong>{answeredCount} of {questions.length}</strong> questions.
          {questions.length>answeredCount && <> <strong className="text-amber-800">{questions.length-answeredCount} unanswered</strong> will remain unanswered.</>}
          {" "}You cannot change your answers after submission.
        </p>
        {expired && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Time has ended. Only server-saved answers will count.</p>}
        {(pending>0 || !online) && <p className="mt-3 text-sm text-amber-900">You have unsynced answers. Reconnect before submitting.</p>}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
          <button type="button" autoFocus onClick={()=>setConfirmSubmit(false)}
            className="min-h-12 flex-1 rounded-xl border border-slate-300 px-4 font-semibold">Keep answering</button>
          <button type="button" disabled={busy || pending>0 || !online}
            onClick={()=>{setConfirmSubmit(false);void submit()}}
            className="min-h-12 flex-1 rounded-xl bg-cyan-800 px-4 font-bold text-white disabled:opacity-40">Yes, submit</button>
        </div>
      </section>
    </div>}
  </main>
}
