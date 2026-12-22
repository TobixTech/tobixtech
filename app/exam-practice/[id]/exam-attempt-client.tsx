"use client"

import {Allowance} from "@/app/plus/pass"
import {isLimitResponse,openLimitPrompt} from "@/public/uni-assets/limit-prompt.js"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Flag, LayoutGrid, ArrowLeft,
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
import { AdSlot } from "@/components/ads/ad-slot"
import "./classic-cbt.css"
import { ensureProfile, getDeviceId } from "@/lib/user-profile"
import {createClient} from "@/lib/supabase/client"
import { changesSince,saveDelay } from "@/lib/cbt/batch"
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
  course_code?: string | null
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
  figures?: Array<{url:string;alt:string}>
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

/** Stable per-attempt Fisher-Yates shuffle. A resumed attempt keeps the same order. */
function shuffleQuestionsForAttempt<T extends { id: string }>(items: T[], attemptId: string): T[] {
  if (!attemptId) return items
  let seed = 2166136261
  for (const character of attemptId) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0
  }
  const random = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }
  const ordered = [...items]
  for (let i = ordered.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[ordered[i], ordered[j]] = [ordered[j], ordered[i]]
  }
  return ordered
}

/** Personal flags stay on the device. Reporting a bad question is a separate admin inbox action. */
function QuestionIssueReport({ exam, question }: { exam: Exam; question: Question }) {
  const [open,setOpen]=useState(false)
  const [reason,setReason]=useState("Incorrect answer")
  const [details,setDetails]=useState("")
  const [sending,setSending]=useState(false)
  const [feedback,setFeedback]=useState("")
  const [success,setSuccess]=useState(false)
  async function submit(event: import("react").FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if(sending || success) return
    setSending(true);setFeedback("")
    try {
      const message=[
        "Exam: "+exam.title,
        "Exam ID: "+exam.id,
        "Question ID: "+question.id,
        "Question: "+question.question_text.slice(0,600),
        "Issue: "+reason,
        "Details: "+(details.trim()||"No additional details")
      ].join("\n")
      const response=await fetch("/api/student-feedback",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          category:"problem",area:"exam-practice",name:"CBT Student",
          subject:"CBT question report: "+exam.title.slice(0,130),
          message
        })
      })
      const body=await response.json()
      if(!response.ok)throw new Error(body?.error||"Could not send report")
      setSuccess(true);setFeedback("Report sent to the admin Feedback Inbox. Thank you!")
    }catch(error){setFeedback(error instanceof Error?error.message:"Could not send report")}
    finally{setSending(false)}
  }
  return <div className="mt-4">
    <button type="button" onClick={()=>setOpen(value=>!value)} aria-expanded={open}
      className="min-h-10 rounded-lg border border-slate-600 px-3 text-xs font-semibold text-cyan-200 hover:border-cyan-400">
      {open?"Close report":"Report a question problem to admin"}
    </button>
    {open&&<form onSubmit={event=>void submit(event)} className="mt-3 space-y-3 rounded-xl border border-cyan-700/40 bg-slate-950/60 p-4">
      <p className="text-xs leading-5 text-slate-400">For wrong answers, typos or missing diagrams. The question ID is attached automatically. Use Flag for review to bookmark a question for yourself.</p>
      <label className="block text-xs font-semibold text-slate-200">What's wrong?
        <select value={reason} onChange={event=>setReason(event.target.value)} disabled={sending||success}
          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white">
          {["Incorrect answer","Unclear or wrong explanation","Typo or confusing wording","Missing or broken diagram","Duplicate question","Other problem"].map(value=><option key={value} value={value}>{value}</option>)}
        </select>
      </label>
      <label className="block text-xs font-semibold text-slate-200">More information (optional)
        <textarea value={details} onChange={event=>setDetails(event.target.value)} maxLength={1000} rows={3}
          disabled={sending||success} placeholder="Tell us what needs correcting..."
          className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white"/>
      </label>
      <button disabled={sending||success} type="submit" className="min-h-10 rounded-lg bg-cyan-300 px-4 text-xs font-bold text-slate-950 disabled:opacity-50">
        {sending?"Submitting…":success?"Report sent":"Send to admin"}
      </button>
      {feedback&&<p role="status" className={"text-xs "+(success?"text-emerald-300":"text-amber-300")}>{feedback}</p>}
    </form>}
  </div>
}

export default function ExamAttemptClient({
  exam,
  questions,
  unibix = false,
  studyGuides = [],
}: {
  unibix?:boolean
  exam: Exam
  questions: Question[]
  studyGuides?: {href:string;title:string}[]
}) {
  const gridRef=useRef<HTMLDialogElement>(null)
  function jump(index:number){
    gridRef.current?.close()
    setActiveIndex(index)
    window.scrollTo(0,0)
  }
  const [profileIdentity, setProfileIdentity] = useState<ProfileIdentity | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState("")
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [attemptId, setAttemptId] = useState("")
  const orderedQuestions = useMemo(() => shuffleQuestionsForAttempt(questions,attemptId),[questions,attemptId])
  const [answers, setAnswers] = useState<Record<string, "a" | "b" | "c" | "d">>({})
  const [activeIndex, setActiveIndex] = useState(0)
  const [flaggedQuestions,setFlaggedQuestions]=useState<string[]>([])
  const [secondsLeft, setSecondsLeft] = useState(exam.duration_minutes * 60)
  const [starting, setStarting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState<Result | null>(null)
  const [reviewIndex,setReviewIndex]=useState<number|null>(null)
  const [showExplanation,setShowExplanation]=useState(false)
  const [showTopics,setShowTopics]=useState(false)
  const autoSubmitted = useRef(false)
  const [restoring, setRestoring] = useState(true)
  const [startedAt, setStartedAt] = useState("")
  const [serverOffset, setServerOffset] = useState(0)
  const [saveStatus, setSaveStatus] = useState<"pending"|"idle"|"saving"|"saved"|"offline"|"expired">("idle")
  const [resumeNotice, setResumeNotice] = useState("")
  const [savedQuestionIds, setSavedQuestionIds] = useState<string[]>([])
  const answersRef = useRef(answers)
  const savedJson = useRef("{}")
  const savingPromise = useRef<Promise<boolean> | null>(null)
  useEffect(() => { answersRef.current = answers }, [answers])
  useEffect(() => { setSavedQuestionIds(getSavedReviewQuestions().filter(q => q.examId === exam.id).map(q => q.id)) }, [exam.id])

  const connectProfile = useCallback(async () => {
    setProfileLoading(true)
    setProfileError("")
    try{
      const {data:{user},error:authError}=await createClient().auth.getUser()
      if(authError||!user?.email||!user.email_confirmed_at){
        setProfileIdentity(null)
        setShowProfileModal(!unibix)
        return
      }
      const profile=await ensureProfile()
      if(!profile){
        setProfileIdentity(null)
        setProfileError("We couldn't connect your verified student profile. Reopen verification or retry.")
        setShowProfileModal(true)
        return
      }
      setProfileIdentity({deviceId:getDeviceId(),email:profile.email})
      setShowProfileModal(false)
    }catch(error){
      setProfileIdentity(null)
      setProfileError(error instanceof Error?error.message:"Unable to connect your profile")
      setShowProfileModal(true)
    }finally{setProfileLoading(false)}
  }, [unibix])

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
          const hasLocal = local != null && local.attemptId === body.attempt.id
          // A local unsynced choice can be replayed only before the server deadline.
          const restored = {...serverAnswers}
          if(hasLocal && remaining>0 && !body.result){
            for(const [id,choice] of Object.entries(changesSince(local.synced??{},local.answers))){
              if(choice===null)delete restored[id]
              else restored[id]=choice as "a"|"b"|"c"|"d"
            }
          }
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

  const dirtySince=useRef(0)
  const [saveTick,wakeSave]=useState(0)
  const flushAnswers = useCallback(async (leaving=false):Promise<boolean> => {
    if (!profileIdentity || !attemptId || result || !startedAt) return false
    if (savingPromise.current) return savingPromise.current
    const snapshot = JSON.stringify(answersRef.current)
    const changes=changesSince(JSON.parse(savedJson.current),answersRef.current)
    if(!Object.keys(changes).length){setSaveStatus("saved");return true}
    const work = (async () => {
      if (!navigator.onLine) {setSaveStatus("offline");return false}
      setSaveStatus("saving")
      try {
        const response = await fetch(`/api/exam-practice/${exam.id}/attempt`,{
          method:"PUT",headers:{"Content-Type":"application/json"},
          keepalive:leaving,signal:AbortSignal.timeout(10000),body:JSON.stringify({attemptId,changes}),
        })
        const body=await response.json()
        if (!response.ok) {
          setSaveStatus(body.code==="EXPIRED"?"expired":"offline")
          return false
        }
        savedJson.current = snapshot
        dirtySince.current=0
        setSaveStatus(JSON.stringify(answersRef.current)===snapshot?"saved":"saving")
        return true
      } catch {setSaveStatus("offline");return false}
    })()
    savingPromise.current=work
    try {return await work}
    finally {savingPromise.current=null;wakeSave(n=>n+1)}
  },[profileIdentity,attemptId,result,startedAt,exam.id])

  useEffect(()=>{
    // Opening an older completed result must not overwrite a different
    // in-progress attempt's device-local unsynced choices.
    if(!attemptId||!startedAt||!profileIdentity||result)return
    storeClassicDraft(exam.id,{
      attemptId,startedAt,email:profileIdentity.email,deviceId:profileIdentity.deviceId,
      answers,activeIndex,synced:JSON.parse(savedJson.current),
    })
  },[exam.id,attemptId,startedAt,profileIdentity,answers,activeIndex,result,saveTick])

  useEffect(()=>{
    if(!attemptId||result||restoring||submitting||savingPromise.current||secondsLeft<=0||saveStatus==="expired")return
    const count=Object.keys(changesSince(JSON.parse(savedJson.current),answers)).length
    if(!count){dirtySince.current=0;setSaveStatus("saved");return}
    if(!dirtySince.current)dirtySince.current=Date.now()
    const offline=saveStatus==="offline"
    if(!offline)setSaveStatus("pending")
    const wait=offline? (secondsLeft<=12?2000:15000):saveDelay(count,Date.now()-dirtySince.current,secondsLeft)
    const id=window.setTimeout(()=>{void flushAnswers()},wait)
    return ()=>window.clearTimeout(id)
  },[answers,attemptId,result,restoring,flushAnswers,saveTick,submitting,saveStatus,secondsLeft<=12,secondsLeft<=0])

  useEffect(()=>{
    if(!attemptId||result||restoring||submitting)return
    const retry=()=>{void flushAnswers()}
    const leave=()=>{void flushAnswers(true)}
    const visibility=()=>{if(document.hidden)leave()}
    window.addEventListener("online",retry)
    window.addEventListener("pagehide",leave)
    document.addEventListener("visibilitychange",visibility)
    return ()=>{
      window.removeEventListener("online",retry)
      window.removeEventListener("pagehide",leave)
      document.removeEventListener("visibilitychange",visibility)
    }
  },[attemptId,result,restoring,submitting,flushAnswers])

  const submitAttempt = useCallback(async (id: string, submittedAnswers: Record<string, "a" | "b" | "c" | "d">) => {
    if (submitting || result) return
    setSubmitting(true)
    setError("")
    try {
      // Persist pending answers before final scoring. The server ignores late
      // client choices and uses its previously saved answers after expiry.
      if(savingPromise.current)await savingPromise.current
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
      setReviewIndex(null)
      clearClassicDraft(exam.id)
      setResult(normalizedResult)
      if(unibix){gridRef.current?.close();setShowSubmitConfirmation(false);window.scrollTo(0,0)}
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit exam")
    } finally {
      setSubmitting(false)
    }
  }, [exam.id, profileIdentity, questions, result, submitting, secondsLeft, flushAnswers,unibix])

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
      if (isLimitResponse(response.status,body,"cbt")) {
        setError(body.error || "No more new sets today. Review previous results or return after midnight WAT.")
        void openLimitPrompt("cbt")
        return
      }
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

  // Device-local flags are keyed to the specific attempt; they never affect scoring.
  useEffect(()=>{
    if(!attemptId||result){setFlaggedQuestions([]);return}
    try {
      const raw=window.localStorage.getItem("tbx-cbt-flags:"+attemptId)
      const stored=raw?JSON.parse(raw):[]
      setFlaggedQuestions(Array.isArray(stored)?stored.filter((id:unknown)=>typeof id==="string"&&questions.some(q=>q.id===id)):[])
    }catch{setFlaggedQuestions([])}
  },[attemptId,result,questions])
  const toggleFlag=(id:string)=>{
    setFlaggedQuestions(previous=>{
      const next=previous.includes(id)?previous.filter(item=>item!==id):[...previous,id]
      if(attemptId)try{window.localStorage.setItem("tbx-cbt-flags:"+attemptId,JSON.stringify(next))}catch{}
      return next
    })
  }
  const formattedTime = `${Math.floor(secondsLeft / 60).toString().padStart(2, "0")}:${(secondsLeft % 60).toString().padStart(2, "0")}`
  const currentQuestion = orderedQuestions[activeIndex]
  const resultByQuestion = new Map(result?.answers.map(answer => [answer.question_id, answer]) ?? [])
  const retryExam=()=>{
    clearClassicDraft(exam.id)
    if(new URLSearchParams(window.location.search).has("attempt"))
      window.history.replaceState(null,"",window.location.pathname)
    setAttemptId("")
    setStartedAt("")
    setAnswers({})
    answersRef.current={}
    savedJson.current="{}"
    setActiveIndex(0)
    setReviewIndex(null)
    setShowExplanation(false)
    setResult(null)
    setResumeNotice("")
    setSecondsLeft(exam.duration_minutes*60)
    autoSubmitted.current=false
    window.scrollTo({top:0,behavior:"smooth"})
  }

  return (
    <main className={unibix?"min-h-screen bg-[#071722] px-4 pb-24 pt-5 text-slate-100":"classic-cbt-shell relative min-h-screen overflow-hidden px-4 pb-28 pt-8 text-slate-100 sm:px-6 sm:pt-12"}>
      <div className={unibix?"mx-auto max-w-2xl":"relative mx-auto max-w-6xl"}>
        {unibix?<header>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">{exam.course_code||"UniBix"} · Practice</p>
          <h1 className="mt-2 text-2xl font-bold leading-tight">{exam.title}</h1>
          {!attemptId&&<p className="mt-3 text-sm text-slate-300">{questions.length} questions · {exam.duration_minutes} minutes</p>}
          {resumeNotice&&!result&&<p role="status" className="mt-2 text-sm text-cyan-200">{resumeNotice}</p>}
        </header>:<>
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
        </header></>}

        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-900 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">{error}</p>}

        {(result || (!restoring && !attemptId)) && studyGuides.length > 0 && <section aria-label="Companion study guides" className="mt-5 rounded-xl border border-cyan-400/30 p-4">
          <p className="text-sm text-slate-300">{result ? "Review the topics you missed in the companion guide." : "Read the companion guide before starting the timer."}</p>
          <ul className="mt-2 flex flex-wrap gap-2">{studyGuides.map(({href,title})=><li key={href}><a className="inline-flex min-h-11 items-center rounded-lg px-3 font-semibold text-cyan-200 underline" href={href}>{studyGuides.length===1?"Read study guide":title}</a></li>)}</ul>
        </section>}
        {!unibix && !result && !restoring && !attemptId && <div className="mt-5"><AdSlot slot="exam_intro" dismissKey="cbt-intro-sponsor" /></div>}
        {result ? (
          <section className="classic-cbt-rise mt-6">
            <div className={`classic-cbt-hero relative overflow-hidden rounded-[1.75rem] border p-4 text-center sm:p-8 ${result.passed ? "border-emerald-500/25" : "border-amber-500/25"}`}>
              <span className={`mx-auto flex h-10 w-10 items-center justify-center rounded-2xl ${result.passed ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-400/10 text-amber-300"}`}><Trophy size={26}/></span>
              <p className={`mt-5 text-xs font-bold uppercase tracking-[0.16em] ${result.passed ? "text-emerald-300" : "text-amber-300"}`}>{result.passed ? "Passed · exam complete" : "Needs more practice"}</p>
              <div className="classic-cbt-score-ring mx-auto mt-3 flex h-28 w-28 sm:h-36 sm:w-36 items-center justify-center rounded-full p-2.5" style={{"--cbt-score": `${Math.min(100,Math.max(0,result.percentage))}%`} as React.CSSProperties}><div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#0b2135]"><span className="text-3xl font-extrabold tabular-nums tracking-tight">{result.percentage}%</span><span className="mt-1 text-[10px] font-bold uppercase tracking-[.16em] text-cyan-200">Final score</span></div></div>
              <p className="mt-2 text-sm text-slate-400">{result.correct_answers} correct · {result.wrong_answers} incorrect · {result.unanswered_questions} unanswered</p>
              <p className="mt-2 text-xs text-slate-500">Pass mark: {result.pass_mark}% · Time used: {Math.floor(result.time_used_seconds / 60)}m {result.time_used_seconds % 60}s</p>
              {result.timed_out && <p className="mt-3 text-sm font-medium text-rose-300">The time limit was exceeded, so this attempt is recorded as failed.</p>}
              {!result.passed && !result.timed_out && <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-300">You need {result.pass_mark}% to pass. Use the topic breakdown and explanations below to plan your next revision, then try again.</p>}
            </div>
            <div className="sticky top-2 z-30 mt-3 flex items-center gap-2 rounded-2xl border border-cyan-400/30 bg-[#071b2d]/95 p-2 shadow-xl backdrop-blur-md sm:static sm:mt-5 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
              <button type="button" onClick={retryExam} className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 sm:flex-none"><RotateCcw size={17}/>Try again</button>
              <a href={unibix?"/uni#cbt":"/exam-practice"} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl border border-slate-600 px-3 text-center text-sm font-semibold text-white sm:flex-none">Other exams</a>
            </div>
            <p className="mt-3 text-center text-xs text-slate-400">{result.timed_out ? "Time expired. Your saved answers have been graded." : "Attempt saved."} Review your weak topics below when you're ready.</p>
            {!unibix&&<div className="mt-5"><AdSlot slot="exam_review" dismissKey="cbt-result-sponsor" /></div>}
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
            <section className="classic-cbt-panel mt-5 rounded-2xl border border-slate-700/70 p-4 sm:p-6" aria-labelledby="review-title">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h3 id="review-title" className="text-base font-semibold">Answer review</h3>
                <p className="mt-1 text-xs text-slate-400">One question at a time, not a long answer-key wall.</p></div>
                {reviewIndex!==null && <button type="button" onClick={()=>{setReviewIndex(null);setShowExplanation(false)}} className="min-h-11 rounded-lg border border-slate-600 px-3 text-sm">Close</button>}
              </div>
              {reviewIndex===null ? <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10" aria-label="Choose a question to review">
                {orderedQuestions.map((q,i)=>{
                  const item=resultByQuestion.get(q.id)
                  const state=item?.selected_option===null?"Unanswered":item?.is_correct?"Correct":"Incorrect"
                  return <button key={q.id} type="button" aria-label={"Review question "+(i+1)+": "+state}
                    onClick={()=>{setReviewIndex(i);setShowExplanation(false)}}
                    className={"min-h-11 rounded-lg border text-sm font-semibold "+(state==="Correct"?"border-emerald-500/30 bg-emerald-500/10 text-emerald-200":state==="Incorrect"?"border-rose-500/30 bg-rose-500/10 text-rose-200":"border-slate-600 text-slate-200")}>{i+1}</button>
                })}
              </div> : (() => {
                const q=orderedQuestions[reviewIndex]
                const item=resultByQuestion.get(q.id)
                const options={a:q.option_a,b:q.option_b,c:q.option_c,d:q.option_d}
                return <div className="mt-5">
                  <p className="text-xs font-semibold text-cyan-300">QUESTION {reviewIndex+1} OF {questions.length}</p>
                  <h4 className="mt-2 whitespace-pre-wrap text-base font-semibold leading-7">{q.question_text}</h4>
                  {q.figures?.map((figure,i)=><img loading="lazy" decoding="async" key={i} src={figure.url} alt={figure.alt} className="mt-3 max-h-64 max-w-full rounded-xl bg-white object-contain"/>)}
                  {item?.correct_option&&<button type="button" aria-pressed={savedQuestionIds.includes(q.id)}
                    className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-400/40 px-4 text-sm font-semibold text-cyan-200"
                    onClick={()=>{
                      try{
                        toggleSavedReviewQuestion({id:q.id,examId:exam.id,examTitle:exam.title,topic:q.topic,questionText:q.question_text,
                          options,selectedOption:item.selected_option,correctOption:item.correct_option,explanation:item.explanation??null})
                        setSavedQuestionIds(getSavedReviewQuestions().filter(row=>row.examId===exam.id).map(row=>row.id))
                      }catch{setError("Couldn’t update bookmarks on this device.")}
                    }}>
                    {savedQuestionIds.includes(q.id)?<><BookmarkCheck size={16}/>Saved on this browser</>:<><Bookmark size={16}/>Save for revision</>}
                  </button>}
                  <QuestionIssueReport key={q.id} exam={exam} question={q}/>
                  <div className="mt-4 grid gap-2">
                    {(Object.keys(options) as Array<keyof typeof options>).map(option=><div key={option} className={"rounded-xl border p-3 text-sm "+(option===item?.selected_option?"border-cyan-400/60 bg-cyan-400/10":"border-slate-700 bg-slate-900/40")}>
                      <span className="mr-2 font-bold uppercase">{option}.</span>{options[option]}{option===item?.selected_option&&<span className="ml-2 text-xs text-cyan-300">(Your choice)</span>}
                    </div>)}
                  </div>
                  <div className="mt-4 rounded-xl border border-slate-700 bg-slate-900/50 p-3">
                    <p className="text-sm">{item?.is_correct?"Correct answer":item?.selected_option?"Not quite right":"Not answered"}</p>
                    <button type="button" aria-expanded={showExplanation} onClick={()=>setShowExplanation(v=>!v)} className="mt-2 min-h-11 rounded-lg border border-cyan-500/40 px-4 text-sm font-semibold text-cyan-200">{showExplanation?"Hide explanation":"Learn the solution"}</button>
                    {showExplanation&&<div className="mt-3 space-y-2 border-t border-slate-700 pt-3 text-sm leading-6">
                      <p><strong>Correct option:</strong> {item?.correct_option?.toUpperCase()}. {item?.correct_option?options[item.correct_option as keyof typeof options]:""}</p>
                      <p className="text-slate-300">{item?.explanation?.trim() || (studyGuides.length ? "No explanation is available for this question yet. Read the companion guide above, then try the question again." : "No explanation is available for this question yet. Review your notes, then try the question again.")}</p>
                    </div>}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button type="button" disabled={reviewIndex===0} onClick={()=>{setReviewIndex(i=>Math.max(0,(i??0)-1));setShowExplanation(false)}} className="min-h-12 flex-1 rounded-xl border border-slate-600 px-3 text-sm disabled:opacity-40">Previous</button>
                    <button type="button" onClick={()=>{if(reviewIndex===questions.length-1)setReviewIndex(null);else setReviewIndex(i=>Math.min(questions.length-1,(i??0)+1));setShowExplanation(false)}} className="min-h-12 flex-1 rounded-xl bg-cyan-300 px-3 text-sm font-bold text-slate-950">{reviewIndex===questions.length-1?"Finish review":"Next question"}</button>
                  </div>
                </div>
              })()}
            </section>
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
                {profileError ? "Retry verified profile" : "Verify student email"} <ArrowRight size={16} />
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
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-300">Complete {questions.length} questions in {exam.duration_minutes} minutes. Your timer starts when you begin. After submitting, you can review every answer and understand your weak topics.</p><div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2.5 text-center">{[{label:"QUESTIONS",value:questions.length},{label:"MINUTES",value:exam.duration_minutes},{label:"MODE",value:"TIMED"}].map(item=><div key={item.label} className="rounded-xl border border-white/10 bg-white/[.04] px-2 py-4"><p className="text-xl font-bold text-white">{item.value}</p><p className="mt-1 text-[10px] font-bold tracking-widest text-cyan-200/70">{item.label}</p></div>)}</div>
            <Allowance/>
            {questions.length === 0 ? (
              <p className="mt-5 text-sm text-amber-300">This exam doesn’t have any questions yet.</p>
            ) : (
              <button type="button" onClick={() => void startAttempt()} disabled={starting} className="mt-8 inline-flex min-h-14 items-center gap-3 rounded-xl bg-cyan-300 px-8 text-sm font-extrabold text-[#06202d] shadow-[0_14px_30px_-15px_rgba(103,232,249,.65)] transition hover:-translate-y-0.5 hover:bg-cyan-200 disabled:opacity-60">
                {starting ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                {starting ? "Starting…" : "Start exam"}
              </button>
            )}
          </section>
        ) : unibix && currentQuestion ? (
          <section className="mt-4 space-y-4">
            <div className="sticky top-[calc(3.45rem+env(safe-area-inset-top))] z-20 rounded-2xl border border-cyan-300/35 bg-[#103442] p-4 shadow-lg">
              <div className="flex items-center justify-between gap-2 font-bold">
                <span>Question {activeIndex+1} of {questions.length}</span>
                <span role="timer" className={"flex items-center gap-1.5 tabular-nums "+(secondsLeft<61?"text-rose-300":"text-cyan-200")}><Clock3 size={18}/>{formattedTime}</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-cyan-300 motion-safe:transition-all" style={{width:(activeIndex+1)*100/questions.length+"%"}}/></div>
              <div className="mt-2 flex flex-wrap justify-between gap-1 text-xs text-slate-200">
                <span>{Object.keys(answers).length} answered</span>
                <span>{({pending:"Sync pending",saving:"Saving…",saved:"Answers saved",offline:"Offline · Sync pending",expired:"Time expired",idle:""})[saveStatus]}</span>
              </div>
            </div>
            <h2 className="whitespace-pre-wrap break-words text-lg font-semibold leading-relaxed">{currentQuestion.question_text}</h2>
            {currentQuestion.figures?.map((f,i)=><img decoding="async" key={i} src={f.url} alt={f.alt} className="max-h-80 max-w-full rounded-xl bg-white object-contain"/>)}
            <div className="grid gap-2.5">
              {(["a","b","c","d"] as const).map(option=>{
                const selected=answers[currentQuestion.id]===option
                return <button key={option} disabled={submitting||secondsLeft===0} aria-pressed={selected}
                  onClick={()=>setAnswers(old=>({...old,[currentQuestion.id]:option}))}
                  className={"flex min-h-14 items-center gap-3 rounded-2xl border px-3 py-2 text-left font-medium motion-safe:transition-colors "+(selected?"border-cyan-300 bg-cyan-300/10 ring-1 ring-cyan-300":"border-slate-600 bg-[#102733]")}>
                  <span className={"grid size-8 shrink-0 place-items-center rounded-full font-bold uppercase "+(selected?"bg-cyan-300 text-slate-950":"bg-white/10")}>{option}</span>
                  <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{currentQuestion[`option_${option}` as const]}</span>
                  {selected&&<CheckCircle2 className="shrink-0 text-cyan-300" size={19}/>}
                </button>
              })}
            </div>
            <div className="flex justify-between gap-2 text-sm text-slate-200">
              <button aria-pressed={flaggedQuestions.includes(currentQuestion.id)} onClick={()=>toggleFlag(currentQuestion.id)} className="flex min-h-11 items-center gap-1 aria-pressed:text-amber-300">
                <Flag size={16}/>{flaggedQuestions.includes(currentQuestion.id)?"Flagged":"Flag for review"}</button>
              <button onClick={()=>gridRef.current?.showModal()} className="flex min-h-11 items-center gap-1"><LayoutGrid size={16}/> Question grid</button>
            </div>
            <div className="flex gap-3">
              <button disabled={!activeIndex} onClick={()=>jump(activeIndex-1)} className="min-h-12 flex-1 rounded-2xl border border-cyan-400 font-semibold disabled:opacity-40">Previous</button>
              <button disabled={submitting} onClick={()=>activeIndex+1===questions.length?requestManualSubmit():jump(activeIndex+1)}
                className="min-h-12 flex-[1.25] rounded-2xl bg-cyan-300 font-bold text-slate-950">{activeIndex+1===questions.length?"Submit exam":"Next question →"}</button>
            </div>
            {activeIndex+1<questions.length&&<button className="min-h-11 w-full text-sm text-cyan-200" onClick={requestManualSubmit}>Finish and submit</button>}
            <QuestionIssueReport key={currentQuestion.id} exam={exam} question={currentQuestion}/>
            <dialog ref={gridRef} className="fixed inset-0 m-auto max-h-[80dvh] w-[92%] max-w-lg rounded-3xl border border-cyan-200/20 bg-[#102733] p-4 text-white backdrop:bg-black/70" aria-label="Question grid">
              <div className="flex items-center justify-between"><b>Question grid</b><button className="min-h-11 text-cyan-200" onClick={()=>gridRef.current?.close()}>Close</button></div>
              <p className="mb-4 text-sm text-slate-300">{questions.length-Object.keys(answers).length} unanswered · {flaggedQuestions.length} flagged</p>
              <div className="grid grid-cols-5 gap-2">{orderedQuestions.map((q,i)=>
                <button key={q.id} aria-label={`Question ${i+1}, ${answers[q.id]?"answered":"unanswered"}${flaggedQuestions.includes(q.id)?", flagged":""}`}
                  className={"relative min-h-11 rounded-xl "+(answers[q.id]?"bg-cyan-300 text-slate-950":"bg-white/10")+(i===activeIndex?" ring-2 ring-white":"")}
                  onClick={()=>jump(i)}>{i+1}{flaggedQuestions.includes(q.id)&&<span className="absolute right-1 top-1 size-2 rounded-full bg-amber-400"/>}</button>)}</div>
            </dialog>
          </section>
        ) : currentQuestion ? (
          <section className="classic-cbt-rise mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="classic-cbt-panel classic-cbt-sheen rounded-[1.65rem] border border-slate-700/70 p-5 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold uppercase tracking-[.12em] text-slate-400"><span className="inline-flex items-center gap-2 text-cyan-200"><Target size={15}/> Question {activeIndex + 1} <span className="text-slate-500">/ {questions.length}</span></span><span className="inline-flex items-center gap-2">{saveStatus==="saved" ? <Cloud size={14} className="text-emerald-300"/> : saveStatus==="offline" ? <CloudOff size={14} className="text-amber-300"/> : <Clock3 size={14} className="text-cyan-300"/>}{saveStatus==="saved"?"Answers synced":saveStatus==="pending"?"Sync pending":saveStatus==="saving"?"Saving answers…":saveStatus==="expired"?"Time expired":saveStatus==="offline"?"Saved on this device":""} · {Object.keys(answers).length} answered</span></div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-cyan-200 transition-[width] duration-300" style={{ width: `${(Object.keys(answers).length / questions.length) * 100}%` }} /></div>
              <div className="mt-5 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">{flaggedQuestions.length} saved for your own revision</span>
                <button type="button" aria-pressed={flaggedQuestions.includes(currentQuestion.id)} onClick={()=>toggleFlag(currentQuestion.id)} className={"inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-xs font-semibold "+(flaggedQuestions.includes(currentQuestion.id)?"border-amber-400 bg-amber-400/10 text-amber-200":"border-slate-600 text-slate-200")}>
                  <Bookmark size={15}/>{flaggedQuestions.includes(currentQuestion.id)?"Unflag for revision":"Flag for my revision"}
                </button>
              </div>
              <h2 className="mt-9 whitespace-pre-wrap text-xl font-semibold leading-relaxed tracking-[-.02em] sm:text-2xl">{currentQuestion.question_text}</h2>
              <QuestionIssueReport key={currentQuestion.id} exam={exam} question={currentQuestion}/>
              {currentQuestion.figures?.map((figure,i)=><img decoding="async" key={i} src={figure.url} alt={figure.alt} className="mt-4 max-h-[440px] max-w-full rounded-xl border border-slate-200 bg-white object-contain p-2" />)}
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
      {showProfileModal && unibix && <button className="fixed left-3 top-[max(10px,env(safe-area-inset-top))] z-[99999] rounded-full bg-slate-900 px-4 py-2" onClick={()=>setShowProfileModal(false)}>← Back to CBT</button>}
      {showProfileModal && (
        <EmailGateModal
          context="exam"
          onComplete={() => { void connectProfile() }}
        />
      )}
    </main>
  )
}
