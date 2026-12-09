"use client"

import { useEffect, useState } from "react"
import { urgentNoticeKinds } from "@/lib/unibix/urgent-campus-payload.mjs"

type Draft={id:string;title:string;source:string;eligibleCount:number}
type Report=Draft&{enabled:boolean;queued:boolean;counts?:Record<string,number>}
const key="unibix.urgent.fuoye.active"
const input="mt-1 block w-full rounded-lg border bg-transparent p-2"
async function api<T>(body:Record<string,unknown>):Promise<T>{
  const r=await fetch("/api/admin/unibix/urgent-notices",{method:"POST",redirect:"error",cache:"no-store",
    headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
  const v=await r.json()
  if(!r.ok)throw Error(typeof v?.error==="string"?v.error:"Could not complete the notice operation.")
  return v
}
export function UrgentCampusNoticePanel(){
  const [enabled,setEnabled]=useState(false),[draft,setDraft]=useState<Draft|null>(null)
  const [queued,setQueued]=useState(false),[counts,setCounts]=useState<Record<string,number>>({})
  const [slug,setSlug]=useState(""),[source,setSource]=useState(""),[kind,setKind]=useState("")
  const [validHours,setValidHours]=useState(6),[verified,setVerified]=useState(false)
  const [whole,setWhole]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("")
  function apply(r:Report){setEnabled(r.enabled);setDraft(r);setQueued(r.queued);setCounts(r.counts??{})}
  useEffect(()=>{
    let saved:string|null=null
    try{saved=localStorage.getItem(key)}catch{}
    if(saved)void api<Report>({action:"status",id:saved}).then(apply).catch(()=>setMessage("Couldn’t reopen the queued notice in this admin session."))
    void api<{enabled:boolean}>({action:"status"}).then(r=>setEnabled(r.enabled)).catch(()=>{})
  },[])
  async function run(fn:()=>Promise<void>){
    if(busy)return
    setBusy(true);setMessage("")
    try{await fn()}catch(e){setMessage(e instanceof Error?e.message:"Could not complete the notice operation.")}
    finally{setBusy(false)}
  }
  function clear(){
    try{localStorage.removeItem(key)}catch{}
    setDraft(null);setQueued(false);setCounts({});setVerified(false);setWhole(false);setMessage("")
  }
  const button=(label:string,fire:()=>void,disabled=false)=><button type="button" className="rounded-xl border px-3 py-2 text-sm disabled:opacity-50" onClick={fire} disabled={busy||disabled}>{label}</button>
  return <section aria-label="Urgent FUOYE alerts" className="space-y-3 rounded-2xl border p-4">
    <h2 className="text-lg font-semibold">Verified urgent FUOYE alerts</h2>
    <p className="text-sm">Use for time-sensitive, university-wide notices. Publishing a post won’t send push. Only active Android installations with FUOYE notifications enabled and the supported app version are eligible.</p>
    <p className="text-sm">Department, level, or single-campus-location changes should stay in School Updates until targeting is supported.</p>
    {!enabled&&<p role="status" className="text-sm">Urgent sending is off. You can review the audience, but nothing can be queued or sent.</p>}
    {!draft&&<fieldset disabled={busy} className="space-y-3">
      <legend className="sr-only">Prepare a notice</legend>
      <label className="block text-sm">Published School Updates slug<input value={slug} onChange={e=>setSlug(e.target.value)} maxLength={140} placeholder="fuoye-exam-timetable-change" className={input}/></label>
      <label className="block text-sm">Official FUOYE source link<input type="url" value={source} onChange={e=>{setSource(e.target.value);setVerified(false)}} maxLength={512} className={input}/></label>
      <label className="block text-sm">Urgent notice type<select value={kind} onChange={e=>setKind(e.target.value)} className={input}>
        <option value="">Choose a category</option>{Object.entries(urgentNoticeKinds).map(([value,title])=><option key={value} value={value}>{title}</option>)}
      </select></label>
      <label className="block text-sm">Stop delivery after (hours)<input type="number" min={1} max={24} step={1} value={validHours||""} onChange={e=>setValidHours(Number(e.target.value))} className={input}/></label>
      <label className="block text-sm"><input type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)}/> I checked the official source and the post accurately reflects it.</label>
      <label className="block text-sm"><input type="checkbox" checked={whole} onChange={e=>setWhole(e.target.checked)}/> This is urgent and applies to all of FUOYE, not one department or location.</label>
      {button("Review audience",()=>void run(async()=>{
        const d=await api<Draft>({action:"preview",slug,source,kind,verified,scope:whole?"fuoye-all":null,validHours})
        setDraft(d);try{localStorage.setItem(key,d.id)}catch{}
      }),!slug.trim()||!source.trim()||!kind||!verified||!whole||!Number.isInteger(validHours)||validHours<1||validHours>24)}
    </fieldset>}
    {draft&&<div className="space-y-2 text-sm">
      <p><strong>{draft.title}</strong></p>
      <p><a href={draft.source} target="_blank" rel="noreferrer" className="underline">Open the verified source</a></p>
      <p>Reviewed audience: {draft.eligibleCount} installations. Recent opt-outs are skipped.</p>
      {!queued&&<div className="flex flex-wrap gap-2">{button("Edit draft",clear)}{button("Confirm and queue",()=>void run(async()=>{
        if(!window.confirm("Queue this urgent notice for the reviewed FUOYE audience? It does not send yet."))return
        await api({action:"queue",id:draft.id,expectedCount:draft.eligibleCount,confirm:true})
        try{localStorage.setItem(key,draft.id)}catch{}
        apply(await api<Report>({action:"status",id:draft.id}))
      }),!enabled||draft.eligibleCount<1)}</div>}
      {queued&&<>
        <p>Queued {counts.queued??0} · Sending {counts.sending??0} · Firebase accepted {counts.accepted??0} · Unconfirmed {counts.unknown??0} · Not sent {(counts.not_sent??0)+(counts.skipped??0)+(counts.unregistered??0)}</p>
        <div className="flex flex-wrap gap-2">
          {button("Send or resume urgent push",()=>void run(async()=>{
            if(!window.confirm("Send this verified urgent alert to the remaining eligible FUOYE installations?"))return
            for(let i=0;i<100;i++){
              const r=await api<{processed:number;recorded:number}>({action:"dispatch",id:draft.id,confirm:true})
              apply(await api<Report>({action:"status",id:draft.id}))
              if(!r.processed||r.processed!==r.recorded)break
            }
          }),!enabled||!(counts.queued||counts.sending))}
          {button("Refresh status",()=>void run(async()=>apply(await api<Report>({action:"status",id:draft.id}))))}
          {!counts.queued&&!counts.sending&&button("Prepare another notice",clear)}
        </div>
      </>}
    </div>}
    {busy&&<p role="status" className="text-sm">Working…</p>}
    {!!message&&<p role="alert" className="text-sm">{message}</p>}
  </section>
}
