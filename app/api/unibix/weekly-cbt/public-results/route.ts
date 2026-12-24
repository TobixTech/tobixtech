import { readWeeklyLaunch } from "@/lib/unibix/launch-controls"
import { createServiceClient } from "@/lib/supabase/service"
import { projectReleasedStandings } from "@/lib/unibix/weekly-cbt-released"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}})
const hidden=()=>reply({released:false,standings:null,rewards:null})

// Only the selected challenge, official lane and explicitly released standings are public.
// No session, student ID, arbitrary round/track selector, write action or account data is accepted.
export async function GET(request:Request){
  if(new URL(request.url).searchParams.size)return reply({error:"Invalid results request."},400)
  try{
    const db=createServiceClient()
    const launch=await readWeeklyLaunch(db)
    if(!launch.enabled||!launch.roundId)return hidden()
    const {data,error}=await db.rpc("unibix_cbt_released_standings",{p_round:launch.roundId,p_track:null})
    if(error)throw new Error("Results unavailable")
    const result=projectReleasedStandings(data)
    if(!result||result.lane!=="official")return hidden()
    return reply({released:true,roundTitle:result.roundTitle,standings:result.standings,
      rewards:{aiAwardedCount:result.aiAwardedCount,airtimeAssignedCount:result.airtimeAssignedCount}})
  }catch{return reply({error:"Could not verify the released standings."},503)}
}
