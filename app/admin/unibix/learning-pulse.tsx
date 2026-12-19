"use client"
import {useEffect,useState} from "react"
import {Activity,RefreshCw} from "lucide-react"
import Link from "next/link"
type Pulse={counts:Record<string,number|null>;ai:boolean;delivery:string;at:string}
export function LearningPulse(){
 const [data,set]=useState<Pulse>(),[stale,warn]=useState(false),[busy,lock]=useState(true),[tick,reload]=useState(0)
 useEffect(()=>{
   const c=new AbortController()
   let loading=false
   async function refresh(){
     if(loading||document.hidden)return
     loading=true;lock(true)
     try{
       const r=await fetch("/api/admin/unibix/study-partners",{method:"POST",headers:{"Content-Type":"application/json"},body:'{"action":"pulse"}',signal:c.signal})
       if(!r.ok)throw Error()
       const x=await r.json()
       if(!c.signal.aborted){set(x);warn(false)}
     }catch{if(!c.signal.aborted)warn(true)}
     finally{loading=false;if(!c.signal.aborted)lock(false)}
   }
   void refresh()
   const interval=setInterval(refresh,120000)
   document.addEventListener("visibilitychange",refresh)
   return()=>{clearInterval(interval);document.removeEventListener("visibilitychange",refresh);c.abort()}
 },[tick])
 return <section className="rounded-3xl border border-cyan-400/20 bg-slate-900 p-5 text-slate-100">
   <div className="flex items-center justify-between gap-2">
    <h2 className="flex items-center gap-2 text-lg font-bold"><Activity className="text-cyan-300"/>Learning activity</h2>
    <button disabled={busy} aria-label="Refresh learning activity" className="rounded-full p-3 hover:bg-slate-800" onClick={()=>reload(n=>n+1)}><RefreshCw className={busy?"size-4 animate-spin":"size-4"}/></button>
   </div>
   {stale&&<p role="alert" className="text-amber-300">Refresh failed. Check again before making changes.</p>}
   {data?<><div className="my-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
    {Object.entries(data.counts).map(([label,n])=><div key={label} className="rounded-2xl border border-slate-700 bg-slate-950/60 p-3">
     <div className="text-2xl font-semibold tabular-nums text-cyan-200">{n===null?"—":n.toLocaleString("en-NG")}</div>
     <div className="text-sm text-slate-300">{label}</div>
    </div>)}
   </div>
   {!!data.counts["Open reports"]&&<a href="#partner-reports" className="mb-2 block text-amber-300 underline">Review outstanding reports</a>}
   <p className="text-sm">TobixAI {data.ai?"configured":"configuration incomplete"} · {data.delivery}</p>
   <p className="mt-2 text-xs text-slate-300">Daily counts use UTC. The AI limit is 40 requests per student. A dash means data is unavailable. Updated {new Date(data.at).toLocaleTimeString()}.</p>
   <div className="mt-3 flex flex-wrap gap-4 text-sm text-cyan-200"><Link href="/admin/unibix/offline-practice">Check pack coverage →</Link><Link href="/admin/unibix/notifications">Manage notices →</Link></div></>:busy&&<p>Checking the latest counts…</p>}
 </section>
}
