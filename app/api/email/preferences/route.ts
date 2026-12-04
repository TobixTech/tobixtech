import {NextResponse} from "next/server"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {ensureEmailPreference} from "@/lib/email-preferences"

async function verifiedEmail(){
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  if(error||!user?.email||!user.email_confirmed_at)return null
  return user.email.toLowerCase()
}

export async function GET(){
  const email=await verifiedEmail()
  if(!email)return NextResponse.json({error:"Verify your email first"},{status:401})
  const {data,error}=await createServiceClient().from("email_preferences")
    .select("opted_in,cbt_updates,community_updates,accommodation_updates,consent_source")
    .eq("email",email).maybeSingle()
  if(error)return NextResponse.json({error:"Could not load preferences"},{status:503})
  return NextResponse.json({preferences:data||{opted_in:false,cbt_updates:false,community_updates:false,accommodation_updates:false}},{headers:{"Cache-Control":"no-store"}})
}

export async function POST(req:Request){
  const email=await verifiedEmail()
  if(!email)return NextResponse.json({error:"Verify your email first"},{status:401})
  let body:Record<string,unknown>
  try{body=await req.json()}catch{return NextResponse.json({error:"Invalid request"},{status:400})}
  if(body.intent==="prompt_cbt_opt_in") {
    if(body.opted_in!==true||body.cbt_updates!==true)
      return NextResponse.json({error:"An explicit opt-in is required"},{status:400})
    if(!await ensureEmailPreference(email))
      return NextResponse.json({error:"Could not initialize email preferences"},{status:503})
    const now=new Date().toISOString()
    const {data,error}=await createServiceClient().from("email_preferences").update({
      opted_in:true, cbt_updates:true, consent_source:"student_opt_in", consented_at:now, updated_at:now
    }).eq("email",email).is("consent_source",null).select("email").maybeSingle()
    if(error)return NextResponse.json({error:"Could not save CBT email preference"},{status:503})
    if(!data)return NextResponse.json({error:"You already have email preferences. To change them, open Email preferences."},{status:409})
    return NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}})
  }
  const preferences=["opted_in","cbt_updates","community_updates","accommodation_updates"] as const
  const patch:Record<string,unknown>={email,updated_at:new Date().toISOString()}
  for(const k of preferences){
    if(k in body){
      if(typeof body[k]!=="boolean")return NextResponse.json({error:"Invalid preference value"},{status:400})
      patch[k]=body[k]
    }
  }
  if(Object.keys(patch).length<=2)return NextResponse.json({error:"No preferences supplied"},{status:400})
  const {data:old,error:oldError}=await createServiceClient().from("email_preferences")
    .select("opted_in").eq("email",email).maybeSingle()
  if(oldError)return NextResponse.json({error:"Could not check subscription"},{status:503})
  // The email is authenticated. Never resubscribe someone implicitly.
  if(!old)patch.opted_in=body.opted_in===true
  if(body.opted_in===true){
    patch.consent_source="student_opt_in"
    patch.consented_at=new Date().toISOString()
  }
  const {error}=await createServiceClient().from("email_preferences").upsert(patch,{onConflict:"email"})
  if(error)return NextResponse.json({error:"Could not save notification preferences"},{status:503})
  return NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}})
}
