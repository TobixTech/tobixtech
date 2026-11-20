import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * Read-only personal study analytics from existing classic CBT records.
 *
 * The older TobixFuoye student profile is a device/email profile, not a
 * Supabase Auth account. This endpoint follows the existing /history lookup
 * exactly and must not be described as cross-device authenticated identity.
 * No answer keys, explanations or other students' records are returned.
 */
export const dynamic = "force-dynamic"
const MAX_ATTEMPTS = 250
const TOPIC_ATTEMPTS = 12

type RequestBody = { deviceId?: unknown; email?: unknown }
type AttemptRow = {
  id: string
  exam_id: string
  started_at: string
  submitted_at: string | null
  status: string
  percentage: number | string | null
  correct_answers: number | null
  wrong_answers: number | null
  total_questions: number
  time_used_seconds: number | null
}
type ExamRow = { id: string; title: string; subject: string; published: boolean }

export async function POST(request: Request) {
  let body: RequestBody
  try { body = await request.json() }
  catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }) }
  const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim().slice(0, 160) : ""
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : ""
  if (!/^tbx-[a-z0-9-]+$/i.test(deviceId) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Connect your student profile to see your study records" }, { status: 401 })
  }
  const db = createServiceClient()
  const { data: profile, error: profileError } = await db.from("user_profiles")
    .select("id,name,level,faculty").eq("device_fingerprint", deviceId).eq("email", email).maybeSingle()
  if (profileError) {
    console.error("[cbt-progress] profile lookup failed", profileError)
    return NextResponse.json({ error: "Unable to load your student profile" }, { status: 500 })
  }
  if (!profile) return NextResponse.json({ error: "Student profile not found" }, { status: 404 })

  const { data: rawAttempts, error: historyError, count } = await db.from("exam_attempts")
    .select("id,exam_id,started_at,submitted_at,status,percentage,correct_answers,wrong_answers,total_questions,time_used_seconds",
      { count: "exact" })
    .eq("profile_id", profile.id).order("started_at", { ascending: false }).limit(MAX_ATTEMPTS)
  if (historyError) {
    console.error("[cbt-progress] attempts query failed", historyError)
    return NextResponse.json({ error: "Unable to load your exam records" }, { status: 500 })
  }

  const attempts = (rawAttempts ?? []) as AttemptRow[]
  const ids = [...new Set(attempts.map(a => a.exam_id))]
  let examDetails: ExamRow[] = []
  if (ids.length) {
    const { data, error } = await db.from("practice_exams")
      .select("id,title,subject,published").in("id", ids)
    if (error) {
      console.error("[cbt-progress] exam titles unavailable", error)
      return NextResponse.json({ error: "Unable to load course statistics" }, { status: 500 })
    }
    examDetails = (data ?? []) as ExamRow[]
  }
  const exams = new Map(examDetails.map(e => [e.id, e]))
  const completed = attempts.filter(a => a.status === "submitted")
  const inProgress = attempts.filter(a => a.status === "in_progress")
  const scores = completed.filter(a => a.percentage !== null).map(a => Number(a.percentage)).filter(Number.isFinite)
  const average = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length * 10) / 10 : null
  const best = scores.length ? Math.max(...scores) : null
  const answered = completed.reduce((sum, a) => sum + Math.max(0, (a.correct_answers ?? 0) + (a.wrong_answers ?? 0)), 0)
  const studyMinutes = Math.round(completed.reduce((sum, a) => sum + Math.max(0, a.time_used_seconds ?? 0), 0) / 60)

  const courses = new Map<string, { subject: string; exams: number; total: number; count: number; best: number }>()
  for (const attempt of completed) {
    const subject = exams.get(attempt.exam_id)?.subject || "Other subjects"
    const current = courses.get(subject) ?? { subject, exams: 0, total: 0, count: 0, best: 0 }
    current.exams++
    const pct = Number(attempt.percentage)
    if (Number.isFinite(pct)) {
      current.total += pct
      current.count++
      current.best = Math.max(current.best, pct)
    }
    courses.set(subject, current)
  }

  const recentTopicAttempts = completed.slice(0, TOPIC_ATTEMPTS).map(a => a.id)
  let topicsAvailable = true
  let topics: { topic: string; correct: number; answered: number; accuracy: number }[] = []
  if (recentTopicAttempts.length) {
    const answeredRows: { question_id: string; is_correct: boolean | null }[] = []
    for (let offset = 0; offset < TOPIC_ATTEMPTS * 500; offset += 500) {
      const { data, error } = await db.from("exam_answers")
        .select("question_id,is_correct").in("attempt_id", recentTopicAttempts)
        .order("answered_at", { ascending: false }).range(offset, offset + 499)
      if (error) { topicsAvailable = false; break }
      answeredRows.push(...(data ?? []))
      if (offset + 500 >= TOPIC_ATTEMPTS * 500 && (data ?? []).length === 500) topicsAvailable = false
      if ((data ?? []).length < 500) break
    }
    if (topicsAvailable && answeredRows.length) {
      const questionIds = [...new Set(answeredRows.map(row => row.question_id))]
      const topicLookup = new Map<string,string>()
      for (let i = 0; i < questionIds.length; i += 250) {
        const { data, error } = await db.from("practice_questions").select("id,topic")
          .in("id", questionIds.slice(i, i + 250))
        if (error) { topicsAvailable = false; break }
        for (const q of data ?? []) topicLookup.set(q.id, q.topic?.trim() || "General understanding")
      }
      if (topicsAvailable) {
        const byTopic = new Map<string,{ topic: string; correct: number; answered: number }>()
        for (const row of answeredRows) {
          if (typeof row.is_correct !== "boolean") continue
          const name = topicLookup.get(row.question_id)
          if (!name) continue
          const entry = byTopic.get(name) ?? { topic: name, correct: 0, answered: 0 }
          entry.answered++
          if (row.is_correct) entry.correct++
          byTopic.set(name, entry)
        }
        topics = [...byTopic.values()].map(t => ({
          ...t, accuracy: Math.round((t.correct / t.answered) * 100),
        })).sort((a, b) => a.accuracy - b.accuracy || b.answered - a.answered)
      }
    }
  }

  return NextResponse.json({
    profile: { name: profile.name, level: profile.level, faculty: profile.faculty },
    scope: { analyzed: attempts.length, totalSavedAttempts: count ?? attempts.length, recentTopicAttempts: TOPIC_ATTEMPTS },
    stats: {
      completed: completed.length, inProgress: inProgress.length, answered,
      average, best, studyMinutes,
    },
    subjects: [...courses.values()].map(c => ({
      subject: c.subject, attempts: c.exams,
      average: c.count ? Math.round(c.total / c.count * 10) / 10 : null,
      best: c.best,
    })).sort((a, b) => b.attempts - a.attempts),
    recent: attempts.slice(0, 40).map(a => ({
      id: a.id, examId: a.exam_id, title: exams.get(a.exam_id)?.title ?? "Practice exam",
      subject: exams.get(a.exam_id)?.subject ?? "Other",
      published: exams.get(a.exam_id)?.published === true,
      startedAt: a.started_at, submittedAt: a.submitted_at,
      status: a.status, percentage: a.percentage == null ? null : Number(a.percentage),
      totalQuestions: a.total_questions,
    })),
    topicInsights: { available: topicsAvailable, topics, sampleSize: recentTopicAttempts.length },
  }, { headers: { "Cache-Control": "private, no-store" } })
}
