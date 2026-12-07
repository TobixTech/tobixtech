"use client"

import { useEffect, useState } from "react"
import { pushImageUrl } from "@/lib/unibix/push-image"

const storage="unibix.push.active-campaign"
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
type Draft={id:string;eligibleCount:number;imageAssetId?:string|null}
type Report={enabled:boolean;status?:"draft"|"queued";title?:string;body?:string;imageAssetId?:string|null;eligibleCount?:number;counts?:Record<string,number>}
async function api<T>(params:Record<string,unknown>):Promise<T>{
  const r=await fetch("/api/admin/unibix/push",{method:"POST",redirect:"error",cache:"no-store",
    headers:{"Content-Type":"application/json"},body:JSON.stringify(params)})
  const v=await r.json()
  if(!r.ok)throw Error(typeof v?.error==="string"?v.error:"Unable to complete push request.")
  return v as T
}
export function UnibixPushPanel(){
  const [title,setTitle]=useState(""),[body,setBody]=useState(""),[draft,setDraft]=useState<Draft|null>(null)
  const [image,setImage]=useState("")
  const imagePreview=draft?.imageAssetId?pushImageUrl(draft.imageAssetId):null
  const [report,setReport]=useState<Report|null>(null),[busy,setBusy]=useState(false),[note,setNote]=useState("")
  useEffect(()=>{
    let id:string|null=null
    try{id=localStorage.getItem(storage)}catch{}
    if(id&&uuid.test(id)){
      const saved=id
      void api<Report>({action:"status",id:saved}).then(r=>{
        setReport(r);setDraft({id:saved,eligibleCount:r.eligibleCount??0,imageAssetId:r.imageAssetId})
        setTitle(r.title??"");setBody(r.body??"");setImage(r.imageAssetId?pushImageUrl(r.imageAssetId)??"":"")
      }).catch(()=>{void api<Report>({action:"status"}).then(setReport).catch(()=>{})})
    }else void api<Report>({action:"status"}).then(setReport).catch(()=>{})
  },[])
  async function run(fn:()=>Promise<void>){
    if(busy)return
    setBusy(true);setNote("")
    try{await fn()}catch(e){setNote(e instanceof Error?e.message:"Unable to complete the request.")}
    finally{setBusy(false)}
  }
  const action=(value:string,onClick:()=>void,disabled=false)=>
    <button type="button" disabled={busy||disabled} onClick={onClick} className="rounded-xl border px-3 py-2 text-sm disabled:opacity-50">{value}</button>
  return <section className="space-y-3 rounded-2xl border p-4" aria-label="UniBix campus push">
    <h2 className="text-lg font-semibold">UniBix push notifications</h2>
    <p className="text-sm">Send general campus announcements only. The audience includes opted-in, active Android installations. Don’t include private student information.</p>
    {!report?.enabled&&<p role="status" className="text-sm">Push sending is not available right now. No messages will be dispatched.</p>}
    <label className="block text-sm">Title<input value={title} maxLength={120} disabled={busy||!!draft} onChange={e=>setTitle(e.target.value)} className="block w-full rounded-lg border bg-transparent p-2"/></label>
    <label className="block text-sm">Message<textarea value={body} maxLength={400} disabled={busy||!!draft} onChange={e=>setBody(e.target.value)} className="block w-full rounded-lg border bg-transparent p-2"/></label>
    <label className="block text-sm">Notification image (optional)<input value={image} maxLength={160} disabled={busy||!!draft} onChange={e=>setImage(e.target.value)} placeholder="Paste a public Media Storage link or asset ID" aria-describedby="unibix-image-help" className="block w-full rounded-lg border bg-transparent p-2"/></label>
    <p id="unibix-image-help" className="text-xs">Use a public General or Advert JPG, PNG or WebP up to 1 MB. Supported Android notifications can show it when expanded.</p>
    {imagePreview&&<figure className="space-y-1"><figcaption className="text-sm">Reviewed image</figcaption>{/* A verified first-party storage asset only. */}{/* eslint-disable-next-line @next/next/no-img-element */}<img src={imagePreview} alt="Announcement image preview" referrerPolicy="no-referrer" className="max-h-48 w-auto rounded-lg object-contain"/></figure>}
    {!draft&&action("Preview audience",()=>void run(async()=>{
      const d=await api<Draft>({action:"preview",title,body,image})
      setDraft(d);setReport(r=>({...r,enabled:true,status:"draft"}))
    }),!report?.enabled||!title.trim()||!body.trim())}
    {!!draft&&<p className="text-sm">Reviewed audience: <strong>{draft.eligibleCount}</strong> devices. Recent opt-outs will be skipped.</p>}
    {!!draft&&report?.status==="draft"&&<div className="flex flex-wrap gap-2">
      {action("Edit draft",()=>{setDraft(null);setReport(r=>r?{enabled:r.enabled}:null)})}
      {action("Confirm and queue",()=>void run(async()=>{
        if(!window.confirm(`Queue this message for up to ${draft.eligibleCount} devices? Nothing is sent until you start dispatch.`))return
        await api({action:"queue",id:draft.id,expectedCount:draft.eligibleCount,confirm:true})
        try{localStorage.setItem(storage,draft.id)}catch{}
        setReport(await api<Report>({action:"status",id:draft.id}))
      }),!report.enabled||draft.eligibleCount<1)}
    </div>}
    {!!draft&&report?.status==="queued"&&<div className="space-y-2">
      <p className="text-sm">Queued {report.counts?.queued??0} · Firebase accepted {report.counts?.accepted??0} · Unconfirmed {report.counts?.unknown??0} · Not sent {(report.counts?.not_sent??0)+(report.counts?.unregistered??0)+(report.counts?.skipped??0)}</p>
      <div className="flex flex-wrap gap-2">
        {action("Send or resume queued push",()=>void run(async()=>{
          if(!window.confirm("Send the remaining queued notifications? Keep this page open until dispatch stops."))return
          // The queue is durable if the page closes. A later click resumes without
          // repeating a claim. Bound each operator action and each server request.
          for(let i=0;i<100;i++){
            const r=await api<{processed:number;recorded:number}>({action:"dispatch",id:draft.id,confirm:true})
            setReport(await api<Report>({action:"status",id:draft.id}))
            if(r.processed===0||r.recorded!==r.processed)break
          }
        }),!report.enabled||!(report.counts?.queued||report.counts?.sending))}
        {action("Refresh status",()=>void run(async()=>setReport(await api<Report>({action:"status",id:draft.id}))))}
        {!report.counts?.queued&&!report.counts?.sending&&action("New announcement",()=>{
          try{localStorage.removeItem(storage)}catch{}
          setDraft(null);setTitle("");setBody("");setImage("");setReport({enabled:report.enabled})
        })}
      </div>
    </div>}
    {busy&&<p role="status" className="text-sm">Working…</p>}
    {!!note&&<p role="alert" className="text-sm">{note}</p>}
  </section>
}
