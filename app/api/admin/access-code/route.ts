import {NextResponse} from "next/server"
import {headers} from "next/headers"
import {createServiceClient} from "@/lib/supabase/service"
import {createClient} from "@/lib/supabase/server"
import {hasTrustedAdminRole} from "@/lib/admin-role"
import {hashSecret,verifySecret,needsMigration} from "@/lib/security/secret-hash"
const MAX_ATTEMPTS=5
const LOCKOUT_MINUTES=15

export async function GET(){
 const {data}=await createServiceClient().from("site_settings").select("value").eq("key","admin_access_code").maybeSingle()
 return NextResponse.json({isSetup:Boolean(data?.value)},{headers:{"Cache-Control":"no-store"}})
}
export async function POST(req:Request){
 let body:{code?:unknown;action?:unknown;currentCode?:unknown}
 try{body=await req.json()}catch{return NextResponse.json({error:"Invalid request"},{status:400})}
 const action=typeof body.action==="string"?body.action:"verify"
 if(!["verify","setup","change"].includes(action))return NextResponse.json({error:"Invalid action"},{status:400})
 const code=typeof body.code==="string"?body.code:""
 if(code.length<6||code.length>128)return NextResponse.json({error:"Invalid access code length"},{status:400})
 const ip=(await headers()).get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown"
 const db=createServiceClient()
 const since=new Date(Date.now()-LOCKOUT_MINUTES*60000).toISOString()
 const {count}=await db.from("admin_access_attempts").select("id",{count:"exact",head:true})
  .eq("ip_address",ip).eq("attempt_type","access_code").eq("success",false).gte("created_at",since)
 if((count||0)>=MAX_ATTEMPTS)return NextResponse.json({error:"Too many attempts. Try again later."},{status:429})
 const {data:setting,error}=await db.from("site_settings").select("value").eq("key","admin_access_code").maybeSingle()
 if(error)return NextResponse.json({error:"Security settings unavailable"},{status:503})
 const stored=setting?.value||""
 if(action==="setup"||action==="change"){
  const auth=await createClient()
  const {data:{user},error:authError}=await auth.auth.getUser()
  if(authError||!hasTrustedAdminRole(user))return NextResponse.json({error:"Admin session required"},{status:403})
  if(code.length<10)return NextResponse.json({error:"Use at least 10 characters for a new access code"},{status:400})
  if(action==="setup"&&stored)return NextResponse.json({error:"Already configured"},{status:409})
  if(action==="change"){
   const previous=typeof body.currentCode==="string"?body.currentCode:""
   if(!stored||!verifySecret(previous,stored)){
    await db.from("admin_access_attempts").insert({ip_address:ip,attempt_type:"access_code",success:false})
    return NextResponse.json({error:"Current access code is incorrect"},{status:401})
   }
  }
  const {error:saveError}=await db.from("site_settings").update({value:hashSecret(code)}).eq("key","admin_access_code")
  if(saveError)return NextResponse.json({error:"Unable to update access code"},{status:503})
  await db.from("admin_access_attempts").insert({ip_address:ip,attempt_type:"access_code",success:true})
  return NextResponse.json({success:true})
 }
 const correct=Boolean(stored&&verifySecret(code,stored))
 await db.from("admin_access_attempts").insert({ip_address:ip,attempt_type:"access_code",success:correct})
 if(!correct)return NextResponse.json({error:"Invalid access code"},{status:401})
 if(needsMigration(stored)){
  // Transparently migrate the old plaintext record on successful verification.
  await db.from("site_settings").update({value:hashSecret(code)}).eq("key","admin_access_code").eq("value",stored)
 }
 return NextResponse.json({success:true})
}
