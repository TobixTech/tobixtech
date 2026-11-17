import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

type RouteContext = { params: Promise<{ id: string }> }
type Choice = "a" | "b" | "c" | "d"
const PASS_MARK = 50

async function getStudentProfile(db: ReturnType<typeof createServiceClient>, deviceId: string, email: string) {
  if (!/^tbx-[a-z0-9-]+$/i.test(deviceId) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { profile: null, error: null }
  }
  const { data: profile, error } = await db
    .from("user_profiles")
    .select("id")
    .eq("device_fingerprint", deviceId)
    .eq("email", email.trim().toLowerCase())
    .maybeSingle()
  return { profile, error }
}

const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Resume a classic profile-based CBT. Never return correctness before submission. */
export async function GET(request: Request, context: RouteContext) {
  const examId=(await context.params).id
  if (!ID_PATTERN.test(examId)) return NextResponse.json({error:"Invalid exam ID"}, {status:400})
  const url=new URL(request.url)
  const deviceId=(url.searchParams.get("deviceId")??"").slice(0,160)
  const email=(url.searchParams.get("email")??"").slice(0,254)
  const savedId=url.searchParams.get("attemptId")??""
  if (savedId && !ID_PATTERN.test(savedId)) return NextResponse.json({error:"Invalid attempt ID"}, {status:400})

  const db=createServiceClient()
  const {profile,error:profileError}=await getStudentProfile(db,deviceId,email)
  if(profileError) return NextResponse.json({error:"Unable to look up your student profile"},{status:500})
  if(!profile) return NextResponse.json({error:"Student profile not found"},{status:401})
  const {data:exam,error:examError}=await db.from("practice_exams")
    .select("id,duration_minutes").eq("id",examId).eq("published",true).maybeSingle()
  if(examError || !exam) return NextResponse.json({error:"Exam unavailable"},{status:404})

  let attemptQuery=db.from("exam_attempts")
    .select("id,exam_id,profile_id,started_at,submitted_at,status,total_questions,percentage,score,correct_answers,wrong_answers,unanswered_questions,time_used_seconds")
    .eq("profile_id",profile.id).eq("exam_id",examId)
  if(savedId) attemptQuery=attemptQuery.eq("id",savedId)
  else attemptQuery=attemptQuery.eq("status","in_progress")
  const {data:attempt,error:attemptError}=await attemptQuery
    .order("started_at",{ascending:false}).limit(1).maybeSingle()
  if(attemptError) {
    console.error("[classic-cbt] failed to resume attempt",attemptError)
    return NextResponse.json({error:"Unable to retrieve this exam attempt"},{status:500})
  }
  if(!attempt) return NextResponse.json({attempt:null,server_now:new Date().toISOString(),duration_minutes:exam.duration_minutes})
  const {data:rows,error:answersError}=await db.from("exam_answers")
    .select("question_id,selected_option").eq("attempt_id",attempt.id)
  if(answersError) {
    console.error("[classic-cbt] failed to retrieve saved choices",answersError)
    return NextResponse.json({error:"Unable to retrieve saved answers"},{status:500})
  }
  const answers=Object.fromEntries((rows??[]).filter(row=>["a","b","c","d"].includes(row.selected_option))
    .map(row=>[row.question_id,row.selected_option]))

  if(attempt.status==="in_progress") return NextResponse.json({
    attempt:{id:attempt.id,started_at:attempt.started_at,status:attempt.status},
    answers,server_now:new Date().toISOString(),duration_minutes:exam.duration_minutes,
  })

  // Correct choices, explanations and results only after server-side finalization.
  const {data:questions,error:qError}=await db.from("practice_questions")
    .select("id,correct_option,explanation,topic").eq("exam_id",examId)
  if(qError) return NextResponse.json({error:"Unable to load submitted review"},{status:500})
  const total=questions?.length??0
  const correct= (questions??[]).filter(q=>answers[q.id]===q.correct_option).length
  const answered=Object.keys(answers).length
  const topics=new Map<string,{topic:string,total:number,correct:number}>()
  for(const q of questions??[]){
    const name=q.topic?.trim()||"General understanding"
    const item=topics.get(name)??{topic:name,total:0,correct:0}
    item.total+=1
    if(answers[q.id]===q.correct_option)item.correct+=1
    topics.set(name,item)
  }
  const percentage=total?Number((correct/total*100).toFixed(2)):0
  return NextResponse.json({
    attempt:{id:attempt.id,started_at:attempt.started_at,status:attempt.status},
    answers,server_now:new Date().toISOString(),duration_minutes:exam.duration_minutes,
    result:{
      correct_answers:correct,wrong_answers:answered-correct,unanswered_questions:total-answered,
      total_questions:total,percentage,passed:attempt.status==="submitted",timed_out:
        attempt.time_used_seconds>exam.duration_minutes*60+10,
      pass_mark:PASS_MARK,time_used_seconds:attempt.time_used_seconds??0,
      topics:[...topics.values()].map(t=>({...t,percentage:t.total?Number((t.correct/t.total*100).toFixed(2)):0})),
      answers:(questions??[]).map(q=>({
        question_id:q.id,selected_option:answers[q.id]??null,correct_option:q.correct_option,
        is_correct:answers[q.id]===q.correct_option,explanation:q.explanation
      })),
    }
  })
}

/** Idempotent autosave; profile + attempt ownership and server deadline are checked on every write. */
export async function PUT(request: Request, context: RouteContext) {
  const examId=(await context.params).id
  if(!ID_PATTERN.test(examId))return NextResponse.json({error:"Invalid exam ID"},{status:400})
  let body:{deviceId?:unknown;email?:unknown;attemptId?:unknown;answers?:unknown}
  try { body=await request.json() }
  catch { return NextResponse.json({error:"Invalid body"},{status:400}) }
  const deviceId=typeof body.deviceId==="string"?body.deviceId.slice(0,160):""
  const email=typeof body.email==="string"?body.email.slice(0,254):""
  const attemptId=typeof body.attemptId==="string"?body.attemptId:""
  if(!ID_PATTERN.test(attemptId)||!body.answers||typeof body.answers!=="object"||Array.isArray(body.answers)){
    return NextResponse.json({error:"Invalid autosave request"},{status:400})
  }
  const answers=body.answers as Record<string,unknown>
  if(Object.keys(answers).length>500 || Object.values(answers).some(value=>!["a","b","c","d"].includes(value as string))) {
    return NextResponse.json({error:"Invalid answer values"},{status:400})
  }
  const db=createServiceClient()
  const {profile,error:profileError}=await getStudentProfile(db,deviceId,email)
  if(profileError)return NextResponse.json({error:"Profile lookup unavailable"},{status:500})
  if(!profile)return NextResponse.json({error:"Student profile not found"},{status:401})
  const {data:attempt,error:attemptError}=await db.from("exam_attempts")
    .select("id,started_at,status").eq("id",attemptId).eq("profile_id",profile.id)
    .eq("exam_id",examId).maybeSingle()
  if(attemptError)return NextResponse.json({error:"Unable to load attempt"},{status:500})
  if(!attempt)return NextResponse.json({error:"Attempt not found"},{status:404})
  if(attempt.status!=="in_progress")return NextResponse.json({error:"Attempt submitted",code:"CLOSED"},{status:409})
  const {data:exam,error:examError}=await db.from("practice_exams")
    .select("duration_minutes").eq("id",examId).maybeSingle()
  if(examError||!exam)return NextResponse.json({error:"Exam unavailable"},{status:404})
  const deadline=new Date(attempt.started_at).getTime()+exam.duration_minutes*60_000
  if(!Number.isFinite(deadline))return NextResponse.json({error:"Invalid server timer"},{status:500})
  if(Date.now()>deadline)return NextResponse.json({error:"Time expired. Only earlier saved answers count.",code:"EXPIRED"},{status:409})
  const {data:questions,error:questionsError}=await db.from("practice_questions")
    .select("id,correct_option").eq("exam_id",examId)
  if(questionsError)return NextResponse.json({error:"Unable to validate answers"},{status:500})
  const byId=new Map((questions??[]).map(q=>[q.id,q.correct_option]))
  if(Object.keys(answers).some(id=>!byId.has(id)))return NextResponse.json({error:"Answers outside this exam"},{status:400})
  const selected=Object.entries(answers) as [string,Choice][]
  // This endpoint represents the entire current answer sheet, so cleared
  // choices must be removed from storage rather than silently counted later.
  const chosenIds=selected.map(([id])=>id)
  let remove=db.from("exam_answers").delete().eq("attempt_id",attemptId)
  if(chosenIds.length)remove=remove.not("question_id","in",`(${chosenIds.join(",")})`)
  const {error:removeError}=await remove
  if(removeError){
    console.error("[classic-cbt] failed to clear old selections",removeError)
    return NextResponse.json({error:"Unable to update cleared answers"},{status:500})
  }
  if(selected.length){
    const {error:saveError}=await db.from("exam_answers").upsert(
      selected.map(([question_id,selected_option])=>({
        attempt_id:attemptId,question_id,selected_option,
        is_correct:byId.get(question_id)===selected_option,
      })),{onConflict:"attempt_id,question_id"}
    )
    if(saveError){
      console.error("[classic-cbt] failed to autosave",saveError)
      return NextResponse.json({error:"Save failed, retry when connected"},{status:500})
    }
  }
  return NextResponse.json({saved:true,server_now:new Date().toISOString(),answered:selected.length})
}

export async function POST(request: Request, context: RouteContext) {
  let body: { deviceId?: unknown; email?: unknown } = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }
  const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim().slice(0, 160) : ""
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : ""
  const db = createServiceClient()
  const { profile, error: profileError } = await getStudentProfile(db, deviceId, email)
  if (profileError) {
    console.error("[exam-practice] failed to link student profile", profileError)
    return NextResponse.json({ error: "Unable to connect your student profile. Please try again." }, { status: 500 })
  }
  if (!profile) return NextResponse.json({ error: "Create or connect your student profile before starting this exam." }, { status: 401 })

  const { id: examId } = await context.params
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

  // Reuse an unfinished attempt instead of creating a new one on refresh.
  const {data:ongoing,error:ongoingError}=await db.from("exam_attempts")
    .select("id,started_at").eq("profile_id",profile.id).eq("exam_id",examId)
    .eq("status","in_progress").order("started_at",{ascending:false}).limit(1).maybeSingle()
  if(ongoingError)return NextResponse.json({error:"Unable to check existing attempt"},{status:500})
  if(ongoing)return NextResponse.json({attempt:ongoing,resumed:true,server_now:new Date().toISOString(),duration_minutes:exam.duration_minutes})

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
    user_id: null,
    profile_id: profile.id,
    exam_id: examId,
    total_questions: count,
    status: "in_progress",
  }).select("id, started_at").single()
  if (error) {
    console.error("[exam-practice] failed to create attempt", error)
    return NextResponse.json({ error: "Unable to start this exam." }, { status: 500 })
  }
  return NextResponse.json({ attempt, resumed:false, server_now:new Date().toISOString(),duration_minutes: exam.duration_minutes }, { status: 201 })
}

export async function PATCH(request: Request, context: RouteContext) {
  let body: { attemptId?: unknown; answers?: unknown; deviceId?: unknown; email?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }
  const attemptId = typeof body.attemptId === "string" ? body.attemptId : ""
  const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim().slice(0, 160) : ""
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : ""
  if (!attemptId || !body.answers || typeof body.answers !== "object" || Array.isArray(body.answers)) {
    return NextResponse.json({ error: "A valid attempt, student profile, and answer set are required." }, { status: 400 })
  }

  let submittedAnswers = body.answers as Record<string, unknown>
  if (Object.values(submittedAnswers).some(value => !["a", "b", "c", "d"].includes(String(value)))) {
    return NextResponse.json({ error: "One or more selected answers are invalid." }, { status: 400 })
  }

  const { id: examId } = await context.params
  const db = createServiceClient()
  const { profile, error: profileError } = await getStudentProfile(db, deviceId, email)
  if (profileError) {
    console.error("[exam-practice] failed to verify student profile", profileError)
    return NextResponse.json({ error: "Unable to verify your student profile. Please try again." }, { status: 500 })
  }
  if (!profile) return NextResponse.json({ error: "Your saved student profile could not be found on this device." }, { status: 401 })
  const { data: attempt, error: attemptError } = await db
    .from("exam_attempts")
    .select("id, user_id, exam_id, profile_id, started_at, total_questions, status")
    .eq("id", attemptId)
    .eq("exam_id", examId)
    .eq("profile_id", profile.id)
    .maybeSingle()
  if (attemptError) {
    console.error("[exam-practice] failed to load attempt", attemptError)
    return NextResponse.json({ error: "Unable to load this exam attempt." }, { status: 500 })
  }
  if (!attempt) return NextResponse.json({ error: "Exam attempt not found." }, { status: 404 })
  if (attempt.status !== "in_progress") return NextResponse.json({ error: "This exam has already been submitted." }, { status: 409 })

  const { data: exam, error: examError } = await db
    .from("practice_exams")
    .select("duration_minutes")
    .eq("id", examId)
    .maybeSingle()
  if (examError || !exam) {
    console.error("[exam-practice] failed to verify exam duration", examError)
    return NextResponse.json({ error: "Unable to verify this exam's time limit." }, { status: 500 })
  }

  const { data: questions, error: questionError } = await db
    .from("practice_questions")
    .select("id, correct_option, explanation, topic")
    .eq("exam_id", examId)
  if (questionError) {
    console.error("[exam-practice] failed to score attempt", questionError)
    return NextResponse.json({ error: "Unable to score this exam." }, { status: 500 })
  }
  const questionIds = new Set((questions ?? []).map(question => question.id))
  if (Object.keys(submittedAnswers).some(questionId => !questionIds.has(questionId))) {
    return NextResponse.json({ error: "Answers include questions outside this exam." }, { status: 400 })
  }

  const startedAt = new Date(attempt.started_at).getTime()
  if (!Number.isFinite(startedAt)) {
    console.error("[exam-practice] invalid attempt start time", attempt.id)
    return NextResponse.json({ error: "Unable to verify when this exam attempt started." }, { status: 500 })
  }
  // After expiry, client-side unsynced choices must never be counted.
  // Use only answers persisted by autosave while the timer was valid.
  if(Date.now()>startedAt+exam.duration_minutes*60_000){
    const {data:saved,error:savedError}=await db.from("exam_answers")
      .select("question_id,selected_option").eq("attempt_id",attempt.id)
    if(savedError)return NextResponse.json({error:"Unable to retrieve saved answers"},{status:500})
    submittedAnswers=Object.fromEntries((saved??[]).map(row=>[row.question_id,row.selected_option]))
  }

  const selected = Object.entries(submittedAnswers) as Array<[string, Choice]>
  const questionMap = new Map((questions ?? []).map(question => [question.id, question]))
  const correctAnswers = selected.filter(([questionId, choice]) => questionMap.get(questionId)?.correct_option === choice).length
  const answeredCount = selected.length
  const totalQuestions = questions?.length ?? 0
  const wrongAnswers = answeredCount - correctAnswers
  const unansweredQuestions = totalQuestions - answeredCount
  const percentage = totalQuestions ? Number(((correctAnswers / totalQuestions) * 100).toFixed(2)) : 0
  // Persist the current submitted sheet exactly; earlier cleared answers
  // must not remain in exam_answers after submission.
  const chosenIds=selected.map(([id])=>id)
  let clearOld=db.from("exam_answers").delete().eq("attempt_id",attempt.id)
  if(chosenIds.length)clearOld=clearOld.not("question_id","in",`(${chosenIds.join(",")})`)
  const {error:clearError}=await clearOld
  if(clearError){
    console.error("[exam-practice] failed to clear superseded choices",clearError)
    return NextResponse.json({error:"Unable to reconcile your saved answers"},{status:500})
  }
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
  const elapsedSeconds = Math.max(0, Math.floor((submittedAt.getTime() - startedAt) / 1000))
  const timedOut = elapsedSeconds > exam.duration_minutes * 60 + 10
  const passed = percentage >= PASS_MARK && !timedOut
  const timeUsedSeconds = elapsedSeconds
  const { data: finalizedAttempt, error: updateError } = await db.from("exam_attempts").update({
    submitted_at: submittedAt.toISOString(),
    score: correctAnswers,
    correct_answers: correctAnswers,
    wrong_answers: wrongAnswers,
    unanswered_questions: unansweredQuestions,
    total_questions: totalQuestions,
    percentage,
    time_used_seconds: timeUsedSeconds,
    status: passed ? "submitted" : "failed",
  }).eq("id", attempt.id).eq("status", "in_progress").select("id").maybeSingle()
  if (updateError) {
    console.error("[exam-practice] failed to finalize attempt", updateError)
    return NextResponse.json({ error: "Your answers were saved, but the attempt could not be finalized." }, { status: 500 })
  }
  if (!finalizedAttempt) return NextResponse.json({ error: "This exam has already been submitted." }, { status: 409 })

  if (attempt.profile_id) {
    const { data: profile, error: profileError } = await db
      .from("user_profiles")
      .select("engagement_score")
      .eq("id", attempt.profile_id)
      .maybeSingle()
    if (profileError) {
      console.error("[exam-practice] failed to load linked profile metrics", profileError)
    } else if (profile) {
      const { error: profileUpdateError } = await db
        .from("user_profiles")
        .update({
          engagement_score: (profile.engagement_score ?? 0) + 3,
          last_seen_at: submittedAt.toISOString(),
          updated_at: submittedAt.toISOString(),
        })
        .eq("id", attempt.profile_id)
      if (profileUpdateError) console.error("[exam-practice] failed to update linked profile activity", profileUpdateError)
    }
  }

  const topicResults = new Map<string, { topic: string; total: number; correct: number }>()
  for (const question of questions ?? []) {
    const topic = question.topic?.trim() || "General understanding"
    const topicResult = topicResults.get(topic) ?? { topic, total: 0, correct: 0 }
    topicResult.total += 1
    if (submittedAnswers[question.id] === question.correct_option) topicResult.correct += 1
    topicResults.set(topic, topicResult)
  }

  return NextResponse.json({
    result: {
      correct_answers: correctAnswers,
      wrong_answers: wrongAnswers,
      unanswered_questions: unansweredQuestions,
      total_questions: totalQuestions,
      percentage,
      passed,
      timed_out: timedOut,
      pass_mark: PASS_MARK,
      status: passed ? "submitted" : "failed",
      time_used_seconds: elapsedSeconds,
      topics: Array.from(topicResults.values()).map(topic => ({
        ...topic,
        percentage: topic.total ? Number(((topic.correct / topic.total) * 100).toFixed(2)) : 0,
      })),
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
