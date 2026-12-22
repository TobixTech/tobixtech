import "server-only"
import {generateText,type ModelMessage} from "ai"
import {createGroq} from "@ai-sdk/groq"
import {createHmac} from "node:crypto"
import {createServiceClient} from "@/lib/supabase/service"
import {student} from "./core"

export async function webSubject(req:Request){
 const who=await student()
 if(who)return who.userId
 const ip=req.headers.get("cf-connecting-ip")
 if(!ip)throw Error("Visitor identity unavailable")
 return "anon:"+createHmac("sha256",process.env.SUPABASE_SERVICE_ROLE_KEY!).update("ai:"+ip).digest("hex")
}

// USD per million tokens. Both input and output include provider-reported overhead.
export const rates={"openai/gpt-oss-20b":[.17,.36],"openai/gpt-oss-120b":[.33,.71]} as const
// The queued path and the synchronous path use exactly the same model selection
// and budget reservation. Do not call generateMetered before reserving a ticket.
export function meterPlan(messages:ModelMessage[],system:string){
 const input=JSON.stringify(messages)+system
 if(input.length>48000||messages.length>24||messages.some(m=>!["user","assistant"].includes(m.role)||typeof m.content!=="string"))return null
 const model=input.length>18000?"openai/gpt-oss-120b":"openai/gpt-oss-20b"
 const [a,b]=rates[model]
 return {model,a,b,max:(131072*a+700*b)/1e6} as const
}
export async function generateMetered(plan:NonNullable<ReturnType<typeof meterPlan>>,messages:ModelMessage[],system:string,signal?:AbortSignal){
 const {model,a,b}=plan
 const result=await generateText({model:createGroq({apiKey:process.env.GROQ_API_KEY})(model),system,messages,
   abortSignal:AbortSignal.any([AbortSignal.timeout(23000),...(signal?[signal]:[])]),maxRetries:0,maxOutputTokens:700})
 const text=result.text.trim()
 if(!text||result.finishReason==="error"||result.finishReason==="content-filter")throw Error()
 const i=result.usage.inputTokens,o=result.usage.outputTokens
 const measured=i!=null&&o!=null?{input_tokens:i,output_tokens:o,cost_usd:(a*i+b*o)/1e6}:{}
 return {text,measured}
}
export async function meteredChat(subject:string,messages:ModelMessage[],system:string,signal?:AbortSignal){
 const db=createServiceClient()
 const ticket=crypto.randomUUID()
 const plan=meterPlan(messages,system)
 if(!plan)return {error:400}
 const {data,error}=await db.rpc("plus_reserve",{p_subject:subject,p_ticket:ticket,p_model:plan.model,p_max:plan.max})
 if(error||data!=="reserved")return {error:data==="limit"?429:503}
 try{
   const {text,measured}=await generateMetered(plan,messages,system,signal)
   const done=await db.from("plus_usage").update({state:"done",...measured}).eq("ticket",ticket).eq("state","pending").select("ticket").single()
   if(done.error)throw Error()
   return {text}
 }catch{
   await db.from("plus_usage").update({state:"failed"}).eq("ticket",ticket).eq("state","pending")
   return {error:503}
 }
}
