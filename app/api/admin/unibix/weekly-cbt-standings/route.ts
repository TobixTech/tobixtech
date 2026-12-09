import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { uidPattern } from "@/lib/unibix/identity"

export const dynamic = "force-dynamic"
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}})

export async function POST(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin ||
     request.headers.get("sec-fetch-site")==="cross-site")return reply({error:"Forbidden."},403)
  if(process.env.UNIBIX_WEEKLY_CBT_ENABLED!=="1")return reply({error:"Weekly CBT is disabled."},404)
  const roundId=process.env.UNIBIX_WEEKLY_CBT_ROUND_ID??""
  if(!uidPattern.test(roundId))return reply({error:"No pilot round configured."},404)
  const action=new URL(request.url).searchParams.get("action")
  if(action!=="status"&&action!=="publish"&&action!=="unpublish")return reply({error:"Invalid action."},400)
  try{
    const auth=await createClient()
    const {data:{user},error}=await auth.auth.getUser()
    if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))return reply({error:"Forbidden."},403)
    const db=createServiceClient()
    const r=await db.from("unibix_cbt_rounds").select("title,state,closes_at").eq("id",roundId).maybeSingle()
    if(r.error||!r.data)return reply({error:"Could not load the round."},503)
    const closedByClock=Date.parse(r.data.closes_at)<=Date.now()
    if(action==="publish"){
      if(!closedByClock||r.data.state==="draft")return reply({error:"Wait until the round has ended."},409)
      if(r.data.state==="open"){
        const close=await db.from("unibix_cbt_rounds").update({state:"closed"}).eq("id",roundId).eq("state","open")
        if(close.error)return reply({error:"Could not close the round."},503)
      }
      const published=await db.from("unibix_cbt_leaderboard_releases")
        .upsert({round_id:roundId},{onConflict:"round_id",ignoreDuplicates:true})
      if(published.error)return reply({error:"Could not confirm publication."},503)
      return reply({published:true})
    }
    if(action==="unpublish"){
      const result=await db.from("unibix_cbt_leaderboard_releases").delete().eq("round_id",roundId)
      return result.error?reply({error:"Could not confirm withdrawal."},503):reply({published:false})
    }
    const [release,attempts]=await Promise.all([
      db.from("unibix_cbt_leaderboard_releases").select("released_at").eq("round_id",roundId).maybeSingle(),
      db.from("unibix_cbt_round_attempts").select("id",{count:"exact",head:true}).eq("round_id",roundId).not("submitted_at","is",null),
    ])
    if(release.error||attempts.error)return reply({error:"Could not verify standings status."},503)
    return reply({title:r.data.title,state:r.data.state,closedByClock,published:Boolean(release.data),submissions:attempts.count??0})
  }catch{return reply({error:"Could not confirm this action."},503)}
}
