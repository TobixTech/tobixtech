import type {NextRequest} from "next/server"
import {createHmac,timingSafeEqual} from "node:crypto"
import {createServiceClient} from "@/lib/supabase/service"
import {expireAbandonedCheckouts} from "@/lib/revenue/payments"

export const runtime="nodejs"
export const dynamic="force-dynamic"
export const maxDuration=60
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const path="/api/cron/unibix-plus-expire"

function trusted(request:Request){
 const key=process.env.UNIBIX_AI_REPLY_CRON_SECRET?.trim()
 const signed=request.headers.get("x-unibix-plus-expiry-run")
 const url=new URL(request.url)
 if(!key || !/^[a-f0-9]{64}$/.test(key) || !signed || signed.length!==112 ||
    request.method!=="GET" || url.pathname!==path || url.search)return null
 const m=/^(\d{10})\.([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})\.([a-f0-9]{64})$/.exec(signed)
 if(!m)return null
 const [,stamp,nonce,signature]=m
 const age=Math.floor(Date.now()/1000)-Number(stamp)
 if(age < -10 || age > 90)return null
 // Separate operation and path: tokens for AI reply dispatch cannot authorize billing.
 const expected=createHmac("sha256",key).update("unibix-plus-expiry-v1:GET:"+path+":"+stamp+":"+nonce).digest()
 return timingSafeEqual(expected,Buffer.from(signature,"hex"))?nonce:null
}

export async function GET(request:NextRequest){
 const nonce=trusted(request)
 if(!nonce)return reply({error:"Forbidden"},403)
 if(process.env.UNIBIX_CENTRE_ENABLED!=="1"||process.env.UNIBIX_FREE_PREVIEW==="1")return reply({enabled:false})
 try{
  const proof=await createServiceClient().rpc("plus_consume_expiry_run",{p_nonce:nonce})
  if(proof.error)return reply({error:"Expiry queue unavailable"},503)
  if(proof.data!==true)return reply({error:"Forbidden"},403)
  return reply(await expireAbandonedCheckouts())
 }catch{return reply({error:"Expiry queue unavailable"},503)}
}
