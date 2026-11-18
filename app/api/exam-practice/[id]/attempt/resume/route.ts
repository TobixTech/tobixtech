import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

type Choice = "a" | "b" | "c" | "d"
const PASS_MARK=50
const ID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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


async function readClassicAttemptState(examId:string,deviceId:string,email:string,savedId:string) {
  if (!ID_PATTERN.test(examId)) return NextResponse.json({error:"Invalid exam ID"}, {status:400})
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
type RouteContext={params:Promise<{id:string}>}
export async function POST(request:Request,context:RouteContext){
  let body:{deviceId?:unknown;email?:unknown;attemptId?:unknown}
  try{body=await request.json()}
  catch{return NextResponse.json({error:"Invalid resume request"},{status:400})}
  const deviceId=typeof body.deviceId==="string"?body.deviceId.trim().slice(0,160):""
  const email=typeof body.email==="string"?body.email.trim().toLowerCase().slice(0,254):""
  const attemptId=typeof body.attemptId==="string"?body.attemptId:""
  const {id:examId}=await context.params
  return readClassicAttemptState(examId,deviceId,email,attemptId)
}
