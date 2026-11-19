import {NextRequest,NextResponse} from "next/server"
import {createHmac,randomBytes} from "node:crypto"
import {createServiceClient} from "@/lib/supabase/service"
import {isSlotKey} from "@/lib/ads/studio"
export const dynamic="force-dynamic"
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const EVENTS=new Set(["impression","click","dismiss"])
const TTL=60*60*24*90
const resHeaders={"Cache-Control":"no-store"}
export async function POST(req:NextRequest){
 const origin=req.headers.get("origin")
 if(origin && origin!==req.nextUrl.origin)return NextResponse.json({error:"Forbidden"},{status:403})
 let body:Record<string,unknown>
 try{body=await req.json()}catch{return NextResponse.json({error:"Malformed event"},{status:400})}
 const id=body.id,slot=body.slot,type=body.type
 if(typeof id!=="string"||!UUID.test(id)||!isSlotKey(slot)||typeof type!=="string"||!EVENTS.has(type))
  return NextResponse.json({error:"Invalid ad event"},{status:400})
 const db=createServiceClient()
 const {data:campaign,error:lookupError}=await db.from("ads").select("id").eq("id",id).eq("is_active",true).maybeSingle()
 if(lookupError||!campaign)return NextResponse.json({ok:false},{status:404})
 const current=req.cookies.get("tbx_ad_session")?.value
 const visitor=current&&/^[A-Za-z0-9_-]{30,64}$/.test(current)?current:randomBytes(24).toString("base64url")
 const secret=process.env.MEDIA_TOKEN_SECRET||process.env.SUPABASE_SERVICE_ROLE_KEY
 if(!secret)return NextResponse.json({ok:false},{status:503})
 const visitor_hash=createHmac("sha256",secret).update(visitor).digest("hex")
 const time_bucket=Math.floor(Date.now()/3600000)
 const {error}=await db.from("ad_events").insert({ad_id:id,slot_key:slot,event_type:type,visitor_hash,time_bucket})
 if(error && error.code!=="23505"){
  console.error("[ads/events] failed",error.code)
  return NextResponse.json({ok:false},{status:503})
 }
 const response=NextResponse.json({ok:true,recorded:!error},{headers:resHeaders})
 if(!current)response.cookies.set("tbx_ad_session",visitor,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:TTL})
 return response
}
