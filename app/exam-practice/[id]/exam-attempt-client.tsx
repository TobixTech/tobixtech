"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  FileQuestion,
  Loader2,
  RotateCcw,
} from "lucide-react"
import { EmailGateModal } from "@/components/email-gate-modal"
import { ensureProfile, getDeviceId, getLocalEmail } from "@/lib/user-profile"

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
  const [secondsLeft, setSecondsLeft] = useState(exam.duration_minutes * 60)
  const [starting, setStarting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState<Result | null>(null)
  const autoSubmitted = useRef(false)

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

  const submitAttempt = useCallback(async (id: string, submittedAnswers: Record<string, "a" | "b" | "c" | "d">) => {
    if (submitting || result) return
    setSubmitting(true)
    setError("")
    try {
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
  }, [exam.id, profileIdentity, questions, result, submitting])

  useEffect(() => {
    if (!attemptId || result || submitting) return
    const timer = window.setInterval(() => {
      setSecondsLeft(current => Math.max(0, current - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [attemptId, result, submitting])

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
      setAttemptId(body.attempt.id as string)
      setSecondsLeft(exam.duration_minutes * 60)
      autoSubmitted.current = false
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : "Unable to start exam")
    } finally {
      setStarting(false)
    }
  }

  const formattedTime = `${Math.floor(secondsLeft / 60).toString().padStart(2, "0")}:${(secondsLeft % 60).toString().padStart(2, "0")}`
  const currentQuestion = questions[activeIndex]
  const resultByQuestion = new Map(result?.answers.map(answer => [answer.question_id, answer]) ?? [])

  return (
    <main className="min-h-screen bg-[#080d17] px-4 pb-20 pt-28 text-slate-100 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-5xl">
        <Link href="/exam-practice" className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"><ArrowLeft size={16} /> All practice exams</Link>

        <header className="mt-7 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">{exam.school} · {exam.department} · {exam.level}</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{exam.title}</h1>
              <p className="mt-2 text-sm text-slate-400">{exam.subject}{exam.description ? ` · ${exam.description}` : ""}</p>
            </div>
            {attemptId && !result && (
              <div className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 font-mono text-lg font-bold tabular-nums ${secondsLeft <= 60 ? "border-rose-500/40 bg-rose-500/10 text-rose-300" : "border-cyan-500/25 bg-cyan-500/10 text-cyan-200"}`} aria-live="polite">
                <Clock3 size={18} /> {formattedTime}
              </div>
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-800 pt-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5"><FileQuestion size={14} className="text-cyan-300" />{questions.length} questions</span>
            <span className="inline-flex items-center gap-1.5"><Clock3 size={14} className="text-cyan-300" />{exam.duration_minutes} minutes</span>
          </div>
        </header>

        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-900 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">{error}</p>}

        {result ? (
          <section className="mt-6">
            <div className={`rounded-2xl border bg-slate-900 p-6 text-center sm:p-9 ${result.passed ? "border-emerald-500/25" : "border-amber-500/25"}`}>
              <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${result.passed ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-400/10 text-amber-300"}`}><CheckCircle2 size={28} /></span>
              <p className={`mt-5 text-xs font-bold uppercase tracking-[0.16em] ${result.passed ? "text-emerald-300" : "text-amber-300"}`}>{result.passed ? "Passed · exam complete" : "Needs more practice"}</p>
              <h2 className="mt-2 text-4xl font-bold tabular-nums">{result.percentage}%</h2>
              <p className="mt-2 text-sm text-slate-400">{result.correct_answers} correct · {result.wrong_answers} incorrect · {result.unanswered_questions} unanswered</p>
              <p className="mt-2 text-xs text-slate-500">Pass mark: {result.pass_mark}% · Time used: {Math.floor(result.time_used_seconds / 60)}m {result.time_used_seconds % 60}s</p>
              {result.timed_out && <p className="mt-3 text-sm font-medium text-rose-300">The time limit was exceeded, so this attempt is recorded as failed.</p>}
              {!result.passed && !result.timed_out && <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-300">You need {result.pass_mark}% to pass. Use the topic breakdown and explanations below to plan your next revision, then try again.</p>}
            </div>
            <section aria-labelledby="topic-feedback-title" className="mt-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
              <h3 id="topic-feedback-title" className="text-base font-semibold">Your revision map</h3>
              <p className="mt-1 text-sm text-slate-400">Start with the topics where you missed the most questions.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {result.topics.length ? [...result.topics].sort((a, b) => a.percentage - b.percentage).map(topic => (
                  <div key={topic.topic} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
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
              {questions.map((question, index) => {
                const reviewed = resultByQuestion.get(question.id)
                const selected = reviewed?.selected_option
                const options = { a: question.option_a, b: question.option_b, c: question.option_c, d: question.option_d }
                return (
                  <article key={question.id} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                    <p className="text-xs font-semibold text-cyan-300">QUESTION {index + 1}</p>
                    <h4 className="mt-2 font-medium leading-6">{question.question_text}</h4>
                    {question.topic && <p className="mt-1 text-xs text-slate-500">Topic: {question.topic}</p>}
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {(Object.keys(options) as Array<keyof typeof options>).map(option => (
                        <p key={option} className={`rounded-lg border px-3 py-2.5 text-sm ${option === reviewed?.correct_option ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200" : option === selected ? "border-rose-500/40 bg-rose-500/10 text-rose-200" : "border-slate-800 text-slate-400"}`}>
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
              <Link href={`/exam-practice/${exam.id}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"><RotateCcw size={15} /> Try again</Link>
              <Link href="/exam-practice" className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 px-4 text-sm font-semibold text-slate-300 transition hover:border-cyan-400 hover:text-cyan-200">Return to exam library <ArrowRight size={16} /></Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">This attempt outcome is saved to your student record.</p>
          </section>
        ) : !profileIdentity ? (
          <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 px-5 py-12 text-center">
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
        ) : !attemptId ? (
          <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 px-5 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300"><FileQuestion size={26} /></div>
            <h2 className="mt-4 text-lg font-semibold">Ready when you are</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-400">You have {questions.length} questions and {exam.duration_minutes} minutes. Your timer begins when you start. You can review your answers after submission.</p>
            {questions.length === 0 ? (
              <p className="mt-5 text-sm text-amber-300">This exam doesn’t have any questions yet.</p>
            ) : (
              <button type="button" onClick={() => void startAttempt()} disabled={starting} className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-400 px-5 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-60">
                {starting ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                {starting ? "Starting…" : "Start exam"}
              </button>
            )}
          </section>
        ) : currentQuestion ? (
          <section className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7">
              <div className="flex items-center justify-between text-xs text-slate-400"><span>Question {activeIndex + 1} of {questions.length}</span><span>{Object.keys(answers).length} answered</span></div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${((activeIndex + 1) / questions.length) * 100}%` }} /></div>
              <h2 className="mt-7 whitespace-pre-wrap text-lg font-semibold leading-7 sm:text-xl">{currentQuestion.question_text}</h2>
              {currentQuestion.topic && <p className="mt-2 text-xs text-slate-500">{currentQuestion.topic}</p>}
              <div className="mt-6 space-y-3">
                {([
                  ["a", currentQuestion.option_a],
                  ["b", currentQuestion.option_b],
                  ["c", currentQuestion.option_c],
                  ["d", currentQuestion.option_d],
                ] as const).map(([option, text]) => {
                  const selected = answers[currentQuestion.id] === option
                  return (
                    <button key={option} type="button" aria-pressed={selected} onClick={() => setAnswers(current => ({ ...current, [currentQuestion.id]: option }))} className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm leading-6 transition ${selected ? "border-cyan-400 bg-cyan-400/10 text-white" : "border-slate-800 bg-slate-950/50 text-slate-300 hover:border-slate-600"}`}>
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold uppercase ${selected ? "border-cyan-400 bg-cyan-400 text-slate-950" : "border-slate-700 text-slate-400"}`}>{option}</span>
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
                  <button type="button" onClick={() => void submitAttempt(attemptId, answers)} disabled={submitting} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-60">{submitting && <Loader2 size={15} className="animate-spin" />}{submitting ? "Submitting…" : "Submit exam"} <Check size={15} /></button>
                )}
              </div>
              {activeIndex < questions.length - 1 && (
                <button type="button" onClick={() => void submitAttempt(attemptId, answers)} disabled={submitting} className="mt-5 w-full text-center text-xs font-medium text-slate-500 underline underline-offset-4 hover:text-cyan-300 disabled:opacity-50">Submit exam now</button>
              )}
            </div>
            <aside className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Question navigator</p>
              <div className="mt-4 grid grid-cols-5 gap-2 lg:grid-cols-4">
                {questions.map((question, index) => <button key={question.id} type="button" aria-label={`Go to question ${index + 1}${answers[question.id] ? ", answered" : ", unanswered"}`} onClick={() => setActiveIndex(index)} className={`flex aspect-square items-center justify-center rounded-lg border text-xs font-semibold transition ${activeIndex === index ? "border-cyan-400 bg-cyan-400 text-slate-950" : answers[question.id] ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-200" : "border-slate-700 text-slate-400 hover:border-slate-500"}`}>{index + 1}</button>)}
              </div>
              <div className="mt-5 border-t border-slate-800 pt-4 text-xs text-slate-400"><p>{Object.keys(answers).length} answered</p><p className="mt-1">{questions.length - Object.keys(answers).length} unanswered</p></div>
              <button type="button" onClick={() => { if (window.confirm("Clear all selected answers?")) setAnswers({}) }} className="mt-4 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-300"><RotateCcw size={13} /> Clear answers</button>
            </aside>
          </section>
        ) : null}
      </div>
      {showProfileModal && (
        <EmailGateModal
          context="exam"
          onComplete={() => { void connectProfile() }}
        />
      )}
    </main>
  )
}
