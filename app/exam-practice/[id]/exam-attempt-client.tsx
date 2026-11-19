"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  FileQuestion,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react"
import { EmailGateModal } from "@/components/email-gate-modal"
import "./classic-cbt.css"
import { ensureProfile, getDeviceId, getLocalEmail } from "@/lib/user-profile"
import { clearClassicDraft, readClassicDraft, storeClassicDraft } from "@/lib/cbt/legacy-attempt-storage"
import { getSavedReviewQuestions, toggleSavedReviewQuestion } from "@/lib/cbt/legacy-library"
import { Bookmark, BookmarkCheck, WifiOff, Cloud, CloudOff } from "lucide-react"

type ProfileIdentity = { deviceId: string; email: string }

type Exam = {
  id: string
  title: string
  description: string | null
  school: string
  department: string
  level: string
  subject: string
  duration_minutes: number
  total_questions: number
}

type Question = {
  id: string
  question_text: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  topic: string | null
}

type Result = {
  correct_answers: number
  wrong_answers: number
  unanswered_questions: number
  total_questions: number
  percentage: number
  passed: boolean
  timed_out: boolean
  pass_mark: number
  time_used_seconds: number
  topics: Array<{ topic: string; total: number; correct: number; percentage: number }>
  answers: Array<{
    question_id: string
    selected_option: string | null
    correct_option: string
    is_correct: boolean
    explanation: string | null
  }>
}

function normalizeResult(value: unknown, questions: Question[]): Result | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const raw = value as Record<string, unknown>
  const numeric = (key: string, fallback = 0) => typeof raw[key] === "number" && Number.isFinite(raw[key]) ? raw[key] as number : fallback
  const answers = Array.isArray(raw.answers)
    ? raw.answers.filter((answer): answer is Result["answers"][number] => {
      if (!answer || typeof answer !== "object" || Array.isArray(answer)) return false
      const item = answer as Record<string, unknown>
      return typeof item.question_id === "string"
        && (item.selected_option === null || item.selected_option === undefined || ["a", "b", "c", "d"].includes(String(item.selected_option)))
        && ["a", "b", "c", "d"].includes(String(item.correct_option))
        && typeof item.is_correct === "boolean"
    }).map(answer => ({
      ...answer,
      selected_option: answer.selected_option ?? null,
      explanation: typeof answer.explanation === "string" ? answer.explanation : null,
    }))
    : []
  const answerByQuestion = new Map(answers.map(answer => [answer.question_id, answer]))
  const derivedTopics = new Map<string, { topic: string; total: number; correct: number; percentage: number }>()
  for (const question of questions) {
    const topicName = question.topic?.trim() || "General understanding"
    const topic = derivedTopics.get(topicName) ?? { topic: topicName, total: 0, correct: 0, percentage: 0 }
    topic.total += 1
    if (answerByQuestion.get(question.id)?.is_correct) topic.correct += 1
    derivedTopics.set(topicName, topic)
  }
  const topics = Array.isArray(raw.topics)
    ? raw.topics.filter((topic): topic is Result["topics"][number] => {
      if (!topic || typeof topic !== "object" || Array.isArray(topic)) return false
      const item = topic as Record<string, unknown>
      return typeof item.topic === "string"
        && typeof item.total === "number"
        && typeof item.correct === "number"
        && typeof item.percentage === "number"
    })
    : []
  const resolvedTopics = topics.length ? topics : [...derivedTopics.values()].map(topic => ({
    ...topic,
    percentage: topic.total ? Number(((topic.correct / topic.total) * 100).toFixed(2)) : 0,
  }))
  const percentage = numeric("percentage")
  const timedOut = raw.timed_out === true
  return {
    correct_answers: numeric("correct_answers"),
    wrong_answers: numeric("wrong_answers"),
    unanswered_questions: numeric("unanswered_questions"),
    total_questions: numeric("total_questions", questions.length),
    percentage,
    passed: typeof raw.passed === "boolean" ? raw.passed : percentage >= numeric("pass_mark", 50) && !timedOut,
    timed_out: timedOut,
    pass_mark: numeric("pass_mark", 50),
    time_used_seconds: numeric("time_used_seconds"),
    topics: resolvedTopics,
    answers,
  }
}

export default function ExamAttemptClient({
  exam,
  questions,
}: {
  exam: Exam
  questions: Question[]
}) {
  const [profileIdentity, setProfileIdentity] = useState<ProfileIdentity | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState("")
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [attemptId, setAttemptId] = useState("")
  const [answers, setAnswers] = useState<Record<string, "a" | "b" | "c" | "d">>({})
  const [activeIndex, setActiveIndex] = useState(0)
  const [questionOrder,setQuestionOrder]=useState<string[]>([])
  const [secondsLeft, setSecondsLeft] = useState(exam.duration_minutes * 60)
  const [starting, setStarting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState<Result | null>(null)
  const autoSubmitted = useRef(false)
  const [restoring, setRestoring] = useState(true)
  const [startedAt, setStartedAt] = useState("")
  const [serverOffset, setServerOffset] = useState(0)
  const [saveStatus, setSaveStatus] = useState<"idle"|"saving"|"saved"|"offline"|"expired">("idle")
  const [resumeNotice, setResumeNotice] = useState("")
  const [savedQuestionIds, setSavedQuestionIds] = useState<string[]>([])
  const answersRef = useRef(answers)
  const savedJson = useRef("{}")
  const savingPromise = useRef<Promise<boolean> | null>(null)
  useEffect(() => { answersRef.current = answers }, [answers])
  useEffect(() => { setSavedQuestionIds(getSavedReviewQuestions().filter(q => q.examId === exam.id).map(q => q.id)) }, [exam.id])

  // Keep a stable order for each *server* attempt, including refresh/resume.
  // Scoring and saved answers always use immutable question IDs, never indexes.
  // A new attempt gets a new Fisher-Yates order, with no answer-key exposure.
  useEffect(()=>{
    if(!attemptId){setQuestionOrder([]);return}
    const storageKey=`tbx-cbt-question-order:${exam.id}:${attemptId}`
    const validIds=new Set(questions.map(q=>q.id))
    try{
      const saved=JSON.parse(sessionStorage.getItem(storageKey)||"null") as unknown
      if(Array.isArray(saved)&&saved.length===questions.length&&
        saved.every(id=>typeof id==="string"&&validIds.has(id))&&new Set(saved).size===questions.length){
        setQuestionOrder(saved)
        return
      }
    }catch{}
    const ids=questions.map(q=>q.id)
    for(let i=ids.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[ids[i],ids[j]]=[ids[j],ids[i]]
    }
    try{sessionStorage.setItem(storageKey,JSON.stringify(ids))}catch{}
    setQuestionOrder(ids)
  },[attemptId,exam.id,questions])
  const orderedQuestions=useMemo(()=>{
    if(!questionOrder.length)return questions
    const lookup=new Map(questions.map(q=>[q.id,q]))
    const ordered=questionOrder.map(id=>lookup.get(id)).filter((q):q is Question=>Boolean(q))
    return ordered.length===questions.length?ordered:questions
  },[questions,questionOrder])

  const connectProfile = useCallback(async () => {
    setProfileLoading(true)
    setProfileError("")
    try {
      const email = getLocalEmail()
      if (!email) {
        setProfileIdentity(null)
        setShowProfileModal(true)
        return
      }
      const profile = await ensureProfile()
      if (!profile) throw new Error("Your student profile could not be connected. Please try again.")
      setProfileIdentity({ deviceId: getDeviceId(), email: email.trim().toLowerCase() })
      setShowProfileModal(false)
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Unable to connect your student profile.")
    } finally {
      setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    void connectProfile()
  }, [connectProfile])

  useEffect(() => {
    if (!profileIdentity) {
      if (!profileLoading) setRestoring(false)
      return
    }
    let active = true
    async function restore() {
      setRestoring(true)
      setError("")
      try {
        const identity = profileIdentity!
        const local = readClassicDraft(exam.id, identity.email, identity.deviceId)
        // History links may target a specific completed attempt.
        const requested = new URLSearchParams(window.location.search).get("attempt")
        const response = await fetch(`/api/exam-practice/${exam.id}/attempt/resume`, {
          method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
          body:JSON.stringify({...identity,attemptId:requested||local?.attemptId||""}),
        })
        const body = await response.json()
        if (!active) return
        if (!response.ok) throw new Error(body.error || "Unable to resume your exam")
        if (body.attempt) {
          const serverAnswers = (body.answers ?? {}) as Record<string, "a"|"b"|"c"|"d">
          const started = body.attempt.started_at as string
          const offset = typeof body.server_now === "string"
            ? new Date(body.server_now).getTime() - Date.now() : 0
          const remaining = new Date(started).getTime() + exam.duration_minutes*60_000 - (Date.now()+offset)
          const hasLocal = local?.attemptId === body.attempt.id
          // A local unsynced choice can be replayed only before the server deadline.
          const restored = hasLocal && remaining>0 ? {...serverAnswers,...local.answers} : serverAnswers
          setAnswers(restored)
          answersRef.current=restored
          savedJson.current=JSON.stringify(serverAnswers)
          setAttemptId(body.attempt.id)
          setStartedAt(started)
          setServerOffset(Number.isFinite(offset) ? offset : 0)
          setActiveIndex(hasLocal ? Math.min(Math.max(0,local.activeIndex),questions.length-1) : 0)
          setSaveStatus(JSON.stringify(restored)===savedJson.current ? "saved" : "saving")
          if (body.result) {
            const final = normalizeResult(body.result,questions)
            if(final)setResult(final)
          } else {
            setResumeNotice(remaining<=0
              ? "This exam's time has ended. Only answers saved before the deadline will count."
              : "We restored your previous attempt. Your timer has continued from when you first started.")
          }
        } else if (local) {
          // A draft belongs to an older or unavailable attempt. Do not fabricate its state.
          clearClassicDraft(exam.id)
        }
      } catch (restoreError) {
        if(active)setError(restoreError instanceof Error ? restoreError.message : "Unable to restore your exam")
      } finally {
        if(active)setRestoring(false)
      }
    }
    void restore()
    return ()=>{active=false}
  }, [profileIdentity,profileLoading,exam.id,exam.duration_minutes,questions])

  const flushAnswers = useCallback(async ():Promise<boolean> => {
    if (!profileIdentity || !attemptId || result || !startedAt) return false
    const snapshot = JSON.stringify(answersRef.current)
    if (snapshot===savedJson.current) { setSaveStatus("saved"); return true }
    if (savingPromise.current) return savingPromise.current
    const work = (async () => {
      if (!navigator.onLine) {setSaveStatus("offline");return false}
      setSaveStatus("saving")
      try {
        const response = await fetch(`/api/exam-practice/${exam.id}/attempt`,{
          method:"PUT",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({attemptId,answers:answersRef.current,...profileIdentity}),
        })
        const body=await response.json()
        if (!response.ok) {
          setSaveStatus(body.code==="EXPIRED"?"expired":"offline")
          return false
        }
        savedJson.current = snapshot
        setSaveStatus(JSON.stringify(answersRef.current)===snapshot?"saved":"saving")
        return true
      } catch {setSaveStatus("offline");return false}
    })()
    savingPromise.current=work
    try {return await work}
    finally {savingPromise.current=null}
  },[profileIdentity,attemptId,result,startedAt,exam.id])

  useEffect(()=>{
    // Opening an older completed result must not overwrite a different
    // in-progress attempt's device-local unsynced choices.
    if(!attemptId||!startedAt||!profileIdentity||result)return
    storeClassicDraft(exam.id,{
      attemptId,startedAt,email:profileIdentity.email,deviceId:profileIdentity.deviceId,
      answers,activeIndex,
    })
  },[exam.id,attemptId,startedAt,profileIdentity,answers,activeIndex,result])

  useEffect(()=>{
    if(!attemptId || result || restoring)return
    if(JSON.stringify(answers)===savedJson.current)return
    const id=window.setTimeout(()=>{void flushAnswers()},550)
    return ()=>window.clearTimeout(id)
  },[answers,attemptId,result,restoring,flushAnswers])

  useEffect(()=>{
    const retry=()=>{if(attemptId && !result && !restoring)void flushAnswers()}
    window.addEventListener("online",retry)
    const id=window.setInterval(retry,6000)
    return ()=>{window.removeEventListener("online",retry);window.clearInterval(id)}
  },[attemptId,result,restoring,flushAnswers])

  const submitAttempt = useCallback(async (id: string, submittedAnswers: Record<string, "a" | "b" | "c" | "d">) => {
    if (submitting || result) return
    setSubmitting(true)
    setError("")
    try {
      // Persist pending answers before final scoring. The server ignores late
      // client choices and uses its previously saved answers after expiry.
      if (secondsLeft > 0) await flushAnswers()
      const response = await fetch(`/api/exam-practice/${exam.id}/attempt`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: id, answers: submittedAnswers, ...profileIdentity }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || "Unable to submit exam")
      const normalizedResult = normalizeResult(body.result, questions)
      if (!normalizedResult) throw new Error("The server response did not contain an exam result. Your attempt may have been recorded; contact an administrator before starting another attempt.")
      setResult(normalizedResult)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit exam")
    } finally {
      setSubmitting(false)
    }
  }, [exam.id, profileIdentity, questions, result, submitting, secondsLeft, flushAnswers])

  useEffect(() => {
    if (!attemptId || !startedAt || result) return
    // Timer derives from the persisted server start time. Refresh cannot reset it.
    const tick=()=>{
      const deadline=new Date(startedAt).getTime()+exam.duration_minutes*60_000
      setSecondsLeft(Math.max(0,Math.ceil((deadline-Date.now()-serverOffset)/1000)))
    }
    tick()
    const timer=window.setInterval(tick,1000)
    return ()=>window.clearInterval(timer)
  }, [attemptId,startedAt,serverOffset,exam.duration_minutes,result])

  useEffect(() => {
    if (attemptId && secondsLeft === 0 && !result && !submitting && !autoSubmitted.current) {
      autoSubmitted.current = true
      void submitAttempt(attemptId, answers)
    }
  }, [attemptId, secondsLeft, answers, result, submitting, submitAttempt])

  async function startAttempt() {
    if (!profileIdentity) {
      setShowProfileModal(true)
      return
    }
    setStarting(true)
    setError("")
    try {
      const response = await fetch(`/api/exam-practice/${exam.id}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileIdentity),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || "Unable to start exam")
      const started=body.attempt.started_at as string
      const offset=typeof body.server_now==="string"?new Date(body.server_now).getTime()-Date.now():0
      setServerOffset(Number.isFinite(offset)?offset:0)
      setStartedAt(started)
      setAttemptId(body.attempt.id as string)
      setSecondsLeft(Math.max(0,Math.ceil((new Date(started).getTime()+exam.duration_minutes*60_000-Date.now()-offset)/1000)))
      autoSubmitted.current = false
      if(body.resumed){
        setResumeNotice("Your previous attempt is continuing. The timer has not restarted.")
        const saved=await fetch(`/api/exam-practice/${exam.id}/attempt/resume`,{
          method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
          body:JSON.stringify({...profileIdentity,attemptId:body.attempt.id}),
        })
        const savedBody=await saved.json()
        if(saved.ok && savedBody.answers){
          const restored=savedBody.answers as Record<string,"a"|"b"|"c"|"d">
          setAnswers(restored)
          answersRef.current=restored
          savedJson.current=JSON.stringify(restored)
          setSaveStatus("saved")
        }
      } else {
        setAnswers({})
        answersRef.current={}
        savedJson.current="{}"
        setActiveIndex(0)
        setSaveStatus("saved")
        setResumeNotice("")
      }
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : "Unable to start exam")
    } finally {
      setStarting(false)
    }
  }

  const requestManualSubmit = () => {
    if (submitting || result || !attemptId) return
    setShowSubmitConfirmation(true)
  }
  const confirmManualSubmit = async () => {
    if (!attemptId || submitting || result) return
    setShowSubmitConfirmation(false)
    await submitAttempt(attemptId, answersRef.current)
  }

  const formattedTime = `${Math.floor(secondsLeft / 60).toString().padStart(2, "0")}:${(secondsLeft % 60).toString().padStart(2, "0")}`
  const currentQuestion = orderedQuestions[activeIndex]
  const resultByQuestion = new Map(result?.answers.map(answer => [answer.question_id, answer]) ?? [])

  return (
    <main className="classic-cbt-shell relative min-h-screen overflow-hidden px-4 pb-28 pt-8 text-slate-100 sm:px-6 sm:pt-12">
      <div className="relative mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3"><Link href="/exam-practice" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-200 transition hover:text-cyan-100"><ArrowLeft size={17} /> Back to Study</Link><span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-400/5 px-3 py-2 text-[11px] font-bold uppercase tracking-[.14em] text-cyan-200"><ShieldCheck size={14}/> Focus mode</span></div>

        <header className="classic-cbt-hero classic-cbt-rise relative mt-5 overflow-hidden rounded-[1.75rem] border border-cyan-200/10 p-6 sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.16em] text-cyan-300"><Sparkles size={15}/>{exam.school} · {exam.department} · {exam.level}</p>
              <h1 className="mt-4 max-w-3xl text-3xl font-bold leading-tight tracking-[-.04em] sm:text-4xl">{exam.title}</h1>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">{exam.subject}{exam.description ? ` · ${exam.description}` : ""}</p>
            </div>
            {attemptId && !result && (
              <div className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 font-mono text-lg font-bold tabular-nums ${secondsLeft <= 60 ? "border-rose-500/40 bg-rose-500/10 text-rose-300" : "border-cyan-500/25 bg-cyan-500/10 text-cyan-200"}`} aria-live="polite">
                <Clock3 size={18} /> {formattedTime}
              </div>
            )}
          </div>
          {resumeNotice && !result && <p className="mt-4 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-4 py-3 text-xs leading-6 text-cyan-100" role="status">{resumeNotice}</p>}
          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-5 text-xs font-medium text-slate-300">
            <span className="inline-flex items-center gap-1.5"><FileQuestion size={14} className="text-cyan-300" />{questions.length} questions</span>
            <span className="inline-flex items-center gap-1.5"><Clock3 size={14} className="text-cyan-300" />{exam.duration_minutes} minutes</span>
          </div>
        </header>

        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-900 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">{error}</p>}

        {result ? (
          <section className="classic-cbt-rise mt-6">
            <div className={`classic-cbt-hero relative overflow-hidden rounded-[1.75rem] border p-7 text-center sm:p-11 ${result.passed ? "border-emerald-500/25" : "border-amber-500/25"}`}>
              <span className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${result.passed ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-400/10 text-amber-300"}`}><Trophy size={26}/></span>
              <p className={`mt-5 text-xs font-bold uppercase tracking-[0.16em] ${result.passed ? "text-emerald-300" : "text-amber-300"}`}>{result.passed ? "Passed · exam complete" : "Needs more practice"}</p>
              <div className="classic-cbt-score-ring mx-auto mt-6 flex h-44 w-44 items-center justify-center rounded-full p-2.5" style={{"--cbt-score": `${Math.min(100,Math.max(0,result.percentage))}%`} as React.CSSProperties}><div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#0b2135]"><span className="text-4xl font-extrabold tabular-nums tracking-tight">{result.percentage}%</span><span className="mt-1 text-[10px] font-bold uppercase tracking-[.16em] text-cyan-200">Final score</span></div></div>
              <p className="mt-2 text-sm text-slate-400">{result.correct_answers} correct · {result.wrong_answers} incorrect · {result.unanswered_questions} unanswered</p>
              <p className="mt-2 text-xs text-slate-500">Pass mark: {result.pass_mark}% · Time used: {Math.floor(result.time_used_seconds / 60)}m {result.time_used_seconds % 60}s</p>
              {result.timed_out && <p className="mt-3 text-sm font-medium text-rose-300">The time limit was exceeded, so this attempt is recorded as failed.</p>}
              {!result.passed && !result.timed_out && <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-300">You need {result.pass_mark}% to pass. Use the topic breakdown and explanations below to plan your next revision, then try again.</p>}
            </div>
            <section aria-labelledby="topic-feedback-title" className="classic-cbt-panel mt-5 rounded-[1.65rem] border border-slate-700/70 p-6 sm:p-8">
              <h3 id="topic-feedback-title" className="text-base font-semibold">Your revision map</h3>
              <p className="mt-1 text-sm text-slate-400">Start with the topics where you missed the most questions.</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {result.topics.length ? [...result.topics].sort((a, b) => a.percentage - b.percentage).map(topic => (
                  <div key={topic.topic} className="rounded-xl border border-slate-700/70 bg-[#081627]/75 p-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-200">{topic.topic}</p>
                      <span className={`text-xs font-bold tabular-nums ${topic.percentage >= 75 ? "text-emerald-300" : "text-amber-300"}`}>{topic.correct}/{topic.total} · {topic.percentage}%</span>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800"><div className={`h-full rounded-full ${topic.percentage >= 75 ? "bg-emerald-400" : "bg-amber-400"}`} style={{ width: `${topic.percentage}%` }} /></div>
                    <p className="mt-3 text-xs leading-5 text-slate-400">{topic.percentage >= 75 ? "Good progress—keep this topic fresh with a quick review." : `Revision focus: review your ${topic.topic} notes, then explain each missed answer in your own words.`}</p>
                  </div>
                )) : <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-400">There is no topic information for this exam yet. Review the answer explanations below to guide your revision.</p>}
              </div>
            </section>
            <h3 className="mb-3 mt-8 text-lg font-semibold">Review your answers</h3>
            <div className="space-y-3">
              {orderedQuestions.map((question, index) => {
                const reviewed = resultByQuestion.get(question.id)
                const selected = reviewed?.selected_option
                const options = { a: question.option_a, b: question.option_b, c: question.option_c, d: question.option_d }
                return (
                  <article key={question.id} className="classic-cbt-panel rounded-2xl border border-slate-700/70 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-semibold text-cyan-300">QUESTION {index + 1}</p>
                      {reviewed && <button type="button"
                        aria-pressed={savedQuestionIds.includes(question.id)}
                        onClick={()=>{
                          toggleSavedReviewQuestion({
                            id:question.id,examId:exam.id,examTitle:exam.title,
                            questionText:question.question_text,topic:question.topic,
                            options:{a:question.option_a,b:question.option_b,c:question.option_c,d:question.option_d},
                            selectedOption:reviewed.selected_option,correctOption:reviewed.correct_option,
                            explanation:reviewed.explanation,
                          })
                          setSavedQuestionIds(getSavedReviewQuestions().filter(q=>q.examId===exam.id).map(q=>q.id))
                        }}
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-cyan-400/30 px-3 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/10">
                        {savedQuestionIds.includes(question.id)?<BookmarkCheck size={16}/>:<Bookmark size={16}/>}
                        {savedQuestionIds.includes(question.id)?"Saved for revision":"Save question"}
                      </button>}
                    </div>
                    <h4 className="mt-2 font-medium leading-6">{question.question_text}</h4>
                    {question.topic && <p className="mt-1 text-xs text-slate-500">Topic: {question.topic}</p>}
                    <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                      {(Object.keys(options) as Array<keyof typeof options>).map(option => (
                        <p key={option} className={`rounded-xl border px-4 py-3 text-sm leading-6 ${option === reviewed?.correct_option ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200" : option === selected ? "border-rose-500/40 bg-rose-500/10 text-rose-200" : "border-slate-700/70 text-slate-300"}`}>
                          <span className="mr-2 font-semibold uppercase">{option}.</span>{options[option]}
                        </p>
                      ))}
                    </div>
                    {reviewed?.explanation ? (
                      <p className="mt-3 text-sm leading-6 text-slate-400"><span className="font-semibold text-slate-200">Why: </span>{reviewed.explanation}</p>
                    ) : (
                      <p className="mt-3 text-sm leading-6 text-slate-400"><span className="font-semibold text-slate-200">Study prompt: </span>Review this question’s topic, then explain in your own words why the highlighted answer is correct.</p>
                    )}
                  </article>
                )
              })}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={()=>{
                clearClassicDraft(exam.id)
                if (new URLSearchParams(window.location.search).has("attempt")) {
                  window.history.replaceState(null,"",`/exam-practice/${exam.id}`)
                }
                setAttemptId("")
                setStartedAt("")
                setAnswers({})
                answersRef.current={}
                savedJson.current="{}"
                setActiveIndex(0)
                setResult(null)
                setResumeNotice("")
                autoSubmitted.current=false
              }} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"><RotateCcw size={15} /> Try again</button>
              <Link href="/exam-practice" className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 px-4 text-sm font-semibold text-slate-300 transition hover:border-cyan-400 hover:text-cyan-200">Return to exam library <ArrowRight size={16} /></Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">The completed attempt is saved on the server. Bookmarked review questions are also kept on this browser until account syncing is enabled.</p>
          </section>
        ) : !profileIdentity ? (
          <section className="classic-cbt-panel classic-cbt-rise classic-cbt-rise-delayed mt-6 rounded-[1.75rem] border border-slate-700/70 px-6 py-14 text-center sm:px-10 sm:py-16">
            {profileLoading ? <Loader2 size={28} className="mx-auto animate-spin text-cyan-300" /> : <FileQuestion size={28} className="mx-auto text-cyan-300" />}
            <h2 className="mt-4 text-lg font-semibold">{profileLoading ? "Connecting your student profile…" : "Student profile required"}</h2>
            <p className="mt-2 text-sm text-slate-400">Create or connect your student profile to take this exam and save your result.</p>
            {profileError && <p role="alert" className="mx-auto mt-4 max-w-lg text-sm text-rose-300">{profileError}</p>}
            {!profileLoading && (
              <button type="button" onClick={() => profileError ? void connectProfile() : setShowProfileModal(true)} className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300">
                {profileError ? "Retry profile connection" : "Create or connect profile"} <ArrowRight size={16} />
              </button>
            )}
          </section>
        ) : restoring ? (
          <section className="classic-cbt-panel mt-6 rounded-2xl border border-slate-700 p-8 text-center">
            <Loader2 size={26} className="mx-auto animate-spin text-cyan-300" />
            <p className="mt-4 text-sm text-slate-300">Checking your saved exam attempt…</p>
          </section>
        ) : !attemptId ? (
          <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 px-5 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300"><FileQuestion size={26} /></div>
            <p className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-cyan-200"><Zap size={14}/> Your next challenge</p><h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Ready to put your knowledge to work?</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-300">Complete {questions.length} questions in {exam.duration_minutes} minutes. Your timer starts when you begin. Questions shuffle for each new attempt, while a resumed attempt keeps its order. Review your answers after submitting.</p><div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2.5 text-center">{[{label:"QUESTIONS",value:questions.length},{label:"MINUTES",value:exam.duration_minutes},{label:"MODE",value:"TIMED"}].map(item=><div key={item.label} className="rounded-xl border border-white/10 bg-white/[.04] px-2 py-4"><p className="text-xl font-bold text-white">{item.value}</p><p className="mt-1 text-[10px] font-bold tracking-widest text-cyan-200/70">{item.label}</p></div>)}</div>
            {questions.length === 0 ? (
              <p className="mt-5 text-sm text-amber-300">This exam doesn’t have any questions yet.</p>
            ) : (
              <button type="button" onClick={() => void startAttempt()} disabled={starting} className="mt-8 inline-flex min-h-14 items-center gap-3 rounded-xl bg-cyan-300 px-8 text-sm font-extrabold text-[#06202d] shadow-[0_14px_30px_-15px_rgba(103,232,249,.65)] transition hover:-translate-y-0.5 hover:bg-cyan-200 disabled:opacity-60">
                {starting ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                {starting ? "Starting…" : "Start exam"}
              </button>
            )}
          </section>
        ) : currentQuestion ? (
          <section className="classic-cbt-rise mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="classic-cbt-panel classic-cbt-sheen rounded-[1.65rem] border border-slate-700/70 p-5 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold uppercase tracking-[.12em] text-slate-400"><span className="inline-flex items-center gap-2 text-cyan-200"><Target size={15}/> Question {activeIndex + 1} <span className="text-slate-500">/ {questions.length}</span></span><span className="inline-flex items-center gap-2">{saveStatus==="saved" ? <Cloud size={14} className="text-emerald-300"/> : saveStatus==="offline" ? <CloudOff size={14} className="text-amber-300"/> : <Clock3 size={14} className="text-cyan-300"/>}{saveStatus==="saved"?"Answers synced":saveStatus==="saving"?"Saving answers…":saveStatus==="expired"?"Time expired":saveStatus==="offline"?"Saved on this device":""} · {Object.keys(answers).length} answered</span></div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-cyan-200 transition-[width] duration-300" style={{ width: `${(Object.keys(answers).length / questions.length) * 100}%` }} /></div>
              <h2 className="mt-9 whitespace-pre-wrap text-xl font-semibold leading-relaxed tracking-[-.02em] sm:text-2xl">{currentQuestion.question_text}</h2>
              {currentQuestion.topic && <p className="mt-2 text-xs text-slate-500">{currentQuestion.topic}</p>}
              <div className="mt-8 space-y-3">
                {([
                  ["a", currentQuestion.option_a],
                  ["b", currentQuestion.option_b],
                  ["c", currentQuestion.option_c],
                  ["d", currentQuestion.option_d],
                ] as const).map(([option, text]) => {
                  const selected = answers[currentQuestion.id] === option
                  return (
                    <button key={option} type="button" aria-pressed={selected} onClick={() => setAnswers(current => ({ ...current, [currentQuestion.id]: option }))} data-selected={selected} className={`classic-cbt-answer flex min-h-16 w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left text-[15px] leading-7 ${selected ? "border-cyan-300 bg-cyan-400/15 text-white" : "border-slate-700/80 bg-[#081627]/80 text-slate-200 hover:border-cyan-500/60 hover:bg-[#0d2840]"}`}>
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-extrabold uppercase ${selected ? "border-cyan-300 bg-cyan-300 text-slate-950" : "border-slate-600 bg-white/[.035] text-cyan-100"}`}>{option}</span>
                      {text}
                    </button>
                  )
                })}
              </div>
              <div className="mt-7 flex flex-wrap justify-between gap-3 border-t border-slate-800 pt-5">
                <button type="button" disabled={activeIndex === 0} onClick={() => setActiveIndex(index => index - 1)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700 px-3 text-sm text-slate-300 hover:border-slate-500 disabled:opacity-40"><ArrowLeft size={15} /> Previous</button>
                {activeIndex < questions.length - 1 ? (
                  <button type="button" onClick={() => setActiveIndex(index => index + 1)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300">Next <ArrowRight size={15} /></button>
                ) : (
                  <button type="button" onClick={requestManualSubmit} disabled={submitting} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-60">{submitting && <Loader2 size={15} className="animate-spin" />}{submitting ? "Submitting…" : "Submit exam"} <Check size={15} /></button>
                )}
              </div>
              {activeIndex < questions.length - 1 && (
                <button type="button" onClick={requestManualSubmit} disabled={submitting} className="mt-5 w-full text-center text-xs font-medium text-slate-500 underline underline-offset-4 hover:text-cyan-300 disabled:opacity-50">Submit exam now</button>
              )}
            </div>
            <aside className="classic-cbt-panel rounded-[1.65rem] border border-slate-700/70 p-5 lg:sticky lg:top-8">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.12em] text-cyan-200"><FileQuestion size={15}/> Question map</p><p className="mt-2 text-xs leading-5 text-slate-400">Jump to any question. Your selections stay in this session.</p>
              <div className="mt-5 grid grid-cols-6 gap-2 sm:grid-cols-9 lg:grid-cols-5">
                {orderedQuestions.map((question, index) => <button key={question.id} type="button" aria-label={`Go to question ${index + 1}${answers[question.id] ? ", answered" : ", unanswered"}`} onClick={() => setActiveIndex(index)} className={`flex min-h-10 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${activeIndex === index ? "border-cyan-300 bg-cyan-300 text-slate-950" : answers[question.id] ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200" : "border-slate-700 bg-[#09192a] text-slate-400 hover:border-cyan-500/50"}`}>{index + 1}</button>)}
              </div>
              <div className="mt-5 border-t border-slate-800 pt-4 text-xs text-slate-400"><p>{Object.keys(answers).length} answered</p><p className="mt-1">{questions.length - Object.keys(answers).length} unanswered</p></div>
              <button type="button" onClick={() => { if (window.confirm("Clear all selected answers?")) setAnswers({}) }} className="mt-4 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-300"><RotateCcw size={13} /> Clear answers</button>
            </aside>
          </section>
        ) : null}
      </div>
      {showSubmitConfirmation && attemptId && !result && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#020914]/85 p-4 backdrop-blur-sm"
          role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setShowSubmitConfirmation(false)}}>
          <section role="alertdialog" aria-modal="true" aria-labelledby="classic-submit-title" aria-describedby="classic-submit-details"
            onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();setShowSubmitConfirmation(false)}}}
            className="w-full max-w-md rounded-[1.6rem] border border-cyan-200/20 bg-[#0d2032] p-6 text-slate-100 shadow-2xl sm:p-8">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
              <ShieldCheck size={26} />
            </div>
            <h2 id="classic-submit-title" className="text-2xl font-bold tracking-tight">Submit your exam?</h2>
            <p id="classic-submit-details" className="mt-3 text-sm leading-6 text-slate-300">
              You have answered <strong className="text-white">{Object.keys(answers).length} of {questions.length}</strong> questions.
              {questions.length-Object.keys(answers).length>0 && <>
                {" "}<strong className="text-amber-300">{questions.length-Object.keys(answers).length} unanswered</strong> will be marked unanswered.
              </>}
            </p>
            <div className="mt-4 rounded-xl border border-slate-700 bg-slate-900/60 p-4 text-xs leading-6 text-slate-300">
              {secondsLeft>0
                ? `Time remaining: ${formattedTime}. Submission is final and you cannot edit answers afterwards.`
                : "Time is up. Only answers saved before the deadline will count."}
              {saveStatus==="offline" && <p className="mt-2 text-amber-300">Your device has unsynced answers. Check your connection before submitting.</p>}
            </div>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
              <button type="button" autoFocus onClick={()=>setShowSubmitConfirmation(false)}
                className="min-h-12 flex-1 rounded-xl border border-slate-600 px-4 text-sm font-semibold text-slate-100 hover:bg-white/5">
                Keep answering
              </button>
              <button type="button" disabled={submitting} onClick={()=>void confirmManualSubmit()}
                className="min-h-12 flex-1 rounded-xl bg-cyan-300 px-4 text-sm font-extrabold text-[#06202d] hover:bg-cyan-200 disabled:opacity-50">
                Yes, submit exam
              </button>
            </div>
          </section>
        </div>
      )}
      {showProfileModal && (
        <EmailGateModal
          context="exam"
          onComplete={() => { void connectProfile() }}
        />
      )}
    </main>
  )
}
