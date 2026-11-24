import {NextRequest,NextResponse} from "next/server"
import {createServiceClient} from "@/lib/supabase/service"
import {queueNotification} from "@/lib/notifications/queue"
import {isAuthorizedCron} from "@/lib/notifications/cron-auth"
export const runtime="nodejs"
export const dynamic="force-dynamic"
export const maxDuration=60

export async function GET(request:NextRequest){
 if(!isAuthorizedCron(request))return NextResponse.json({error:"Forbidden"},{status:403})
 const db=createServiceClient()
 const {data:due,error}=await db.from("cbt_revision_progress").select("profile_id,question_id,due_at")
   .lte("due_at",new Date().toISOString()).order("due_at",{ascending:true}).limit(300)
 if(error)return NextResponse.json({error:"Revision schedule unavailable"},{status:503})
 const counts=new Map<string,number>()
 for(const item of due||[])counts.set(item.profile_id,(counts.get(item.profile_id)||0)+1)
 if(!counts.size)return NextResponse.json({eligible:0,queued:0})
 const {data:students,error:studentError}=await db.from("user_profiles").select("id,email,name").in("id",[...counts.keys()])
 if(studentError)return NextResponse.json({error:"Unable to load recipient profiles"},{status:503})
 let queued=0
 const day=new Date().toISOString().slice(0,10)
 for(const student of students||[]){
  if(!student.email)continue
  const number=counts.get(student.id)||0
  const result=await queueNotification({
   recipientEmail:student.email,eventType:"cbt_revision",
   subject:"🎯 Your TobixFuoye revision is ready",
   payload:{name:student.name||"Student",title:"Time for a quick revision 📚",
    message:`You have ${number} question${number===1?"":"s"} ready to revisit. A short practice session can help you improve.`,
    url:"https://tobixfuoye.com.ng/exam-practice/revision"},
   idempotencyKey:`cbt-revision:${student.id}:${day}`
  })
  if(result.queued)queued++
 }
 return NextResponse.json({eligible:counts.size,queued},{headers:{"Cache-Control":"no-store"}})
}
