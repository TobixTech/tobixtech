import {NextResponse} from "next/server"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
type InterestType="accommodation"|"department"|"search"|"page"
const allowed=new Set<InterestType>(["accommodation","department","search","page"])
export async function POST(request:Request){
 const auth=await createClient()
 const {data:{user},error:authError}=await auth.auth.getUser()
 if(authError||!user?.email||!user.email_confirmed_at)return NextResponse.json({error:"Sign in with verified email"},{status:401})
 let body:Record<string,unknown>
 try{body=await request.json()}catch{return NextResponse.json({error:"Invalid request"},{status:400})}
 const kind=body.kind
 if(kind!=="interest"&&kind!=="ai_conversation")return NextResponse.json({error:"Unknown activity"},{status:400})
 const db=createServiceClient()
 const {data:profile,error}=await db.from("user_profiles").select("id,interests,engagement_score,ai_conversations")
  .eq("auth_user_id",user.id).maybeSingle()
 if(error)return NextResponse.json({error:"Profile service unavailable"},{status:503})
 if(!profile)return NextResponse.json({error:"Profile not linked"},{status:404})
 const patch:Record<string,unknown>={updated_at:new Date().toISOString()}
 if(kind==="interest"){
  const category=typeof body.category==="string"?body.category as InterestType:""
  const value=typeof body.value==="string"?body.value.trim().slice(0,160):""
  if(!category||!allowed.has(category)||!value)return NextResponse.json({error:"Invalid interest"},{status:400})
  const interests=(profile.interests&&typeof profile.interests==="object"&&!Array.isArray(profile.interests)?profile.interests:{}) as Record<string,string[]>
  const field=category+"s"
  const existing=Array.isArray(interests[field])?interests[field]:[]
  if(!existing.includes(value)){
   patch.interests={...interests,[field]:[...existing,value].slice(-20)}
   patch.engagement_score=(profile.engagement_score||0)+(category==="accommodation"?5:category==="department"?3:1)
  }
 }else patch.ai_conversations=(profile.ai_conversations||0)+1
 const {error:writeError}=await db.from("user_profiles").update(patch).eq("id",profile.id).eq("auth_user_id",user.id)
 if(writeError)return NextResponse.json({error:"Could not record activity"},{status:503})
 return NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}})
}
