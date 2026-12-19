import type {ActiveAttempt,ExamResult} from "./contract"

// Stable Fisher-Yates seed per attempt. This is presentation only. The server grades original IDs.
function shuffle<T extends {id:string}>(items:T[],key:string){
 let seed=2166136261
 for(const ch of key)seed=Math.imul(seed^ch.charCodeAt(0),16777619)
 const copy=[...items].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
 for(let i=copy.length-1;i>0;i--){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   const j=Math.floor((seed/4294967296)*(i+1))
   ;[copy[i],copy[j]]=[copy[j],copy[i]]
 }
 return copy
}
export function orderAttempt(raw:ActiveAttempt):ActiveAttempt{
 const questions=shuffle(raw.questions,raw.id).map(q=>{
   // Positional references would change meaning if moved.
   if([q.text,...q.options.map(o=>o.text)].some(t=>/\b(above|below|both [a-h] (and|&) [a-h]|[a-h] and [a-h] only|option [a-h])\b/i.test(t)))return q
   return {...q,options:shuffle(q.options,raw.id+":"+q.id)}
 })
 return {...raw,questions}
}
export function reviewAttempt(attempt:ActiveAttempt,result:ExamResult){
 const byId=new Map(result.review.map(row=>[row.questionId,row]))
 if(result.attemptId!==attempt.id||result.total!==attempt.questions.length||result.review.length!==result.total||byId.size!==result.total)
   throw Error("Review mismatch")
 const rows=attempt.questions.map(q=>{
   const row=byId.get(q.id)
   if(!row||!q.options.some(o=>o.id===row.correct)||(row.selected!==null&&!q.options.some(o=>o.id===row.selected)))throw Error("Unknown answer")
   return row
 })
 if(rows.filter(row=>row.selected===row.correct).length!==result.score)throw Error("Score mismatch")
 return {...result,review:rows}
}
