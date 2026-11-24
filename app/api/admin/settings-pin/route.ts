import {NextResponse} from "next/server"
import {headers} from "next/headers"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {hasTrustedAdminRole} from "@/lib/admin-role"
import {hashSecret,verifySecret,needsMigration} from "@/lib/security/secret-hash"
const MAX_ATTEMPTS=3
const LOCKOUT_MINUTES=30
async function admin(){
 const auth=await createClient()
 const {data:{user},error}=await auth.auth.getUser()
 return !error&&hasTrustedAdminRole(user)
}
export async function GET(){
 if(!(await admin()))return NextResponse.json({error:"Forbidden"},{status:403})
 const {data}=await createServiceClient().from("site_settings").select("value").eq("key","admin_settings_pin").maybeSingle()
 return NextResponse.json({isSetup:Boolean(data?.value)},{headers:{"Cache-Control":"no-store"}})
}
export async function POST(req:Request){
 if(!(await admin()))return NextResponse.json({error:"Forbidden"},{status:403})
 let body:{pin?:unknown;newPin?:unknown;action?:unknown}
 try{body=await req.json()}catch{return NextResponse.json({error:"Invalid request"},{status:400})}
 const pin=typeof body.pin==="string"?body.pin:""
 const action=typeof body.action==="string"?body.action:"verify"
 if(!["setup","change","verify"].includes(action)||!/^\d{4,8}$/.test(pin))
  return NextResponse.json({error:"Invalid PIN request"},{status:400})
 const db=createServiceClient()
 const ip=(await headers()).get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown"
 const since=new Date(Date.now()-LOCKOUT_MINUTES*60000).toISOString()
 const {count}=await db.from("admin_access_attempts").select("id",{count:"exact",head:true})
   .eq("ip_address",ip).eq("attempt_type","settings_pin").eq("success",false).gte("created_at",since)
 if((count||0)>=MAX_ATTEMPTS)return NextResponse.json({error:"Too many PIN attempts"},{status:429})
 const {data:setting,error}=await db.from("site_settings").select("value").eq("key","admin_settings_pin").maybeSingle()
 if(error)return NextResponse.json({error:"Security settings unavailable"},{status:503})
 const stored=setting?.value||""
 if(action==="setup"&&stored)return NextResponse.json({error:"Already configured"},{status:409})
 if(action==="setup"){
  if(pin.length<6)return NextResponse.json({error:"New PIN must contain at least 6 digits"},{status:400})
  const {error:saveError}=await db.from("site_settings").update({value:hashSecret(pin)}).eq("key","admin_settings_pin")
  if(saveError)return NextResponse.json({error:"Could not save PIN"},{status:503})
  return NextResponse.json({success:true})
 }
 const valid=stored&&verifySecret(pin,stored)
 await db.from("admin_access_attempts").insert({ip_address:ip,attempt_type:"settings_pin",success:!!valid})
 if(!valid)return NextResponse.json({error:"Incorrect PIN"},{status:401})
 if(action==="change"){
  const next=typeof body.newPin==="string"?body.newPin:""
  if(!/^\d{6,8}$/.test(next))return NextResponse.json({error:"Use a 6–8 digit new PIN"},{status:400})
  const {error:saveError}=await db.from("site_settings").update({value:hashSecret(next)}).eq("key","admin_settings_pin")
  if(saveError)return NextResponse.json({error:"Could not change PIN"},{status:503})
  return NextResponse.json({success:true})
 }
 if(needsMigration(stored))await db.from("site_settings").update({value:hashSecret(pin)}).eq("key","admin_settings_pin").eq("value",stored)
 return NextResponse.json({success:true})
}
