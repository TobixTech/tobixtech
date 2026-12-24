import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { uidPattern } from "@/lib/unibix/identity"
import { z } from "zod"

export const dynamic = "force-dynamic"
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}})
const id=z.string().regex(uidPattern)
const payload=z.discriminatedUnion("action",[
  z.object({action:z.literal("list"),roundId:id,offset:z.number().int().min(0).max(100_000)}).strict(),
  z.object({action:z.literal("detail"),roundId:id,attemptId:id}).strict(),
  z.object({action:z.literal("award-ai"),roundId:id,attemptId:id,units:z.number().int().min(1).max(20),confirm:z.literal(true)}).strict(),
])
function participant(value:any) {
  // Don't expose internal account IDs, emails or authentication metadata to the browser.
  return {attemptId:value.attemptId,label:value.label,track:value.track,trackKind:value.trackKind,prizeEligible:value.prizeEligible,startedAt:value.startedAt,deadline:value.deadline,
    submittedAt:value.submittedAt,score:value.score,total:value.total,status:value.status,rank:value.rank,elapsedSeconds:value.elapsedSeconds,signalCount:value.signalCount,answersAvailable:value.answersAvailable}
}
async function boundedBody(request:Request) {
  if(!request.body||Number(request.headers.get("content-length"))>4096)return null
  const reader=request.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true})
  let bytes=0,raw=""
  try {for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>4096){await reader.cancel();return null}raw+=decoder.decode(value,{stream:true})}
    return JSON.parse(raw+decoder.decode())
  } catch{return null}
}
export async function POST(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin||request.headers.get("sec-fetch-site")==="cross-site")return reply({error:"Forbidden."},403)
  try{
    const auth=await createClient()
    const {data:{user},error}=await auth.auth.getUser()
    if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))return reply({error:"Staff access only."},403)
    const parsed=payload.safeParse(await boundedBody(request))
    if(!parsed.success)return reply({error:"Invalid challenge report request."},400)
    const input=parsed.data,db=createServiceClient()
    if(input.action==="award-ai"){
      const result=await db.rpc("unibix_cbt_award_ai",{p_actor:user.id,p_round:input.roundId,p_attempt:input.attemptId,p_units:input.units})
      if(result.error){
        const errors:Record<string,string>={invalid_ai_award:"Enter a valid award amount.",award_round_not_closed:"Close this challenge before awarding credits.",award_not_winner:"Only reviewed official-lane rank-one scored submissions are eligible.",award_already_granted:"AI credits have already been granted to this recipient for this challenge.",award_meter_inactive:"AI metering is inactive. No credits awarded.","verified account required":"The recipient no longer has a verified account."}
        const message=errors[result.error.message]
        return reply({error:message??"Could not confirm the award. Refresh the report before retrying."},message?409:503)
      }
      const v=result.data
      if(!v?.awardedAt)return reply({error:"Award confirmation unavailable. Refresh before retrying."},503)
      return reply({aiAward:{units:v.units,awardedAt:v.awardedAt},alreadyAwarded:v.alreadyAwarded===true})
    }
    if(input.action==="list"){
      const result=await db.rpc("unibix_cbt_admin_report",{p_round:input.roundId,p_offset:input.offset,p_limit:25})
      if(result.error)return reply({error:"Could not load this challenge report."},503)
      const value=result.data
      if(!value?.round)return reply({error:"Challenge not found."},404)
      const round=value.round,summary=value.summary
      const rows=Array.isArray(value.rows)?value.rows.map(participant):[]
      const awards=rows.length?await db.from("unibix_cbt_ai_awards").select("attempt_id,units,awarded_at").eq("round_id",input.roundId).in("attempt_id",rows.map((row:any)=>row.attemptId)):null
      if(awards?.error)return reply({error:"Could not verify AI award status."},503)
      const byAttempt=new Map((awards?.data??[]).map((a:any)=>[a.attempt_id,{units:a.units,awardedAt:a.awarded_at}]))
      return reply({round:{id:round.id,title:round.title,state:round.state,ended_at:round.ended_at,paused_at:round.paused_at,effective_closes_at:round.effective_closes_at,opens_at:round.opens_at,closes_at:round.closes_at},
        summary:{attempts:summary?.attempts,submitted:summary?.submitted,ongoing:summary?.ongoing,expired:summary?.expired},
        rows:rows.map((row:any)=>({...row,aiAward:byAttempt.get(row.attemptId)??null})),total:value.total,pageSize:25,leaderboardPublished:value.leaderboardPublished===true,rewardCount:Number.isInteger(value.rewardCount)?value.rewardCount:0})
    }
    const current=await db.from("unibix_cbt_rounds").select("state").eq("id",input.roundId).maybeSingle()
    if(current.error)return reply({error:"Could not load the challenge status."},503)
    if(!current.data)return reply({error:"Challenge not found."},404)
    const closed=current.data.state==="closed"
    const result=await db.rpc("unibix_cbt_admin_attempt",{p_round:input.roundId,p_attempt:input.attemptId})
    if(result.error)return reply({error:"Could not load this attempt report."},503)
    const value=result.data
    if(!value)return reply({error:"Attempt not found in this challenge."},404)
    const award=await db.from("unibix_cbt_ai_awards").select("units,awarded_at").eq("round_id",input.roundId).eq("attempt_id",input.attemptId).maybeSingle()
    if(award.error)return reply({error:"Could not verify AI award status."},503)
    return reply({...participant(value),aiAward:award.data?{units:award.data.units,awardedAt:award.data.awarded_at}:null,signals:Array.isArray(value.signals)?value.signals.map((s:any)=>({kind:s.kind,count:s.count})):[],questions:Array.isArray(value.questions)?value.questions.map((q:any)=>({
      position:q.position,prompt:q.prompt,options:q.options,selectedOption:q.selectedOption,correctOption:closed?q.correctOption:null,isCorrect:closed?q.isCorrect:null
    })):[]})
  }catch{return reply({error:"Could not load the challenge report."},503)}
}
