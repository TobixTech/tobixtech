import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { profileCookie } from "@/lib/exam-shares"

export async function POST(request: Request) {
  const auth=await createClient()
  const {data:{user},error:authError}=await auth.auth.getUser()
  // Never disclose whether an arbitrary address has an existing profile.
  if(authError||!user?.email||!user.email_confirmed_at)
    return NextResponse.json({error:"Verify your email first"},{status:401})
  let body:{deviceId?:unknown}
  try{body=await request.json()}catch{return NextResponse.json({error:"Invalid request"},{status:400})}
  const deviceId=typeof body.deviceId==="string"?body.deviceId.trim().slice(0,160):""
  if(!/^tbx-[a-z0-9-]+$/i.test(deviceId))
    return NextResponse.json({error:"Invalid browser identifier"},{status:400})
  const email=user.email.trim().toLowerCase()
  const db=createServiceClient()
  const {data:profile,error}=await db.from("user_profiles")
    .select("id,email,name,whatsapp,gender,level,faculty,auth_user_id")
    .eq("email",email).order("last_seen_at",{ascending:false}).limit(1).maybeSingle()
  if(error)return NextResponse.json({error:"Unable to load your profile"},{status:503})
  if(!profile)return NextResponse.json({exists:false})
  if(profile.auth_user_id&&profile.auth_user_id!==user.id)return NextResponse.json({error:"Profile requires account recovery support"},{status:409})
  const {error:updateError}=await db.from("user_profiles").update({
    device_fingerprint:deviceId,auth_user_id:user.id,last_seen_at:new Date().toISOString()
  }).eq("id",profile.id)
  if(updateError)return NextResponse.json({error:"Could not restore profile"},{status:503})
  const response=NextResponse.json({exists:true,profile})
  const signed=profileCookie(profile.id)
  response.cookies.set(signed.name,signed.value,signed.options)
  return response
}
