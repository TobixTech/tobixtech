import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

export async function POST(request:Request){
  let body:{deviceId?:unknown;email?:unknown}
  try{body=await request.json()}
  catch{return NextResponse.json({error:"Invalid request"},{status:400})}
  const deviceId=typeof body.deviceId==="string"?body.deviceId.trim().slice(0,160):""
  const email=typeof body.email==="string"?body.email.trim().toLowerCase().slice(0,254):""
  if(!/^tbx-[a-z0-9-]+$/i.test(deviceId) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
    return NextResponse.json({error:"Student profile required"},{status:401})
  }
  const db=createServiceClient()
  const {data:profile,error:profileError}=await db.from("user_profiles")
    .select("id").eq("device_fingerprint",deviceId).eq("email",email).maybeSingle()
  if(profileError)return NextResponse.json({error:"Unable to load student profile"},{status:500})
  if(!profile)return NextResponse.json({error:"Student profile not found"},{status:401})

  const {data:attempts,error}=await db.from("exam_attempts")
    .select("id,exam_id,started_at,submitted_at,status,percentage,total_questions,correct_answers,time_used_seconds")
    .eq("profile_id",profile.id).order("started_at",{ascending:false}).limit(50)
  if(error){
    console.error("[classic-cbt] history unavailable",error)
    return NextResponse.json({error:"Unable to load attempt history"},{status:500})
  }
  const examIds=[...new Set((attempts??[]).map(item=>item.exam_id))]
  const {data:exams,error:examError}=examIds.length
    ? await db.from("practice_exams").select("id,title,subject,duration_minutes").in("id",examIds)
    : {data:[],error:null}
  if(examError)return NextResponse.json({error:"Unable to load exam details"},{status:500})
  const byId=new Map((exams??[]).map(e=>[e.id,e]))
  return NextResponse.json({attempts:(attempts??[]).map(attempt=>({
    attemptId:attempt.id,examId:attempt.exam_id,
    examTitle:byId.get(attempt.exam_id)?.title??"Practice exam",
    subject:byId.get(attempt.exam_id)?.subject??"",
    durationMinutes:byId.get(attempt.exam_id)?.duration_minutes??0,
    startedAt:attempt.started_at,submittedAt:attempt.submitted_at,
    status:attempt.status,percentage:attempt.percentage,
    totalQuestions:attempt.total_questions,correctAnswers:attempt.correct_answers,
  }))})
}
