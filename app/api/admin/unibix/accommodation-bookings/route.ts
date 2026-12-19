import { launchEnabled, readAccommodationIntake } from "@/lib/unibix/launch-controls"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { mintUniqueCodeBase } from "@/lib/agreement-code"
import { uidPattern } from "@/lib/unibix/identity"

export const runtime="nodejs"
export const dynamic="force-dynamic"
const uuid=(v:unknown):v is string=>typeof v==="string"&&uidPattern.test(v)
const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:{
  "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
}})
const issueOn=()=>process.env.UNIBIX_BOOKING_STAFF_ISSUANCE_ENABLED==="1"
async function actor(){
  const client=await createClient()
  const {data:{user},error}=await client.auth.getUser()
  return !error&&user?.email_confirmed_at&&!user.is_anonymous&&hasTrustedAdminRole(user)&&uuid(user.id)?user.id:null
}
const pageSize=50
export async function GET(request:Request){
  try{
    if(!await actor())return reply({error:"forbidden"},403)
    const page=Number(new URL(request.url).searchParams.get("page")??"0")
    if(!Number.isSafeInteger(page)||page<0||page>10000)return reply({error:"invalid-page"},400)
    const offset=page*pageSize
    const db=createServiceClient()
    const [intakeEnabled, studentVisible] = await Promise.all([readAccommodationIntake(db),launchEnabled("accommodations",db)])
    const list=await db.from("unibix_owned_booking_requests")
      .select("id,owner_uid,student_name,listing_name,accepted_rent,state,requested_at").eq("state","pending")
      .order("requested_at",{ascending:true}).order("id",{ascending:true}).range(offset,offset+pageSize)
    if(list.error)return reply({error:"unavailable"},503)
    return reply({items:(list.data??[]).slice(0,pageSize).map(x=>({id:x.id,ownerId:x.owner_uid,student:x.student_name,title:x.listing_name,rent:x.accepted_rent,requestedAt:x.requested_at})),
      intakeEnabled,studentVisible,issuanceEnabled:issueOn(),hasMore:(list.data?.length??0)>pageSize})
  }catch{return reply({error:"unavailable"},503)}
}
export async function POST(req:Request){
  if(req.headers.get("sec-fetch-site")==="cross-site"||req.headers.get("origin")!==new URL(req.url).origin)
    return reply({error:"forbidden"},403)
  try{
    const staff=await actor()
    if(!staff)return reply({error:"forbidden"},403)
    const raw=await req.text()
    if(Buffer.byteLength(raw)>2048)return reply({error:"invalid"},400)
    const data=JSON.parse(raw)
    if(!data||typeof data!=="object"||Array.isArray(data)||!uuid(data.requestId)||
       !["issue","decline"].includes(data.decision)||data.confirm!==true)return reply({error:"invalid"},400)
    const issue=data.decision==="issue"
    if(issue&&!issueOn())return reply({error:"issuance-disabled"},503)
    if(issue&&(data.staffVerified!==true||typeof data.verificationCase!=="string"||
      !/^TBX-VERIFY-[A-Z0-9]{8,40}$/.test(data.verificationCase)||typeof data.expectedTitle!=="string"||
      data.expectedTitle.length<1||data.expectedTitle.length>160||
      !Number.isSafeInteger(data.expectedRent)||data.expectedRent<1||data.expectedRent>2_147_483_647))
      return reply({error:"protected-verification-required"},409)
    const db=createServiceClient()
    const r=await db.rpc("unibix_review_owned_booking",{
      p_request:data.requestId,p_admin:staff,p_decision:data.decision,
      p_accept_rent:issue?data.expectedRent:null,p_accept_name:issue?data.expectedTitle:null,
      p_booking_code:issue?await mintUniqueCodeBase(db):null,
      p_staff_verified:issue&&data.staffVerified===true,p_verification_case:issue?data.verificationCase:null,
    })
    if(r.error)return reply({error:"unavailable"},503)
    const state=(r.data as {state?:string}|null)?.state
    if(state==="issued"||state==="declined")return reply({state})
    return reply({error:"request-changed-or-unavailable"},409)
  }catch{return reply({error:"unavailable"},503)}
}


export async function PATCH(request: Request) {
  if (request.headers.get("sec-fetch-site")==="cross-site" || request.headers.get("origin")!==new URL(request.url).origin)
    return reply({ error: "Forbidden." }, 403)
  try {
    if (!await actor()) return reply({ error: "Forbidden." }, 403)
    if (Number(request.headers.get("content-length")) > 256) return reply({ error: "Invalid setting." }, 400)
    const raw=await request.text()
    if (raw.length > 256) return reply({ error: "Invalid setting." }, 400)
    let input
    try { input=JSON.parse(raw) } catch { return reply({ error: "Invalid setting." }, 400) }
    if (!input || typeof input.acceptingRequests!=="boolean") return reply({ error: "Invalid setting." }, 400)
    const db=createServiceClient()
    const result=await db.from("unibix_launch_controls").update({booking_intake_open:input.acceptingRequests})
      .eq("feature","accommodations").select("booking_intake_open").single()
    if (result.error) throw result.error
    return reply({ intakeEnabled:result.data.booking_intake_open })
  } catch {
    return reply({ error: "Could not update booking intake." }, 503)
  }
}
