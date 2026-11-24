import {NextResponse} from "next/server"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {queueNotification} from "@/lib/notifications/queue"
const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
export async function POST(request:Request){
 const auth=await createClient()
 const {data:{user},error:authError}=await auth.auth.getUser()
 if(authError||!user?.email||!user.email_confirmed_at)
   return NextResponse.json({error:"Verify your email to send notifications"},{status:401})
 let body:Record<string,unknown>
 try{body=await request.json()}catch{return NextResponse.json({error:"Invalid request"},{status:400})}
 const senderId=typeof body.senderId==="string"?body.senderId:""
 const recipientId=typeof body.recipientId==="string"?body.recipientId:""
 if(!uuid.test(senderId)||!uuid.test(recipientId)||senderId===recipientId)
   return NextResponse.json({error:"Invalid conversation participants"},{status:400})
 const db=createServiceClient()
 const {data:sender,error}=await db.from("agreement_codes")
  .select("id,group_id,occupant_name,occupant_email").eq("id",senderId).maybeSingle()
 if(error)return NextResponse.json({error:"Conversation lookup unavailable"},{status:503})
 if(!sender?.group_id||sender.occupant_email?.trim().toLowerCase()!==user.email.toLowerCase())
   return NextResponse.json({error:"Not authorized for this conversation"},{status:403})
 const {data:recipient,error:recipientError}=await db.from("agreement_codes")
  .select("id,group_id,occupant_email").eq("id",recipientId).eq("group_id",sender.group_id).maybeSingle()
 if(recipientError)return NextResponse.json({error:"Recipient lookup unavailable"},{status:503})
 if(!recipient?.occupant_email)return NextResponse.json({ok:true,skipped:true})
 const window=Math.floor(Date.now()/300000) // at most once per pair per five-minute window
 const result=await queueNotification({
  recipientEmail:recipient.occupant_email,eventType:"occupant_message",
  subject:"💬 New message in your roommate conversation",
  payload:{name:"Student",title:"A roommate conversation has an update",
   message:"Open your booking page to read the latest message from your roommate.",
   url:"https://tobixfuoye.com.ng/accommodation/roommate"},
  idempotencyKey:`roommate:${sender.id}:${recipient.id}:${window}`
 })
 if(!result.queued)return NextResponse.json({error:"Notification service unavailable"},{status:503})
 return NextResponse.json({ok:true,queued:true},{headers:{"Cache-Control":"no-store"}})
}
