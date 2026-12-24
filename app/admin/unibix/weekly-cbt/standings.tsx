"use client"
import {useState} from "react"
type Signal={attemptId:string;trackId:string;kind:string;count:number}
type Status={builder?:{signals:Signal[]}|null;title:string;state:string;closedByClock:boolean;originalDeadlinePassed:boolean;published:boolean;submissions:number;reward:{giftTitle:string|null;maxWinners:number;awarded:number}|null}
export function WeeklyStandingsAdmin(){
  const [data,setData]=useState<Status|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("")
  async function request(action:string){
    const r=await fetch("/api/admin/unibix/weekly-cbt-standings?action="+action,{method:"POST",cache:"no-store",headers:action==="award-airtime"?{"x-unibix-confirm":"award-airtime"}:action==="publish"?{"x-unibix-confirm":"release-standings"}:undefined})
    const result=await r.json()
    if(!r.ok)throw new Error(result.error||"Could not confirm the action.")
    return result
  }
  async function run(action:"status"|"publish"|"unpublish"|"award-airtime"){
    if(busy)return
    if(action==="publish"&&!window.confirm("Release the pseudonymous standings to eligible students?"))return
    if(action==="unpublish"&&!window.confirm("Hide the standings from students?"))return
    if(action==="award-airtime"&&(!data?.reward||!window.confirm("Assign "+data.reward.giftTitle+" to the top scorer and any ties, up to "+data.reward.maxWinners+" winners? Winners can claim it in Drops.")))return
    setBusy(true);setMessage("")
    try{
      const result=action!=="status"?await request(action):null
      setData(await request("status"))
      if(action==="award-airtime"&&result)setMessage(result.count+" airtime "+(result.count===1?"Drop assigned.":"Drops assigned."))
    }catch(e){setMessage(e instanceof Error?e.message:"Could not confirm the action.")}
    finally{setBusy(false)}
  }
  const style="rounded-lg border px-4 py-2 disabled:opacity-50"
  return <section className="space-y-4">
    <h1 className="text-2xl font-bold">Weekly CBT standings</h1>
    <p>Review and publish standings after the round ends. Legacy rounds can use configured airtime Drops; builder prizes require separate review.</p>
    <button type="button" className={style} disabled={busy} onClick={()=>void run("status")}>Review status</button>
    {data&&<div className="space-y-3 rounded-lg border p-4">
      <h2 className="font-semibold">{data.title}</h2>
      <p>{data.submissions} submitted · {data.published?"Public to eligible students":"Hidden"}</p>
      {data.builder&&<section className="space-y-2 rounded-xl border border-slate-700 p-3">
        <h3 className="font-semibold">Challenge integrity review</h3>
        <p className="text-sm text-slate-300">Signals can reflect ordinary network interruptions or device changes. These are review indicators only, never automatic disqualification.</p>
        {data.builder.signals.length===0?<p className="text-sm">No review signals recorded.</p>:<ul className="max-h-80 divide-y divide-slate-700 overflow-y-auto">{data.builder.signals.map((signal,i)=><li key={i} className="space-y-1 p-2 text-sm">
          <span className="block font-medium">{signal.kind.replaceAll("_"," ")} · {signal.count}</span><span className="block break-all text-xs text-slate-300">Attempt {signal.attemptId} · Track {signal.trackId}</span></li>)}</ul>}
        <p className="text-xs text-slate-300">Automatic airtime awards are disabled for these rounds.</p>
      </section>}
      {data.published?<button className={style} disabled={busy} onClick={()=>void run("unpublish")}>Withdraw standings</button>:
       <button className={style} disabled={busy||!data.closedByClock||data.state==="draft"} onClick={()=>void run("publish")}>Release standings</button>}
      {data.reward?.giftTitle&&!data.originalDeadlinePassed&&<p className="text-xs text-slate-300">Airtime award review stays locked until the original scheduled closing time. Releasing standings does not award anything.</p>}
      {data.reward?.awarded?<p>{data.reward.awarded} airtime {data.reward.awarded===1?"Drop":"Drops"} assigned.</p>:
        data.reward?.giftTitle&&<button type="button" className={style} disabled={busy||!data.published||!data.submissions||!data.originalDeadlinePassed} onClick={()=>void run("award-airtime")}>Assign {data.reward.giftTitle} to winners</button>}
    </div>}
    {message&&<p role="alert">{message}</p>}
  </section>
}
