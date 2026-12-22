import {student,visible} from "@/lib/revenue/core"
import {reply,service} from "@/lib/revenue/service"
export async function POST(req:Request){
 if(!visible())return reply({disabled:true},404)
 if(req.headers.get("origin")!==new URL(req.url).origin||!req.headers.get("content-type")?.startsWith("application/json"))return reply({},403)
 if(Number(req.headers.get("content-length"))>4096)return reply({},413)
 try{
   const who=await student()
   if(!who)return reply({error:"Sign in to continue."},401)
   const body=await req.json()
   if(!body||typeof body!=="object"||JSON.stringify(body).length>4096)return reply({},400)
   return await service(who,body,new URL(req.url).origin==="https://app.unibix.com.ng")
 }catch{return reply({error:"Could not confirm this action. Check your history before retrying."},503)}
}
