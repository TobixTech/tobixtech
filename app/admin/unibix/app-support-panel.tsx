"use client"
import { useState } from "react"

type State="received"|"in_review"|"resolved"
type Kind="review"|"ticket"
type Item={id:string;kind:Kind;status:State;revision:number;category:string|null;rating:number|null;subject:string|null;
  message:string;reply:string|null;createdAt:string;updatedAt:string}
const states={received:"Received",in_review:"In review",resolved:"Resolved"} as const
const categories:Record<string,string>={account:"Account",cbt:"CBT or study",accommodation:"Accommodation",technical:"App problem",other:"Other"}
const panel="rounded-xl border border-cyan-300/20 bg-cyan-950/20 p-4"
const input="rounded-lg border border-white/20 bg-slate-950 px-3 py-2 text-sm text-white"
const button="rounded-lg border border-cyan-300/40 px-3 py-2 font-semibold text-cyan-100 disabled:opacity-60"
const endpoint="/api/admin/unibix/app-support"

async function call(body:object){
  const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"})
  const payload:unknown=await response.json().catch(()=>null)
  if(!response.ok||!payload||typeof payload!=="object"||Array.isArray(payload)){
    const message=payload&&typeof payload==="object"&&!Array.isArray(payload)&&"error" in payload&&typeof payload.error==="string"
      ?payload.error:"Couldn’t load app support."
    throw new Error(message)
  }
  return payload as {items?:Item[];nextOffset?:number|null;item?:Item}
}

export function AppSupportPanel(){
  const [items,setItems]=useState<Item[]>([])
  const [kind,setKind]=useState<Kind>("ticket"), [status,setStatus]=useState<State|"all">("all")
  const [page,setPage]=useState(0),[nextPage,setNextPage]=useState<number|null>(null)
  const [worked,setWorked]=useState(false),[working,setWorking]=useState(false)
  const [notice,setNotice]=useState(""),[open,setOpen]=useState<Item|null>(null)
  const [updateStatus,setUpdateStatus]=useState<State>("received"),[studentReply,setStudentReply]=useState("")
  async function refresh(offset=0, nextKind=kind, nextStatus=status){
    if(working)return
    setWorking(true);setNotice("");setOpen(null);setItems([]);setWorked(false)
    try{
      const data=await call({action:"list",offset,kind:nextKind,status:nextStatus})
      if(!Array.isArray(data.items)||!(data.nextOffset===null||typeof data.nextOffset==="number"))throw Error("Invalid support inbox response.")
      setItems(data.items);setNextPage(data.nextOffset);setPage(offset);setWorked(true)
    }catch(error){setNotice(error instanceof Error?error.message:"Couldn’t load app support.")}
    finally{setWorking(false)}
  }
  function show(item:Item){
    setOpen(item);setUpdateStatus(item.status);setStudentReply(item.reply??"");setNotice("")
  }
  async function save(){
    if(!open||working||studentReply.length>1200)return
    setNotice("");setWorking(true)
    try{
      const change=await call({action:"update",id:open.id,revision:open.revision,status:updateStatus,
        ...(open.kind==="ticket"?{reply:studentReply}:{}),
      })
      if(!change.item||change.item.id!==open.id)throw Error("Couldn’t confirm the support update. Refresh the inbox.")
      const item=change.item
      setItems(rows=>status==="all"||status===item.status?rows.map(old=>old.id===item.id?item:old):rows.filter(old=>old.id!==item.id))
      setOpen(null);setNotice("Saved. The student can see ticket updates in UniBix.")
    }catch(error){setNotice(error instanceof Error?error.message:"Couldn’t save this update.")}
    finally{setWorking(false)}
  }
  return <section className={panel} aria-label="UniBix reviews and support inbox">
    <h2 className="text-lg font-semibold text-white">App reviews & support</h2>
    <p className="mb-4 mt-1 text-sm text-slate-300">Private submissions from verified UniBix students. Ticket replies are visible in the app only.</p>
    <div className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm text-slate-200">Submissions
        <select value={kind} className={input} disabled={working} onChange={e=>{
          const v=e.target.value as Kind;setKind(v);void refresh(0,v,status)
        }}><option value="ticket">Support tickets</option><option value="review">App reviews</option></select>
      </label>
      <label className="grid gap-1 text-sm text-slate-200">Status filter
        <select value={status} className={input} disabled={working} onChange={e=>{
          const v=e.target.value as State|"all";setStatus(v);void refresh(0,kind,v)
        }}><option value="all">All statuses</option>
          {(Object.keys(states) as State[]).map(state=><option key={state} value={state}>{states[state]}</option>)}
        </select>
      </label>
      <button type="button" className={button} disabled={working} onClick={()=>void refresh(page)}>{working?"Loading…":worked?"Refresh inbox":"Open inbox"}</button>
    </div>
    {worked&&!items.length&&<p className="mt-4 text-sm text-slate-300">No submissions match these filters.</p>}
    {items.length>0&&<ul className="mt-4 space-y-2">
      {items.map(item=><li key={item.id}>
        <button type="button" disabled={working} aria-expanded={open?.id===item.id} onClick={()=>show(item)}
          className="w-full rounded-lg border border-white/15 px-3 py-2 text-left">
          <span className="block font-semibold text-white">{item.subject??`UniBix review · ${item.rating}/5`}</span>
          <span className="text-sm text-slate-300">{states[item.status]} · {item.category?categories[item.category]??"Other":"App review"} · {new Date(item.createdAt).toLocaleString()}</span>
        </button>
      </li>)}
    </ul>}
    {worked&&(page>0||nextPage!==null)&&<div className="mt-3 flex gap-2">
      <button type="button" disabled={working||page===0} onClick={()=>void refresh(page-25)} className={button}>Previous</button>
      <button type="button" disabled={working||nextPage===null} onClick={()=>{if(nextPage!==null)void refresh(nextPage)}} className={button}>Next</button>
    </div>}
    {open&&<div className="mt-4 grid gap-3 rounded-xl border border-white/15 bg-slate-950/40 p-4">
      <div><h3 className="font-semibold text-white">{open.subject??`App review · ${open.rating}/5`}</h3>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-200">{open.message||"No written feedback."}</p></div>
      <label className="grid gap-1 text-sm text-slate-200">New status
        <select className={input} value={updateStatus} disabled={working} onChange={e=>setUpdateStatus(e.target.value as State)}>
          {(Object.keys(states) as State[]).map(state=><option key={state} value={state}>{states[state]}</option>)}
        </select></label>
      {open.kind==="ticket"&&<label className="grid gap-1 text-sm text-slate-200">Reply shown to the student (optional)
        <textarea className={input} rows={4} maxLength={1200} value={studentReply} disabled={working} onChange={e=>setStudentReply(e.target.value)}/>
      </label>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={working||(updateStatus===open.status&&(open.reply??"")===studentReply)} onClick={()=>void save()} className={button}>Save update</button>
        <button type="button" disabled={working} onClick={()=>setOpen(null)} className={button}>Close</button>
      </div>
    </div>}
    {!!notice&&<p role="status" className="mt-3 text-sm text-slate-200">{notice}</p>}
  </section>
}
