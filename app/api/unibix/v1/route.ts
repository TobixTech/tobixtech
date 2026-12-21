import {saveChanges} from "@/lib/cbt/save-changes"
import {publicQuestions} from "@/lib/unibix/shape"
import {compactSave,paperRevision} from "@/lib/unibix/compact-attempt"
import { launchEnabled } from "@/lib/unibix/launch-controls"
import { aiReplyApi, isAiReplyAction } from "@/lib/unibix/ai-reply-api"
import { trackUniBix } from "@/lib/unibix/analytics"
import { isPushAction,pushApi } from "@/lib/unibix/push-api"
import { createServiceClient } from "@/lib/supabase/service"
import { guideApi } from "@/lib/unibix/study-v11"
import { examCataloguePage } from "@/lib/unibix/exam-list-v11"
import { isTalkAction,talkApi } from "@/lib/unibix/talk-v11"
import { isRoommatesAction, roommatesApi } from "@/lib/unibix/roommates-v12"
import { isAccommodationPaymentsAction, accommodationPaymentsApi } from "@/lib/unibix/accommodation-payments-v12"
import { isAccommodationBookingAction, accommodationBookingApi } from "@/lib/unibix/accommodation-booking-v12"
import { isTobixAiAction, tobixAiApi } from "@/lib/unibix/tobix-ai-v12"
import { isOfflineCbtAction, offlineCbtApi } from "@/lib/unibix/offline-cbt-v12"
import { cbtHistory } from "@/lib/unibix/cbt-history-v12"
import { isHostelReportAction, hostelReportApi } from "@/lib/unibix/hostel-report-v12"
import { isRoomReviewAction, roomReviewsApi } from "@/lib/unibix/room-reviews-v12"
import { isAppSupportAction, appSupportApi } from "@/lib/unibix/app-support-v12"
import { PATCH as classicSubmit, POST as classicStart } from "@/app/api/exam-practice/[id]/attempt/route"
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

    if(action==="plus" && (process.env.UNIBIX_FREE_PREVIEW==="1"||process.env.UNIBIX_CENTRE_ENABLED==="1")){
      return await (await import("@/lib/revenue/service")).service(id,v)
    }
    if(action==="study-sync"){
      const {rows,cursor}=v
      if(!Array.isArray(rows)||rows.length>100||typeof cursor!=="number"||!Number.isSafeInteger(cursor)||cursor<0||
        rows.some(x=>!object(x)||typeof x.day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(x.day)||typeof x.event!=="string"||x.event.length>110))return bad()
      const {data,error}=await db.rpc("study_sync",{p_owner:id.userId,p_cursor:cursor,p_rows:rows})
      return error||!Array.isArray(data)?bad(503):mobileReply({rows:data})
    }
    const campusHousing=(action==="campus-list"||action==="campus-detail")&&v.p_section==="housing"
    const housingAction=campusHousing||isRoommatesAction(action)||isAccommodationPaymentsAction(action)||
      isAccommodationBookingAction(action)||isHostelReportAction(action)||isRoomReviewAction(action)
    if(housingAction&&!await launchEnabled("accommodations",db))
      return mobileReply({error:"Accommodation in UniBix is paused."},404)

    if(action==="campus-list"||action==="campus-detail"){
      if(!["news","talk","housing"].includes(String(v.p_section))||(action==="campus-detail"&&!uuid(v.p_id)))return bad()
      return mobileReply(await campus(db,v.p_section as "news"|"talk"|"housing",action==="campus-detail"?String(v.p_id):undefined))
    }
    if(isPushAction(action))return await pushApi(db,id.userId,action,v)
    if(isTalkAction(action)) return await talkApi(db,id,owner,action,v)
    if(isRoommatesAction(action)) return await roommatesApi(db,id,owner,action,v)
    if(isAccommodationPaymentsAction(action)) return await accommodationPaymentsApi(db,id,owner,action,v)
    if(isAccommodationBookingAction(action)) return await accommodationBookingApi(db,id,owner,action,v)
    if(isAiReplyAction(action)) return await aiReplyApi(db,id.userId,v)
    if(isTobixAiAction(action)) return await tobixAiApi(db,id,owner,action,v,request.signal,request.headers.get("accept")==="application/x-ndjson")
    if(isOfflineCbtAction(action)) return await offlineCbtApi(db,id,owner,action,v)
    if(action==="cbt-history")return mobileReply(await cbtHistory(db,owner.id))
    if(isHostelReportAction(action))return await hostelReportApi(db,id,owner,action,v)
    if(isRoomReviewAction(action))return await roomReviewsApi(db,id,owner,action,v)
    if(isAppSupportAction(action))return await appSupportApi(db,id,owner,action,v)
    if(action==="guide-list"||action==="guide"||action==="guide-page"){
      const response=await guideApi(db,action,v,id.userId)
      if(action==="guide"&&response.ok)trackUniBix("guide_open")
      return response
    }
    if(action==="exam-page"){
      const page=await examCataloguePage(db,v)
      return page?mobileReply(page):bad()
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
        const explicit=v.p_attempt
        if(explicit!==undefined&&!uuid(explicit))return bad()
        let result:Response=await resume(typeof explicit==="string"?explicit:undefined)
        if(!result.ok)return bad(result.status)
        let payload=await result.json()
        let created=false
        if(typeof explicit==="string"&&(!payload?.attempt||payload.attempt.id!==explicit||payload.attempt.status!=="in_progress"))return bad(409)
        if(!payload?.attempt){
          if(exam.is_frozen)return bad(423)
          result=await classicStart(wrap("POST",{}),context)
          if(!result.ok)return bad(result.status)
          payload=await result.json()
          if(!uuid(payload?.attempt?.id))return bad(503)
          created=result.status===201
          result=await resume(payload.attempt.id)
          if(!result.ok)return bad(result.status)
          payload=await result.json()
        }
        const paper=toActiveAttempt(examId,payload,questions)
        const reply=mobileReply(v.p_compact===true?{...paper,revision:paperRevision(paper.questions)}:paper)
        if(created)trackUniBix("cbt_start")
        return reply
      }
      if(!uuid(v.p_attempt))return bad()
      const attemptId=v.p_attempt
      if(action==="save"){
        const changes=v.p_changes??(uuid(v.p_question)&&opt(v.p_option)?{[v.p_question]:v.p_option}:null)
        if(!object(changes)||Object.values(changes).some(x=>!opt(x)))return bad()
        if(v.p_revision!==undefined&&v.p_revision!==paperRevision(publicQuestions(questions)))return bad(409)
        const saved=await saveChanges(db,owner.id,examId,attemptId,changes)
        if(!("state" in saved))return bad(saved.status)
        return mobileReply(compactSave(toActiveAttempt(examId,saved.state,questions),v.p_revision))
      }
      const result=await resume(attemptId)
      if(!result.ok)return bad(result.status)
      const state=await result.json()
      if(!state?.attempt||state.attempt.id!==attemptId)return bad(404)
      if(action==="submit"&&state.attempt.status!=="in_progress")return mobileReply(toResult(attemptId,state.result))
      if(state.attempt.status!=="in_progress")return bad(409)
      const active=toActiveAttempt(examId,state,questions)
      const submitted=await classicSubmit(wrap("PATCH",{attemptId,answers:active.answers}),context)
      if(!submitted.ok&&submitted.status!==409)return bad(submitted.status)
      const finished=await resume(attemptId)
      if(!finished.ok)return bad(finished.status)
      const review=await finished.json()
      if(review?.attempt?.status==="in_progress"||!review?.result)return bad(409)
      const reply=mobileReply(toResult(attemptId,review.result))
      if(submitted.ok)trackUniBix("cbt_submit")
      return reply
    })
  }catch{return bad(503)}
}
