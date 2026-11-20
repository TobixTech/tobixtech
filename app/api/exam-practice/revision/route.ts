import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
type Identity={email?:unknown;deviceId?:unknown}
async function identify(db:ReturnType<typeof createServiceClient>,identity:Identity){
  const email=typeof identity.email==="string"?identity.email.trim().toLowerCase():""
  const deviceId=typeof identity.deviceId==="string"?identity.deviceId.trim():""
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^tbx-[a-z0-9-]+$/i.test(deviceId))return null
  const {data,error}=await db.from("user_profiles").select("id").eq("email",email).eq("device_fingerprint",deviceId).maybeSingle()
  if(error)throw error
  return data
}
export async function POST(request:Request){
  let body:Identity&{questionId?:unknown;choice?:unknown}
  try{body=await request.json()}catch{return NextResponse.json({error:"Invalid request"},{status:400})}
  const db=createServiceClient()
  let profile
  try{profile=await identify(db,body)}catch{return NextResponse.json({error:"Unable to verify student profile"},{status:500})}
  if(!profile)return NextResponse.json({error:"Student profile not found"},{status:401})
  const questionId=typeof body.questionId==="string"?body.questionId:""
  const choice=typeof body.choice==="string"?body.choice:""
  if(!uuid.test(questionId)||!["a","b","c","d"].includes(choice))return NextResponse.json({error:"Invalid answer"},{status:400})
  const {data:question,error:qError}=await db.from("practice_questions").select("id,correct_option,explanation,exam_id").eq("id",questionId).maybeSingle()
  if(qError||!question)return NextResponse.json({error:"Question unavailable"},{status:404})
  const {data:exam}=await db.from("practice_exams").select("published").eq("id",question.exam_id).maybeSingle()
  if(!exam?.published)return NextResponse.json({error:"Question unavailable"},{status:404})
  const {data:old,error:oldError}=await db.from("cbt_revision_progress").select("repetitions").eq("profile_id",profile.id).eq("question_id",questionId).maybeSingle()
  if(oldError)return NextResponse.json({error:"Unable to load revision progress"},{status:500})
  const correct=choice===question.correct_option
  const repetitions=correct?Math.min(1000,(old?.repetitions??0)+1):0
  const days=correct?Math.min(30,[1,3,7,14,30][Math.min(repetitions-1,4)]):1
  const dueAt=new Date(Date.now()+days*86400000).toISOString()
  const {error:writeError}=await db.from("cbt_revision_progress").upsert({profile_id:profile.id,question_id:questionId,repetitions,last_correct:correct,reviewed_at:new Date().toISOString(),due_at:dueAt},{onConflict:"profile_id,question_id"})
  if(writeError)return NextResponse.json({error:"Unable to save revision progress"},{status:500})
  return NextResponse.json({correct,correct_option:question.correct_option,explanation:question.explanation,due_at:dueAt})
}
export async function PUT(request:Request){
  let body:Identity
  try{body=await request.json()}catch{return NextResponse.json({error:"Invalid request"},{status:400})}
  const db=createServiceClient()
  let profile
  try{profile=await identify(db,body)}catch{return NextResponse.json({error:"Unable to verify student profile"},{status:500})}
  if(!profile)return NextResponse.json({error:"Student profile not found"},{status:401})
  const {data:attempts,error:aError}=await db.from("exam_attempts").select("id").eq("profile_id",profile.id).neq("status","in_progress").order("started_at",{ascending:false}).limit(100)
  if(aError)return NextResponse.json({error:"Unable to load exam history"},{status:500})
  const ids=(attempts??[]).map(a=>a.id)
  if(!ids.length)return NextResponse.json({questions:[],due:0})
  const {data:answers,error:ansError}=await db.from("exam_answers").select("question_id,selected_option,is_correct").in("attempt_id",ids).limit(1000)
  if(ansError)return NextResponse.json({error:"Unable to load saved answers"},{status:500})
  const missed=[...new Set((answers??[]).filter(a=>a.is_correct===false).map(a=>a.question_id))]
  if(!missed.length)return NextResponse.json({questions:[],due:0})
  const {data:progress,error:pError}=await db.from("cbt_revision_progress").select("question_id,due_at").eq("profile_id",profile.id).in("question_id",missed)
  if(pError)return NextResponse.json({error:"Unable to load revision schedule"},{status:500})
  const byId=new Map((progress??[]).map(p=>[p.question_id,p.due_at]))
  const now=Date.now()
  const dueIds=missed.filter(id=>!byId.has(id)||new Date(byId.get(id)!).getTime()<=now).slice(0,20)
  if(!dueIds.length)return NextResponse.json({questions:[],due:0})
  const {data:questions,error:qError}=await db.from("practice_questions").select("id,question_text,option_a,option_b,option_c,option_d,topic,exam_id").in("id",dueIds)
  if(qError)return NextResponse.json({error:"Unable to load revision questions"},{status:500})
  const examIds=[...new Set((questions??[]).map(q=>q.exam_id))]
  const {data:exams,error:eError}=await db.from("practice_exams").select("id,published").in("id",examIds)
  if(eError)return NextResponse.json({error:"Unable to verify exam availability"},{status:500})
  const allowed=new Set((exams??[]).filter(e=>e.published).map(e=>e.id))
  const eligible=(questions??[]).filter(q=>allowed.has(q.exam_id))
  return NextResponse.json({questions:eligible,due:eligible.length})
}
