import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

type RouteContext = { params: Promise<{ id: string }> }
type Choice = "a" | "b" | "c" | "d"

async function getUser() {
  const session = await createClient()
  const { data: { user }, error } = await session.auth.getUser()
  if (error) throw error
  return user
}

export async function POST(_request: Request, context: RouteContext) {
  let user
  try {
    user = await getUser()
  } catch (error) {
    console.error("[exam-practice] failed to verify student session", error)
    return NextResponse.json({ error: "Unable to verify your sign-in. Please try again." }, { status: 500 })
  }
  if (!user) return NextResponse.json({ error: "Sign in to start a practice exam." }, { status: 401 })

  const { id: examId } = await context.params
  const db = createServiceClient()
  const { data: exam, error: examError } = await db
    .from("practice_exams")
    .select("id, duration_minutes, published")
    .eq("id", examId)
    .eq("published", true)
    .maybeSingle()
  if (examError) {
    console.error("[exam-practice] failed to find exam", examError)
    return NextResponse.json({ error: "Unable to start this exam." }, { status: 500 })
  }
  if (!exam) return NextResponse.json({ error: "This exam is not available." }, { status: 404 })

  const { count, error: questionError } = await db
    .from("practice_questions")
    .select("id", { count: "exact", head: true })
    .eq("exam_id", examId)
  if (questionError) {
    console.error("[exam-practice] failed to count exam questions", questionError)
    return NextResponse.json({ error: "Unable to start this exam." }, { status: 500 })
  }
  if (!count) return NextResponse.json({ error: "This exam does not have any questions yet." }, { status: 409 })

  const { data: attempt, error } = await db.from("exam_attempts").insert({
    user_id: user.id,
    exam_id: examId,
    total_questions: count,
    status: "in_progress",
  }).select("id, started_at").single()
  if (error) {
    console.error("[exam-practice] failed to create attempt", error)
    return NextResponse.json({ error: "Unable to start this exam." }, { status: 500 })
  }
  return NextResponse.json({ attempt, duration_minutes: exam.duration_minutes }, { status: 201 })
}

export async function PATCH(request: Request, context: RouteContext) {
  let user
  try {
    user = await getUser()
  } catch (error) {
    console.error("[exam-practice] failed to verify student session", error)
    return NextResponse.json({ error: "Unable to verify your sign-in. Please try again." }, { status: 500 })
  }
  if (!user) return NextResponse.json({ error: "Sign in to submit this exam." }, { status: 401 })

  let body: { attemptId?: unknown; answers?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }
  const attemptId = typeof body.attemptId === "string" ? body.attemptId : ""
  if (!attemptId || !body.answers || typeof body.answers !== "object" || Array.isArray(body.answers)) {
    return NextResponse.json({ error: "A valid attempt and answer set are required." }, { status: 400 })
  }

  const submittedAnswers = body.answers as Record<string, unknown>
  if (Object.values(submittedAnswers).some(value => !["a", "b", "c", "d"].includes(String(value)))) {
    return NextResponse.json({ error: "One or more selected answers are invalid." }, { status: 400 })
  }

  const { id: examId } = await context.params
  const db = createServiceClient()
  const { data: attempt, error: attemptError } = await db
    .from("exam_attempts")
    .select("id, user_id, exam_id, started_at, total_questions, status")
    .eq("id", attemptId)
    .eq("exam_id", examId)
    .eq("user_id", user.id)
    .maybeSingle()
  if (attemptError) {
    console.error("[exam-practice] failed to load attempt", attemptError)
    return NextResponse.json({ error: "Unable to load this exam attempt." }, { status: 500 })
  }
  if (!attempt) return NextResponse.json({ error: "Exam attempt not found." }, { status: 404 })
  if (attempt.status !== "in_progress") return NextResponse.json({ error: "This exam has already been submitted." }, { status: 409 })

  const { data: questions, error: questionError } = await db
    .from("practice_questions")
    .select("id, correct_option, explanation")
    .eq("exam_id", examId)
  if (questionError) {
    console.error("[exam-practice] failed to score attempt", questionError)
    return NextResponse.json({ error: "Unable to score this exam." }, { status: 500 })
  }
  const questionIds = new Set((questions ?? []).map(question => question.id))
  if (Object.keys(submittedAnswers).some(questionId => !questionIds.has(questionId))) {
    return NextResponse.json({ error: "Answers include questions outside this exam." }, { status: 400 })
  }

  const selected = Object.entries(submittedAnswers) as Array<[string, Choice]>
  const questionMap = new Map((questions ?? []).map(question => [question.id, question]))
  const correctAnswers = selected.filter(([questionId, choice]) => questionMap.get(questionId)?.correct_option === choice).length
  const answeredCount = selected.length
  const totalQuestions = questions?.length ?? 0
  const wrongAnswers = answeredCount - correctAnswers
  const unansweredQuestions = totalQuestions - answeredCount
  const percentage = totalQuestions ? Number(((correctAnswers / totalQuestions) * 100).toFixed(2)) : 0

  if (selected.length) {
    const { error: answerError } = await db.from("exam_answers").upsert(selected.map(([questionId, choice]) => ({
      attempt_id: attempt.id,
      question_id: questionId,
      selected_option: choice,
      is_correct: questionMap.get(questionId)?.correct_option === choice,
    })), { onConflict: "attempt_id,question_id" })
    if (answerError) {
      console.error("[exam-practice] failed to save submitted answers", answerError)
      return NextResponse.json({ error: "Unable to save your answers. Please try submitting again." }, { status: 500 })
    }
  }

  const submittedAt = new Date()
  const startedAt = new Date(attempt.started_at).getTime()
  const timeUsedSeconds = Number.isFinite(startedAt) ? Math.max(0, Math.floor((submittedAt.getTime() - startedAt) / 1000)) : 0
  const { error: updateError } = await db.from("exam_attempts").update({
    submitted_at: submittedAt.toISOString(),
    score: correctAnswers,
    correct_answers: correctAnswers,
    wrong_answers: wrongAnswers,
    unanswered_questions: unansweredQuestions,
    total_questions: totalQuestions,
    percentage,
    time_used_seconds: timeUsedSeconds,
    status: "submitted",
  }).eq("id", attempt.id).eq("status", "in_progress")
  if (updateError) {
    console.error("[exam-practice] failed to finalize attempt", updateError)
    return NextResponse.json({ error: "Your answers were saved, but the attempt could not be finalized." }, { status: 500 })
  }

  return NextResponse.json({
    result: {
      correct_answers: correctAnswers,
      wrong_answers: wrongAnswers,
      unanswered_questions: unansweredQuestions,
      total_questions: totalQuestions,
      percentage,
      answers: (questions ?? []).map(question => {
        const selectedOption = submittedAnswers[question.id] as Choice | undefined
        return {
          question_id: question.id,
          selected_option: selectedOption ?? null,
          correct_option: question.correct_option,
          is_correct: selectedOption === question.correct_option,
          explanation: question.explanation,
        }
      }),
    },
  })
}
