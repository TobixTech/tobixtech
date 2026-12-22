export type LimitKind="cbt"|"ai"|"study"
export type LimitPresentation={title:string;description:string;cta?:string;icon:"clipboard-text-outline"|"robot-outline"|"book-open-outline"}
type Access={level?:unknown;sales?:unknown;ai?:unknown;sets?:unknown;chapters?:unknown;payments?:unknown;upgrade?:unknown}
export function limitPresentation(kind:LimitKind,raw:unknown,confirmed=false):LimitPresentation{
 const a=(raw&&typeof raw==="object"?raw:{}) as Access
 const upgrade=a.upgrade&&typeof a.upgrade==="object"?a.upgrade as Partial<Record<LimitKind,unknown>>:{}
 const eligible=a.sales===true&&a.level==="Basic"&&upgrade[kind]===true
 const icon=kind==="ai"?"robot-outline":kind==="cbt"?"clipboard-text-outline":"book-open-outline"
 if(kind==="study"){
   const basic=eligible&&typeof a.chapters==="number"
   return {icon,title:"You’ve reached the online preview",description:basic?"UniBix Plus includes full online guides. You can also download the complete guide free for offline reading.":"Download the complete guide free for offline reading. You can keep reading even without data.",...(basic?{cta:"Explore UniBix Plus"}:{})}
 }
 const balance=kind==="ai"?a.ai:a.sets
 const label=kind==="ai"?"AI credits":"CBT starts"
 if(balance!==0&&!confirmed)return {icon,title:kind==="ai"?"TobixAI is busy":"Try again shortly",description:"A temporary request limit was reached. Please wait a moment before trying again."}
 if(balance!==0&&confirmed)return {icon,title:"Daily "+label+" limit reached",description:"Refresh your plan to see the current balance. Daily limits reset at midnight WAT."}
 return {icon,title:kind==="ai"?"You’ve used today’s AI credits":"You’ve used today’s CBT starts",
 description:eligible?(kind==="ai"?"Basic includes a daily AI allowance. View Plus plan options, or come back after midnight WAT.":"Basic includes daily CBT starts. View Plus plan options, or come back after midnight WAT."):"Your daily allowance resets at midnight WAT. You can return after the reset.",...(eligible?{cta:"Explore UniBix Plus"}:{})}
}
