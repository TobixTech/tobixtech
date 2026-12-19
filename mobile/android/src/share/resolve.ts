import {resolveExamPayload,WEB_ORIGIN,type SharedTarget} from "./model"
export type SharedExamInfo={id:string;title:string;code?:string;native:boolean}
const pending=new Map<string,Promise<SharedExamInfo>>()
export function resolveSharedExam(target:SharedTarget):Promise<SharedExamInfo>{
 const before=pending.get(target.path)
 if(before)return before
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),8500)
 const query=target.code?"?code="+encodeURIComponent(target.code):"?id="+encodeURIComponent(target.id??"")
 const task=fetch(WEB_ORIGIN+"/api/unibix/shared-exam"+query,{signal:controller.signal,headers:{Accept:"application/json"},credentials:"omit"}).then(async r=>{
   const data=r.ok?await r.json():null
   const result=resolveExamPayload(data)
   if(!result||target.id&&result.id!==target.id)throw Error("Unavailable")
   return {...result,code:typeof data.code==="string"?data.code:undefined,native:data.native===true}
 }).finally(()=>clearTimeout(timeout))
 pending.set(target.path,task)
 void task.then(null,()=>{if(pending.get(target.path)===task)pending.delete(target.path)})
 // A short cache coalesces restore-screen prefetch and the destination lookup.
 const evict=()=>{if(pending.get(target.path)===task)pending.delete(target.path)}
 void task.then(()=>{setTimeout(evict,20000)},evict)
 return task
}
