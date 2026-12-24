import { readWeeklyLaunch, readLaunchState } from "@/lib/unibix/launch-controls"
import { createServiceClient } from "@/lib/supabase/service"
import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { WeeklyCbtWeb } from "./weekly-cbt-web"
import { ChallengeHero, ChallengeSteps } from "./challenge-presentation"
import type { PublicRound } from "./challenge-model"
import styles from "./weekly-cbt.module.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title:"UniBix × TobixFuoye | Weekly CBT Challenge",
  description:"Challenge your coursemates in a free, timed FUOYE CBT. Sign in, complete your attempt and share your verified result.",
  robots:{index:false,follow:false},
  openGraph:{ title:"UniBix × TobixFuoye CBT Challenge", description:"Can you beat your coursemates? See the current round and compete for a place on the leaderboard.", type:"website", url:"https://app.unibix.com.ng/weekly-cbt" }
}
export default async function WeeklyCbtPage() {
  const launch=await readWeeklyLaunch().catch(()=>({enabled:false,roundId:null}))
  let round:PublicRound|null=null
  if(launch.enabled&&launch.roundId){
    try{
      const db=createServiceClient()
      const {data,error}=await db.from("unibix_cbt_rounds").select("id,title,state,opens_at,closes_at,duration_seconds,builder_version,ended_at,paused_at,effective_closes_at").eq("id",launch.roundId).maybeSingle()
      // Expose only metadata of the active non-draft round, never questions or attempts.
      if(!error&&data&&data.state!=="draft"){
        // Builder tracks are fetched after verified student sign-in. The public hero has only round metadata.
        const bank=data.builder_version===1?null:await db.from("unibix_cbt_round_questions").select("position",{count:"exact",head:true}).eq("round_id",data.id)
        round={id:data.id,title:data.title,state:data.paused_at&&data.state==="open"?"paused":data.state,opens_at:data.opens_at,closes_at:data.effective_closes_at??data.closes_at,scheduled_closes_at:data.closes_at,paused_at:data.paused_at,ended_at:data.ended_at,duration_seconds:data.duration_seconds,questionCount:bank&&!bank.error&&bank.count?bank.count:undefined}
      }
    }catch{}
  }
  const features=launch.enabled?await readLaunchState().catch(()=>null):null
  const initialNow=Date.now()
  return <main className={styles.page}>
    <Link href="/exam-practice" className={styles.back}><ChevronLeft size={16}/> Back to exam practice</Link>
    {!launch.enabled?<><ChallengeHero round={null} now={initialNow} paused/>
      <section className={styles.card}><h2>No challenge is open right now</h2><p>You can still build your confidence with a published CBT or a study guide before the next round.</p>
      <div className={styles.actions}><Link href="/exam-practice" className={styles.primary}>Find a practice set</Link><Link href="/study-resources" className={styles.secondary}>Browse study guides</Link></div></section><ChallengeSteps/></>
      :<WeeklyCbtWeb dropsEnabled={features?.drops} publicRound={round} initialNow={initialNow}/>}
  </main>
}
