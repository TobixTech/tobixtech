import type {NextRequest} from "next/server"
import {isAuthorizedCron} from "@/lib/notifications/cron-auth"
import {expireAbandonedCheckouts} from "@/lib/revenue/payments"

export const runtime="nodejs"
export const dynamic="force-dynamic"
export const maxDuration=60
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}})

export async function GET(request:NextRequest){
 // Unlike opening a new checkout, reconciling existing payments must work even
 // when sales are paused. Only the existing trusted scheduler may run this batch.
 if(!isAuthorizedCron(request))return reply({error:"Forbidden"},403)
 if(process.env.UNIBIX_CENTRE_ENABLED!=="1"||process.env.UNIBIX_FREE_PREVIEW==="1")return reply({enabled:false})
 try{return reply(await expireAbandonedCheckouts())}
 catch{return reply({error:"Expiry queue unavailable"},503)}
}
