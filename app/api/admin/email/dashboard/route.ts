import {NextResponse} from "next/server"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {hasTrustedAdminRole} from "@/lib/admin-role"
export const dynamic="force-dynamic"
export async function GET(){
  const auth=await createClient()
  const {data:{user},error:authError}=await auth.auth.getUser()
  if(authError||!hasTrustedAdminRole(user))return NextResponse.json({error:"Forbidden"},{status:403})
  const db=createServiceClient()
  const [queue,pending,failed,sent,subscriptions]=await Promise.all([
    db.from("notification_outbox").select("id,event_type,recipient_email,subject,status,attempts,created_at,sent_at")
     .order("created_at",{ascending:false}).limit(25),
    db.from("notification_outbox").select("id",{count:"exact",head:true}).in("status",["pending","sending"]),
    db.from("notification_outbox").select("id",{count:"exact",head:true}).eq("status","failed"),
    db.from("notification_outbox").select("id",{count:"exact",head:true}).eq("status","sent"),
    db.from("email_preferences").select("id",{count:"exact",head:true}).eq("opted_in",true).eq("consent_source","student_opt_in")
  ])
  if([queue,pending,failed,sent,subscriptions].some(x=>x.error))
    return NextResponse.json({error:"Email Studio v2 migration is not yet available"},{status:503})
  return NextResponse.json({stats:{
    pending:pending.count||0,failed:failed.count||0,sent:sent.count||0,subscribers:subscriptions.count||0
  },events:queue.data||[]},{headers:{"Cache-Control":"no-store"}})
}
