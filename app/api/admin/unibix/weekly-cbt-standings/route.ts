import { readWeeklyLaunch } from "@/lib/unibix/launch-controls"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { uidPattern } from "@/lib/unibix/identity"

export const dynamic = "force-dynamic"
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}})

export async function POST(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin ||
     request.headers.get("sec-fetch-site")==="cross-site")return reply({error:"Forbidden."},403)
  const action=new URL(request.url).searchParams.get("action")
  if(action!=="status"&&action!=="publish"&&action!=="unpublish"&&action!=="award-airtime")return reply({error:"Invalid action."},400)
  try{
    const auth=await createClient()
    const {data:{user},error}=await auth.auth.getUser()
    if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))return reply({error:"Forbidden."},403)
    const db=createServiceClient()
    const { roundId }=await readWeeklyLaunch(db)
    if(!roundId)return reply({error:"No challenge has been scheduled."},404)
    const review=await db.rpc("unibix_cbt_builder_review",{p_round:roundId})
    if(review.error)return reply({error:"Could not load challenge review status."},503)
    const builder=review.data??null
    const giftId=process.env.UNIBIX_WEEKLY_CBT_AIRTIME_GIFT_ID??""
    const maxWinners=Number(process.env.UNIBIX_WEEKLY_CBT_AIRTIME_MAX_WINNERS)
    const rewardEnabled=!builder&&uidPattern.test(giftId)&&Number.isInteger(maxWinners)&&maxWinners>=1&&maxWinners<=30
    if(action==="award-airtime"){
      if(builder)return reply({error:"Builder rounds require separate reviewed prize configuration; no airtime has been assigned."},409)
      if(!rewardEnabled)return reply({error:"Configure the airtime gift and winner limit first."},409)
      if(request.headers.get("x-unibix-confirm")!=="award-airtime")return reply({error:"Confirm this airtime award first."},400)
      const result=await db.rpc("unibix_cbt_assign_airtime",{p_actor:user.id,p_round:roundId,p_gift:giftId,p_winner_limit:maxWinners})
      if(result.error){
        const errors:Record<string,string>={
          WEEKLY_REWARD_ROUND_NOT_CLOSED:"Close the round first.",
          WEEKLY_REWARD_STANDINGS_HIDDEN:"Publish standings before assigning airtime.",
          WEEKLY_REWARD_TIE_OVER_LIMIT:"The tie exceeds the confirmed winner limit. Review the airtime budget first.",
          WEEKLY_REWARD_NO_WINNERS:"There are no scored submissions.",
          WEEKLY_REWARD_AIRTIME_REQUIRED:"Choose an active airtime gift.",
          WEEKLY_REWARD_ALREADY_ASSIGNED:"A different gift was already assigned for this round.",
          DROP_DISABLED:"Drops must be enabled before assigning airtime.",
          DROP_ALREADY_AWARDED:"A winner has a recent or open Drop. No rewards were assigned by this request.",
          DROP_OUT_OF_STOCK:"The gift does not have enough stock for all tied winners.",
          DROP_RECIPIENT_UNAVAILABLE:"A winner’s account is unavailable. No rewards were assigned by this request.",
        }
        const message=Object.hasOwn(errors,result.error.message)?errors[result.error.message]:undefined
        return reply({error:message??"Could not confirm the airtime assignment."},message?409:503)
      }
      return reply(result.data)
    }
    const r=await db.from("unibix_cbt_rounds").select("title,state,closes_at,ended_at,paused_at,effective_closes_at").eq("id",roundId).maybeSingle()
    if(r.error||!r.data)return reply({error:"Could not load the round."},503)
    const originalDeadlinePassed=Date.parse(r.data.closes_at)<=Date.now()
    const closedByClock=r.data.state==="closed"?Date.parse(r.data.ended_at??r.data.effective_closes_at??r.data.closes_at)<=Date.now():!r.data.paused_at&&Date.parse(r.data.effective_closes_at??r.data.closes_at)<=Date.now()
    if(action==="publish"){
      if(request.headers.get("x-unibix-confirm")!=="release-standings")return reply({error:"Confirm release of standings first."},400)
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
    let reward=null
    if(rewardEnabled){
      const [gift,assigned]=await Promise.all([
        db.from("drops_gifts").select("title").eq("id",giftId).eq("kind","airtime").eq("is_active",true).maybeSingle(),
        db.from("unibix_cbt_airtime_rewards").select("awarded_count").eq("round_id",roundId).maybeSingle(),
      ])
      if(gift.error||assigned.error)return reply({error:"Could not load airtime reward status."},503)
      if(gift.data||assigned.data)reward={giftTitle:gift.data?.title??null,maxWinners,awarded:assigned.data?.awarded_count??0}
    }
    return reply({title:r.data.title,state:r.data.paused_at?"paused":r.data.state,closedByClock,originalDeadlinePassed,published:Boolean(release.data),submissions:builder?.submissions??attempts.count??0,reward,builder:builder?{signals:builder.signals??[]}:null})
  }catch{return reply({error:"Could not confirm this action."},503)}
}
