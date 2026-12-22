import {aiReply} from "./model.ts"
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
export const isReplyId=(value:unknown):value is string=>typeof value==="string"&&uuid.test(value)
export type ReplyJob={id:string;threadId:string;threadVersion:number;createdAt:number;revision:number}
export const replyJobTtl=24*60*60*1000
const row=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x)
export function parseReplyJob(text:string|null,now=Date.now()):ReplyJob|null{
 try{
   const p:unknown=JSON.parse(text??"null")
   if(!row(p)||!isReplyId(p.id)||typeof p.threadId!=="string"||!/^[a-z0-9-]{8,80}$/i.test(p.threadId)||typeof p.threadVersion!=="number"||
     !Number.isSafeInteger(p.threadVersion)||p.threadVersion<1||typeof p.createdAt!=="number"||!Number.isSafeInteger(p.createdAt)||p.createdAt>now+60000||p.createdAt+replyJobTtl<=now||
     typeof p.revision!=="number"||!Number.isSafeInteger(p.revision)||p.revision<0||p.revision>=2147483647)return null
   return {id:p.id,threadId:p.threadId,threadVersion:p.threadVersion,createdAt:p.createdAt,revision:p.revision}
 }catch{return null}
}
export function parseReplyOutcome(raw:unknown,id:string){
 if(!row(raw)||raw.requestId!==id)return null
 if(raw.status==="pending")return {status:"pending"} as const
 if(raw.status==="failed")return {status:"failed",...(raw.failureReason==="credits"?{failureReason:"credits" as const}:{})} as const
 if(raw.status!=="ready"||typeof raw.reply!=="string")return null
 const answer=aiReply({reply:raw.reply})
 return answer?{status:"ready",answer} as const:null
}
export function replyRequestId(data:unknown){
 return row(data)&&data.route==="tobix-ai"&&isReplyId(data.requestId)?data.requestId:null
}
