"use client"
import {useState} from "react"
type Status={title:string;state:string;closedByClock:boolean;published:boolean;submissions:number;reward:{giftTitle:string|null;maxWinners:number;awarded:number}|null}
export function WeeklyStandingsAdmin(){
  const [data,setData]=useState<Status|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("")
  async function request(action:string){
    const r=await fetch("/api/admin/unibix/weekly-cbt-standings?action="+action,{method:"POST",cache:"no-store",headers:action==="award-airtime"?{"x-unibix-confirm":"award-airtime"}:undefined})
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
    <p>Review and publish the standings before assigning an airtime Drop to the top scorers.</p>
    <button type="button" className={style} disabled={busy} onClick={()=>void run("status")}>Review status</button>
    {data&&<div className="space-y-3 rounded-lg border p-4">
      <h2 className="font-semibold">{data.title}</h2>
      <p>{data.submissions} submitted · {data.published?"Public to eligible students":"Hidden"}</p>
      {data.published?<button className={style} disabled={busy} onClick={()=>void run("unpublish")}>Withdraw standings</button>:
       <button className={style} disabled={busy||!data.closedByClock||data.state==="draft"} onClick={()=>void run("publish")}>Release standings</button>}
      {data.reward?.awarded?<p>{data.reward.awarded} airtime {data.reward.awarded===1?"Drop":"Drops"} assigned.</p>:
        data.reward?.giftTitle&&<button type="button" className={style} disabled={busy||!data.published||!data.submissions} onClick={()=>void run("award-airtime")}>Assign {data.reward.giftTitle} to winners</button>}
    </div>}
    {message&&<p role="alert">{message}</p>}
  </section>
}
