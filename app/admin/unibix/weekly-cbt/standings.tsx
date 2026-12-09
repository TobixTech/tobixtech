"use client"
import {useState} from "react"
type Status={title:string;state:string;closedByClock:boolean;published:boolean;submissions:number}
export function WeeklyStandingsAdmin(){
  const [data,setData]=useState<Status|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("")
  async function request(action:string){
    const r=await fetch("/api/admin/unibix/weekly-cbt-standings?action="+action,{method:"POST",cache:"no-store"})
    const result=await r.json()
    if(!r.ok)throw new Error(result.error||"Could not confirm the action.")
    return result
  }
  async function run(action:"status"|"publish"|"unpublish"){
    if(busy)return
    if(action!=="status"&&!window.confirm(action==="publish"?"Release the pseudonymous standings to eligible students?":"Hide the standings from students?"))return
    setBusy(true);setMessage("")
    try{
      if(action!=="status")await request(action)
      setData(await request("status"))
    }catch(e){setMessage(e instanceof Error?e.message:"Could not confirm the action.")}
    finally{setBusy(false)}
  }
  const style="rounded-lg border px-4 py-2 disabled:opacity-50"
  return <section className="space-y-4">
    <h1 className="text-2xl font-bold">Weekly CBT standings</h1>
    <p>Check the round before releasing standings. This does not transfer any prize money or send notifications.</p>
    <button type="button" className={style} disabled={busy} onClick={()=>void run("status")}>Review status</button>
    {data&&<div className="space-y-3 rounded-lg border p-4">
      <h2 className="font-semibold">{data.title}</h2>
      <p>{data.submissions} submitted · {data.published?"Public to eligible students":"Hidden"}</p>
      {data.published?<button className={style} disabled={busy} onClick={()=>void run("unpublish")}>Withdraw standings</button>:
       <button className={style} disabled={busy||!data.closedByClock||data.state==="draft"} onClick={()=>void run("publish")}>Release standings</button>}
    </div>}
    {message&&<p role="alert">{message}</p>}
  </section>
}
