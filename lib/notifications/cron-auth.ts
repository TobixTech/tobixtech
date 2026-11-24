import "server-only"
import {timingSafeEqual} from "node:crypto"
import type {NextRequest} from "next/server"
export function isAuthorizedCron(request:NextRequest){
 const secret=process.env.CRON_SECRET
 const incoming=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"")||""
 if(!secret||!incoming)return false
 const a=Buffer.from(secret),b=Buffer.from(incoming)
 return a.length===b.length&&timingSafeEqual(a,b)
}
