import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {cookies} from "next/headers"

export const dynamic = "force-dynamic"
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}})

export async function GET(request:Request){
  try {
    const auth=await createClient()
    const {data:{user},error}=await auth.auth.getUser()
    if(error && error.name!=="AuthSessionMissingError")return reply({error:"Session unavailable"},503)
    if(!user?.email_confirmed_at||!user.email||user.is_anonymous)return reply({student:null})
    const db=createServiceClient()
    const {data:student,error:profileError}=await db.from("user_profiles")
      .select("id,name,level,faculty").eq("auth_user_id",user.id).eq("email",user.email.toLowerCase()).maybeSingle()
    if(profileError)throw profileError
    if(!student)return reply({student:null,unlinked:true})
    if(new URL(request.url).searchParams.get("view")==="welcome")return reply({student:{name:student.name}})
    const results=await db.from("exam_attempts")
      .select("submitted_at,total_questions,correct_answers,wrong_answers,time_used_seconds,exam:practice_exams(title,published)")
      .eq("profile_id",student.id).in("status",["submitted","failed"]).not("submitted_at","is",null)
      .order("submitted_at",{ascending:false}).limit(1000)
    if(results.error)throw results.error
    const attempts=results.data.map(a=>{
      const exam=Array.isArray(a.exam)?a.exam[0]:a.exam
      return {day:new Date(Date.parse(a.submitted_at)+3600000).toISOString().slice(0,10),
        title:exam?.published?exam.title:"Archived CBT", correct:a.correct_answers,total:a.total_questions,
        answered:(a.correct_answers??0)+(a.wrong_answers??0),seconds:a.time_used_seconds??0}
    })
    return reply({centre:(process.env.UNIBIX_FREE_PREVIEW==="1"||process.env.UNIBIX_CENTRE_ENABLED==="1"),student:{name:student.name,faculty:student.faculty,level:student.level},attempts})
  }catch{return reply({error:"Profile unavailable"},503)}
}

export async function DELETE(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin||request.headers.get("x-unibix-action")!=="logout")
    return reply({},403)
  const auth=await createClient()
  const {error}=await auth.auth.signOut({scope:"local"})
  if(error)return reply({},503)
  const jar=await cookies()
  jar.delete("tbx_verified_profile")
  return reply({ok:true})
}
