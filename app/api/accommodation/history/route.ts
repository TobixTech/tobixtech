import {NextRequest,NextResponse} from "next/server"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"

export const dynamic="force-dynamic"
const sessionPattern=/^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[A-Za-z0-9_-]{40,64})$/i
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const noStore={"Cache-Control":"private, no-store"}
export async function GET(req:NextRequest){
 const url=req.nextUrl
 const sessionId=url.searchParams.get("sessionId")?.trim()||""
 const accommodationId=url.searchParams.get("accommodationId")?.trim()||""
 const list=url.searchParams.get("list")==="true"
 if(!sessionPattern.test(sessionId))return NextResponse.json(
   list?{sessions:[]}:{messages:[]},{headers:noStore})
 if(!list&&!uuid.test(accommodationId))return NextResponse.json({messages:[]},{headers:noStore})
 const auth=await createClient()
 const {data:{user}}=await auth.auth.getUser()
 const ownerId=user?.email_confirmed_at?user.id:null
 const db=createServiceClient()
 const cutoff=new Date(Date.now()-7*86400000).toISOString()
 const query=db.from("chat_histories")
   .select(list?"id, accommodation_id, accommodation_name, messages, updated_at, auth_user_id":"messages,auth_user_id")
   .eq("session_id",sessionId).gte("updated_at",cutoff)
   .order("updated_at",{ascending:false}).limit(list?30:1)
 const {data,error}=await (list?query:query.eq("accommodation_id",accommodationId))
 if(error)return NextResponse.json({error:"Chat history unavailable"},{status:503,headers:noStore})
 const rows=(data||[]) as Array<Record<string,unknown>>
 // A session code is a legacy bearer identifier. If a conversation has been
 // claimed by a verified user, its data must not be exposed to another account.
 const allowed=rows.filter(row=>!row.auth_user_id||(ownerId&&row.auth_user_id===ownerId))
 if(list)return NextResponse.json({sessions:allowed.map(({auth_user_id,...rest})=>rest)},{headers:noStore})
 return NextResponse.json({messages:Array.isArray(allowed[0]?.messages)?allowed[0].messages:[]},{headers:noStore})
}
