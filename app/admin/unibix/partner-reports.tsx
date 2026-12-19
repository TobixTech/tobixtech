"use client"
import {useState} from "react"
type Report={id:string;reason:string;created:string;subject:{alias:string}}
export function PartnerReports(){
 const [reports,set]=useState<Report[]>(),[busy,lock]=useState(false),[error,fail]=useState(false)
 async function load(id?:string,suspend=false){
   if(id&&!confirm(suspend?"Suspend this student from Study Partners and close their connections?":"Close this report without suspension?"))return
   lock(true);fail(false)
   try{
     const r=await fetch("/api/admin/unibix/study-partners",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:id?"resolve":"list",id,suspend})})
     if(!r.ok)throw Error()
     set((await r.json()).reports)
   }catch{fail(true)}finally{lock(false)}
 }
 return <section id="partner-reports" className="space-y-3 rounded-xl border border-slate-700 p-4">
  <button disabled={busy} className="text-cyan-200 underline" onClick={()=>load()}>{busy?"Checking…":reports?"Refresh Study Partner reports":"Review Study Partner reports"}</button>
  {error&&<p role="alert">Couldn’t confirm the latest state. Refresh before trying again.</p>}
  {reports?.length===0&&<p>No open reports.</p>}
  {reports?.map(r=><article key={r.id} className="space-y-2 border-t border-slate-600 pt-3">
    <strong>{r.subject.alias} · {new Date(r.created).toLocaleString()}</strong><p className="break-words">{r.reason}</p>
    <button className="mr-4 text-cyan-200" disabled={busy||error} onClick={()=>load(r.id)}>Dismiss report</button>
    <button className="text-rose-300" disabled={busy||error} onClick={()=>load(r.id,true)}>Suspend from matching</button>
  </article>)}
 </section>
}
