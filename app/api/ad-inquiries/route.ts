import {NextRequest,NextResponse} from "next/server"
import {createHmac} from "node:crypto"
import {createServiceClient} from "@/lib/supabase/service"
export const dynamic="force-dynamic"
const TARGETS=new Set(["home","accommodation","study","talk","all"])
const BUDGETS=new Set(["not_sure","under_10000","10000_50000","over_50000"])
function clean(v:unknown,max:number){return typeof v==="string"?v.trim().slice(0,max):""}
export async function POST(req:NextRequest){
 const origin=req.headers.get("origin")
 if(origin&&origin!==req.nextUrl.origin)return NextResponse.json({error:"Invalid origin"},{status:403})
 let body:Record<string,unknown>
 try{body=await req.json()}catch{return NextResponse.json({error:"Invalid request"},{status:400})}
 if(body.website)return NextResponse.json({ok:true},{status:201})
 const business_name=clean(body.business_name,120)
 const contact_name=clean(body.contact_name,120)
 const email=clean(body.email,254)
 const whatsapp=clean(body.whatsapp,45)
 const interested_placement=clean(body.interested_placement,30)
 const budget_band=clean(body.budget_band,30)
 const message=clean(body.message,2500)
 if(business_name.length<2||contact_name.length<2||!/^\S+@\S+\.\S+$/.test(email)||
    !TARGETS.has(interested_placement)||!BUDGETS.has(budget_band)||message.length<15)
  return NextResponse.json({error:"Please complete all required fields."},{status:400})
 const secret=process.env.MEDIA_TOKEN_SECRET||process.env.SUPABASE_SERVICE_ROLE_KEY
 if(!secret)return NextResponse.json({error:"Enquiries unavailable"},{status:503})
 const ip=req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown"
 const ip_hash=createHmac("sha256",secret).update(`sponsor:${ip}`).digest("hex")
 const db=createServiceClient()
 const since=new Date(Date.now()-3600000).toISOString()
 const {count,error:countErr}=await db.from("ad_inquiries").select("id",{head:true,count:"exact"}).eq("ip_hash",ip_hash).gte("created_at",since)
 if(countErr)return NextResponse.json({error:"Enquiry service is temporarily unavailable."},{status:503})
 if((count||0)>=3)return NextResponse.json({error:"Too many requests. Please try again later."},{status:429})
 const {error}=await db.from("ad_inquiries").insert({
  business_name,contact_name,email,whatsapp:whatsapp||null,
  interested_placement,budget_band,message,ip_hash
 })
 if(error){console.error("[ad-inquiries] insert failed",error.code);return NextResponse.json({error:"Could not send enquiry."},{status:503})}
 return NextResponse.json({ok:true},{status:201,headers:{"Cache-Control":"no-store"}})
}
