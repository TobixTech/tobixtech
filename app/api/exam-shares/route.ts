import {NextRequest,NextResponse} from "next/server"
import {createServiceClient} from "@/lib/supabase/service"
import {BASE,CODE,UUID,examPublished,hmac,newCode,shortUrl,verifiedOwner,visitorToken} from "@/lib/exam-shares"

export const dynamic="force-dynamic"
const CHANNELS=new Set(["whatsapp","snapchat","facebook","telegram","x","native","copy"])
export async function GET(request:NextRequest){
  const id=request.nextUrl.searchParams.get("examId")||""
  if(!UUID.test(id))return NextResponse.json({error:"Invalid exam ID"},{status:400})
  const db=createServiceClient()
  const {data,error}=await db.from("exam_share_links").select("share_count,unique_visits,new_profiles").eq("exam_id",id).limit(200)
  if(error)return NextResponse.json({shares:0,visitors:0,newProfiles:0},{status:503})
  return NextResponse.json({shares:(data||[]).reduce((n,v)=>n+Number(v.share_count),0),
    visitors:(data||[]).reduce((n,v)=>n+Number(v.unique_visits),0),
    newProfiles:(data||[]).reduce((n,v)=>n+Number(v.new_profiles),0)},{headers:{"Cache-Control":"no-store"}})
}
export async function POST(request:NextRequest){
  let payload:Record<string,unknown>
  try{payload=await request.json()}catch{return NextResponse.json({error:"Invalid JSON"},{status:400})}
  const id=typeof payload.examId==="string"?payload.examId:""
  const channel=typeof payload.channel==="string"?payload.channel:""
  if(!UUID.test(id)||!(CHANNELS.has(channel)||channel==="prepare"))return NextResponse.json({error:"Invalid exam or channel"},{status:400})
  const examKind=await examPublished(id)
  if(!examKind)return NextResponse.json({error:"This exam is not published"},{status:404})
  const db=createServiceClient()
  const owner=await verifiedOwner()
  const query=db.from("exam_share_links").select("id,code,share_count,unique_visits,new_profiles").eq("exam_id",id).eq("exam_kind",examKind)
  const existing=owner?await query.eq("owner_profile_id",owner).maybeSingle():await query.is("owner_profile_id",null).maybeSingle()
  if(existing.error)return NextResponse.json({error:"Share system unavailable"},{status:503})
  let link=existing.data
  if(!link){
    for(let attempt=0;attempt<4;attempt++){
      const {data,error}=await db.from("exam_share_links").insert({code:newCode(),exam_id:id,exam_kind:examKind,owner_profile_id:owner}).select("id,code,share_count,unique_visits,new_profiles").single()
      if(data){link=data;break}
      if(error?.code!=="23505"){return NextResponse.json({error:"Couldn't create share link"},{status:503})}
      const again=owner?await db.from("exam_share_links").select("id,code,share_count,unique_visits,new_profiles").eq("exam_id",id).eq("exam_kind",examKind).eq("owner_profile_id",owner).maybeSingle():await db.from("exam_share_links").select("id,code,share_count,unique_visits,new_profiles").eq("exam_id",id).eq("exam_kind",examKind).is("owner_profile_id",null).maybeSingle()
      if(again.data){link=again.data;break}
    }
    if(!link)return NextResponse.json({error:"Could not generate short link"},{status:503})
  }
  const visitor=await visitorToken()
  let recorded=false
  if(channel!=="prepare"){
    const slot=Math.floor(Date.now()/900000)
    const {error}=await db.from("exam_share_actions").insert({link_id:link.id,visitor_hash:hmac(visitor.token),channel,slot})
    if(error&&error.code!=="23505")console.error("[exam-share] action not recorded",error.code)
    recorded=!error
  }
  const response=NextResponse.json({url:shortUrl(link.code),code:link.code,channel,shares:Number(link.share_count)+(recorded?1:0)},
    {headers:{"Cache-Control":"no-store"}})
  if(visitor.created)response.cookies.set("tbx_share_visitor",visitor.token,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:60*60*24*365})
  return response
}
