import { createServiceClient } from "@/lib/supabase/service"
import { loadManagedStudyGuide } from "@/lib/cbt/published-study-pairs"
import { PATCH as classicSubmit, POST as classicStart, PUT as classicSave } from "@/app/api/exam-practice/[id]/attempt/route"
import { POST as classicResume } from "@/app/api/exam-practice/[id]/attempt/resume/route"
import { mobileIdentity,officialSchool,uidPattern,withMobileClassicStudent } from "@/lib/unibix/identity"
import { profileAction, ownedProfile } from "@/lib/unibix/profile"
import { campus } from "@/lib/unibix/campus"
import { toActiveAttempt,toResult } from "@/lib/unibix/shape"

export const runtime="nodejs"
export const dynamic="force-dynamic"
const uuid=(x:unknown):x is string=>typeof x==="string"&&uidPattern.test(x)
const opt=(x:unknown):x is string=>typeof x==="string"&&/^[abcd]$/.test(x)
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x)
const mode=()=>process.env.UNIBIX_MOBILE_MODE
const schoolApiEnabled=()=>mode()==="pilot"||mode()==="live"
const pilotAllowed=(email:string)=>mode()==="live"||(process.env.UNIBIX_PILOT_EMAILS??"").split(",").some(s=>s.trim().toLowerCase()===email)
const mobileReply=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const bad=(status=400)=>mobileReply({error:"Unable to complete the mobile request."},status)
export function GET(){return schoolApiEnabled()?mobileReply({mobile:1}):bad(503)}

export async function POST(request:Request){
  if(!schoolApiEnabled())return bad(503)
  if(request.headers.get("origin")||Number(request.headers.get("content-length"))>32_768)return bad()
  try{
    const id=await mobileIdentity(request)
    if(!id)return bad(401)
    if(!pilotAllowed(id.email))return bad(403)
    const raw=await request.text()
    if(raw.length>32_768)return bad()
    let v:unknown
    try{v=JSON.parse(raw)}catch{return bad()}
    if(!object(v)||typeof v.action!=="string")return bad()
    const db=createServiceClient()
    const action=v.action
    if(action==="profile"||action==="complete-profile"||action==="update-profile"){
      const result=await profileAction(db,id,action,v.p_name)
      return result.status===200?mobileReply(result.profile):bad(result.status)
    }
    const owner=await ownedProfile(db,id)
    if(!owner||owner.auth_user_id!==id.userId)return bad(403)

    if(action==="campus-list"||action==="campus-detail"){
      if(!["news","talk","housing"].includes(String(v.p_section))||(action==="campus-detail"&&!uuid(v.p_id)))return bad()
      return mobileReply(await campus(db,v.p_section as "news"|"talk"|"housing",action==="campus-detail"?String(v.p_id):undefined))
    }
    if(action==="guide-list"){
      const {data,error}=await db.from("learning_publication_pairs")
        .select("slug,resource:student_resources!inner(is_published,school,course_code,title,description,file_type)")
        .eq("resource.is_published",true).eq("resource.school",officialSchool)
        .eq("resource.file_type","study_guide").order("created_at",{ascending:false}).limit(50)
      if(error)throw error
      return mobileReply((data??[]).flatMap(row=>{
        const r=Array.isArray(row.resource)?row.resource[0]:row.resource
        return r&&/^[a-z0-9-]{1,90}$/.test(row.slug)?[{id:row.slug,title:String(r.title).slice(0,200),
          code:String(r.course_code||"Study"),summary:String(r.description||"Read the campus study guide.").slice(0,300)}]:[]
      }))
    }
    if(action==="guide"){
      if(typeof v.p_id!=="string"||!/^[a-z0-9-]{1,90}$/.test(v.p_id))return bad()
      const {data,error}=await db.from("learning_publication_pairs").select("slug,resource:student_resources!inner(school,is_published)")
        .eq("slug",v.p_id).eq("resource.school",officialSchool).eq("resource.is_published",true).maybeSingle()
      if(error)throw error
      if(!data)return bad(404)
      const loaded=await loadManagedStudyGuide(v.p_id)
      if(!loaded.registered||!loaded.guide)return bad(404)
      const {guide}=loaded
      return mobileReply({id:v.p_id,code:guide.code,title:guide.title,summary:"Read the campus study guide.",
        chapters:guide.sections.slice(0,45).map(s=>({title:s.topic,body:[s.lesson,...(s.detail??[]),s.example,
          ...(s.check?["Check yourself: "+s.check.prompt,"Answer: "+s.check.answer]:[])].join("\n\n")}))})
    }
    if(action==="exam-list"){
      const {data,error}=await db.from("practice_exams").select("id,title,course_code,is_frozen").eq("school",officialSchool)
        .eq("published",true).gte("total_questions",1).order("created_at",{ascending:false}).limit(50)
      if(error)throw error
      return mobileReply((data??[]).map(e=>({id:e.id,title:e.title,code:e.course_code||"CBT",frozen:e.is_frozen===true,visual:false})))
    }
    if(!["start","save","submit"].includes(action)||!uuid(v.p_exam))return bad()
    const examId=v.p_exam
    const {data:exam,error:examError}=await db.from("practice_exams").select("id,published,is_frozen").eq("school",officialSchool)
      .eq("id",examId).eq("published",true).maybeSingle()
    if(examError)throw examError
    if(!exam)return bad(404)
    const context={params:Promise.resolve({id:examId})}
    const wrap=(method:string,data:object)=>new Request("https://tobixfuoye.com.ng/api/unibix/v1",
      {method,headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})
    return await withMobileClassicStudent({id:owner.id,email:id.email,name:owner.name},async()=>{
      const {data:questions,error}=await db.from("practice_questions").select("id,question_text,option_a,option_b,option_c,option_d")
        .eq("exam_id",examId).order("id").limit(201)
      if(error)throw error
      if(!questions?.length||questions.length>200)return bad(422)
      const {count,error:visualError}=await db.from("practice_question_visuals").select("id",{count:"exact",head:true})
        .in("question_id",questions.map(q=>q.id))
      if(visualError)throw visualError
      if(count)return mobileReply({error:"Practise this set on TobixFuoye to see its question figures."},422)
      const resume=(attemptId?:string)=>classicResume(wrap("POST",attemptId?{attemptId}:{}),context)
      if(action==="start"){
        // Resume a previously saved attempt before creating a new one.
        let result:Response=await resume()
        if(!result.ok)return bad(result.status)
        let payload=await result.json()
        if(!payload?.attempt){
          if(exam.is_frozen)return bad(423)
          result=await classicStart(wrap("POST",{}),context)
          if(!result.ok)return bad(result.status)
          payload=await result.json()
          if(!uuid(payload?.attempt?.id))return bad(503)
          result=await resume(payload.attempt.id)
          if(!result.ok)return bad(result.status)
          payload=await result.json()
        }
        return mobileReply(toActiveAttempt(examId,payload,questions))
      }
      if(!uuid(v.p_attempt))return bad()
      const attemptId=v.p_attempt
      const result=await resume(attemptId)
      if(!result.ok)return bad(result.status)
      const state=await result.json()
      if(!state?.attempt||state.attempt.id!==attemptId)return bad(404)
      if(action==="submit"&&state.attempt.status!=="in_progress")return mobileReply(toResult(attemptId,state.result))
      if(state.attempt.status!=="in_progress")return bad(409)
      const active=toActiveAttempt(examId,state,questions)
      if(action==="save"){
        if(!uuid(v.p_question)||!opt(v.p_option)||!questions.some(q=>q.id===v.p_question))return bad()
        const saved=await classicSave(wrap("PUT",{attemptId,answers:{...active.answers,[v.p_question]:v.p_option}}),context)
        if(!saved.ok)return bad(saved.status)
        const reread=await resume(attemptId)
        return reread.ok?mobileReply(toActiveAttempt(examId,await reread.json(),questions)):bad(reread.status)
      }
      const submitted=await classicSubmit(wrap("PATCH",{attemptId,answers:active.answers}),context)
      if(!submitted.ok&&submitted.status!==409)return bad(submitted.status)
      const finished=await resume(attemptId)
      if(!finished.ok)return bad(finished.status)
      const review=await finished.json()
      if(review?.attempt?.status==="in_progress"||!review?.result)return bad(409)
      return mobileReply(toResult(attemptId,review.result))
    })
  }catch{return bad(503)}
}
