import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import { uidPattern, type MobileIdentity } from "./identity"

type Db=ReturnType<typeof createServiceClient>
type Owner={id:string;auth_user_id:string|null}
export type HostelReportAction="hostel-report-submit"
export const isHostelReportAction=(s:unknown):s is HostelReportAction=>s==="hostel-report-submit"
const reasons=["misleading","unsafe","payment","conduct","other"]
const uuid=(x:unknown):x is string=>typeof x==="string"&&uidPattern.test(x)
const reply=(data:unknown,status=200)=>Response.json(data,{status,
  headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
export async function hostelReportApi(db:Db,identity:MobileIdentity,owner:Owner,action:HostelReportAction,input:Record<string,unknown>){
  if(!uuid(identity.userId)||!uuid(owner.id)||owner.auth_user_id!==identity.userId)
    return reply({error:"Sign in to your verified campus account."},403)
  if(process.env.UNIBIX_HOSTEL_REPORTS_ENABLED!=="1")
    return reply({error:"Private hostel reports aren’t available yet."},503)
  if(!isHostelReportAction(action))return reply({error:"Invalid report request."},400)
  const details=typeof input.details==="string"?input.details.trim():""
  if(!uuid(input.listing)||!uuid(input.clientId)||typeof input.reason!=="string"||!reasons.includes(input.reason)
    ||details.length<12||details.length>800||/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/.test(details))
    return reply({error:"Choose a reason and add between 12 and 800 characters."},400)
  const unavailable=()=>reply({error:"Couldn’t confirm your report. You can safely retry."},503)
  try{
    const result=await db.rpc("unibix_hostel_report_submit",{p_actor:identity.userId,p_listing:input.listing,
      p_client:input.clientId,p_reason:input.reason,p_details:details})
    if(result.error||!result.data||typeof result.data!=="object")return unavailable()
    const outcome=result.data as {code?:string;ticket?:string;ok?:boolean}
    if(outcome.code==="bad")return reply({error:"Invalid report request."},400)
    if(outcome.code==="not_found")return reply({error:"This listing is no longer available to report."},404)
    if(outcome.code==="conflict")return reply({error:"This submission doesn’t match your earlier request."},409)
    if(outcome.code==="rate")return reply({error:"You’ve reached your report limit for now."},429)
    return outcome.ok===true&&uuid(outcome.ticket)?reply({ok:true,ticket:outcome.ticket},201):unavailable()
  }catch{return unavailable()}
}
