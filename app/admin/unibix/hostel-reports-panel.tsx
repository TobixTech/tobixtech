"use client"
import { useCallback,useEffect,useRef,useState } from "react"

const statuses=["new","investigating","resolved","dismissed"] as const
type Status=typeof statuses[number]
type Updated=Exclude<Status,"new">
type Report={
  id:string;listing_id:string|null;listing_name:string;reason:string;details:string;status:Status;version:number;
  created_at:string;updated_at:string
}
type Page={items:Report[];nextOffset:number|null}
const title:Record<Status,string>={new:"New",investigating:"Investigating",resolved:"Resolved",dismissed:"Dismissed"}
const reasons:Record<string,string>={misleading:"Misleading listing",unsafe:"Safety or condition",payment:"Suspicious payment request",conduct:"Conduct",other:"Other"}
const classButton="min-h-10 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-100 hover:bg-slate-800 disabled:opacity-50"
async function query(p:Record<string,unknown>,signal?:AbortSignal):Promise<Page>{
  const r=await fetch("/api/admin/unibix/hostel-reports",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify(p),credentials:"same-origin",cache:"no-store",signal})
  const data=await r.json().catch(()=>null)
  if(!r.ok||!data)throw Error(data?.error||"The private report request failed.")
  return data
}

export default function HostelReportsPanel(){
  const [tab,setTab]=useState<Status>("new")
  const [page,setPage]=useState<Page>({items:[],nextOffset:null})
  const [offset,setOffset]=useState(0)
  const [loading,setLoading]=useState(true)
  const [working,setWorking]=useState<string|null>(null)
  const [message,setMessage]=useState("")
  const [confirmation,setConfirmation]=useState<{id:string;status:Updated}|null>(null)
  const current=useRef<AbortController|null>(null)
  const busy=useRef(false)

  const load=useCallback(async()=>{
    current.current?.abort()
    const c=new AbortController();current.current=c
    setLoading(true);setMessage("")
    try{
      const update=await query({action:"list",status:tab,offset},c.signal)
      if(!c.signal.aborted)setPage(update)
    }catch(e){
      if(!c.signal.aborted){setPage({items:[],nextOffset:null});setMessage(e instanceof Error?e.message:"Couldn’t load reports.")}
    }finally{if(!c.signal.aborted)setLoading(false)}
  },[tab,offset])
  useEffect(()=>{void load(); return()=>current.current?.abort()},[load])

  async function change(report:Report,status:Updated){
    if(busy.current)return
    busy.current=true;setWorking(report.id);setMessage("");setConfirmation(null)
    try{
      await query({action:"update",id:report.id,version:report.version,status})
      await load()
    }catch(e){setMessage(e instanceof Error?e.message:"Couldn’t change report status.")}
    finally{busy.current=false;setWorking(null)}
  }
  return <section aria-labelledby="unibix-hostel-reports" className="space-y-4 rounded-xl border border-slate-800 bg-slate-950 p-5 text-slate-100">
    <header className="space-y-1">
      <h2 id="unibix-hostel-reports" className="text-lg font-semibold">Private hostel reports</h2>
      <p className="text-sm text-slate-400">These reports are for authorized staff only. Changing a status doesn’t edit a public listing or send a message.</p>
    </header>
    <div className="flex flex-wrap gap-2">
      {statuses.map(status=><button type="button" key={status} aria-pressed={tab===status} disabled={!!working}
        className={classButton+(tab===status?" border-cyan-500 text-cyan-200":"")}
        onClick={()=>{setConfirmation(null);setOffset(0);setTab(status)}}>{title[status]}</button>)}
      <button type="button" className={classButton} disabled={loading||!!working} onClick={()=>void load()}>Refresh</button>
    </div>
    {!!message&&<p role="alert" className="text-sm text-amber-300">{message}</p>}
    {loading?<p role="status" className="text-sm text-slate-400">Loading private reports…</p>:null}
    {!loading&&!message&&!page.items.length&&<p className="text-sm text-slate-400">No {title[tab].toLowerCase()} reports on this page.</p>}
    {!loading&&page.items.map(report=><article key={report.id} className="space-y-3 rounded-lg border border-slate-800 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{report.listing_name}</h3><span className="text-sm text-cyan-200">{reasons[report.reason]??"Other"}</span>
      </div>
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-200">{report.details}</p>
      <p className="break-all text-xs text-slate-400">Submitted {new Date(report.created_at).toLocaleString("en-NG")} · Reference {report.id}</p>
      {confirmation?.id===report.id?<div className="flex flex-wrap items-center gap-2">
        <span className="text-sm">Mark this report {title[confirmation.status].toLowerCase()}?</span>
        <button type="button" className={classButton} onClick={()=>void change(report,confirmation.status)}>Confirm status</button>
        <button type="button" className={classButton} onClick={()=>setConfirmation(null)}>Cancel</button>
      </div>:<div className="flex flex-wrap gap-2">
        {report.status!=="investigating"&&<button type="button" className={classButton} disabled={!!working}
          onClick={()=>void change(report,"investigating")}>{report.status==="new"?"Mark investigating":"Reopen investigation"}</button>}
        {(report.status==="new"||report.status==="investigating")&&<>
          <button type="button" className={classButton} disabled={!!working} onClick={()=>setConfirmation({id:report.id,status:"resolved"})}>Resolve</button>
          <button type="button" className={classButton} disabled={!!working} onClick={()=>setConfirmation({id:report.id,status:"dismissed"})}>Dismiss</button>
        </>}
      </div>}
    </article>)}
    {!loading&&(offset>0||page.nextOffset!==null)&&<div className="flex gap-2">
      <button type="button" className={classButton} disabled={offset===0||!!working} onClick={()=>{setConfirmation(null);setOffset(Math.max(0,offset-24))}}>Previous</button>
      <button type="button" className={classButton} disabled={page.nextOffset===null||!!working} onClick={()=>{setConfirmation(null);if(page.nextOffset!==null)setOffset(page.nextOffset)}}>Next</button>
    </div>}
  </section>
}
