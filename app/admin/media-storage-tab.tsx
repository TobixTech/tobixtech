"use client"

import {useCallback,useEffect,useMemo,useState} from "react"
import {HardDrive,RefreshCw,Cloud,ShieldCheck,AlertTriangle} from "lucide-react"

type Item={id:string;file_name:string;purpose:string;visibility:string;bytes:number;
 status:string;r2_ready:boolean;b2_ready:boolean;created_at:string}
type Report={configured:{r2:boolean;b2:boolean};configurationIssues?:{r2:string[];b2:string[]};total:number;assets:Item[]}
const fmt=(v:number)=>v>=1048576?`${(v/1048576).toFixed(1)} MB`:`${Math.round(v/1024)} KB`
export function MediaStorageTab(){
 const [data,setData]=useState<Report|null>(null)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState("")
 const refresh=useCallback(async()=>{
  setLoading(true);setError("")
  try{
   const response=await fetch("/api/admin/media",{cache:"no-store"})
   const body=await response.json()
   if(!response.ok)throw new Error(body.error||"Storage unavailable")
   setData(body)
  }catch(e){setError(e instanceof Error?e.message:"Could not load storage records")}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void refresh()},[refresh])
 const stats=useMemo(()=>{
  const items=data?.assets??[]
  return {ready:items.filter(i=>i.status==="ready").length,
   replicated:items.filter(i=>i.r2_ready&&i.b2_ready).length,
   pending:items.filter(i=>i.status!=="ready"||!(i.r2_ready&&i.b2_ready)).length,
   size:items.reduce((sum,i)=>sum+i.bytes,0)}
 },[data])
 return <section className="space-y-5 text-white">
  <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-cyan-300">Resilient media</p><h2 className="mt-1 text-xl font-extrabold">Storage Health</h2><p className="mt-1 text-xs leading-5 text-slate-400">Cloudflare R2 primary · Backblaze B2 backup · Supabase inventory</p></div><button type="button" disabled={loading} onClick={()=>void refresh()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm font-semibold hover:border-cyan-300 disabled:opacity-50"><RefreshCw size={16}/> Refresh</button></header>
  {error&&<p role="alert" className="rounded-xl border border-rose-700/50 bg-rose-900/20 p-4 text-sm text-rose-200">{error}</p>}
  {data&&!data.configured.b2&&<div role="status" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-100">
   <p className="font-bold">Backups are not configured</p>
   <p className="mt-1 leading-6">Cloudflare R2 is the primary store, but Backblaze B2 is not configured. Files are not fully protected until both providers contain verified copies. Set up a private B2 bucket and configure B2_ENDPOINT, B2_REGION, B2_BUCKET, B2_ACCESS_KEY_ID and B2_SECRET_ACCESS_KEY in the server-only Vercel environment variables, then redeploy. Never paste secret keys into this page or chat.</p>
   {!!data.configurationIssues?.b2?.length&&<div className="mt-3 rounded-lg border border-amber-300/25 p-3"><p className="font-semibold">Configuration checks:</p><ul className="mt-1 list-inside list-disc">{data.configurationIssues.b2.map(issue=><li key={issue}>{issue}</li>)}</ul></div>}
   <p className="mt-2 text-amber-200">Existing uploads will not back up automatically just because credentials are added. They need a separate, authorized replication and verification process.</p>
  </div>}
  {data&&data.assets.some(i=>i.status==="pending")&&<p role="status" className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-sm text-sky-100">Some uploads are still pending. Check the upload flow and verify the underlying objects before marking them ready; refreshing this page cannot retry an upload.</p>}
  <div className="grid gap-3 sm:grid-cols-2">
   {(["r2","b2"] as const).map(provider=><div key={provider} className="rounded-2xl border border-slate-700 bg-slate-900/70 p-4"><div className="flex items-center gap-3"><Cloud className="text-cyan-300" size={22}/><p className="font-semibold">{provider==="r2"?"Cloudflare R2 · Primary":"Backblaze B2 · Backup"}</p></div><p className="mt-3 text-xs text-slate-300">{data?.configured[provider]?"Credentials configured":"Not configured yet"}</p></div>)}
  </div>
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[
   {label:"Total files",value:String(data?.total??0)},
   {label:"Ready (recent)",value:String(stats.ready)},
   {label:"Backed up (recent)",value:String(stats.replicated)},
   {label:"Need attention (recent)",value:String(stats.pending)}
  ].map(card=><div key={card.label} className="rounded-xl border border-slate-700 bg-slate-900/60 p-3"><p className="text-xs text-slate-400">{card.label}</p><p className="mt-2 text-xl font-bold">{card.value}</p></div>)}</div>
  <p className="text-xs text-slate-400">Backup counts reflect the latest 200 files. An asset is protected only when both copies are verified. Credentials and billing usage are not displayed here.</p>
  {loading?<p className="py-6 text-sm text-slate-400">Loading media inventory...</p>:<div className="space-y-2">
   {(data?.assets??[]).map(item=><article key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-700/70 bg-slate-900/60 p-3">
    <div className="flex min-w-0 items-center gap-3"><HardDrive className="shrink-0 text-slate-400" size={18}/><div className="min-w-0"><p className="max-w-[18rem] truncate text-sm font-semibold">{item.file_name}</p><p className="mt-1 text-xs text-slate-400">{item.purpose} · {item.visibility} · {fmt(item.bytes)} · {new Date(item.created_at).toLocaleDateString()}</p></div></div>
    <div className="flex items-center gap-2 text-xs">{item.r2_ready&&item.b2_ready?<span className="inline-flex items-center gap-1 text-emerald-300"><ShieldCheck size={15}/> Protected</span>:<span className="inline-flex items-center gap-1 text-amber-300"><AlertTriangle size={15}/> {item.status==="pending"?"Awaiting upload":"Backup incomplete"}</span>}{item.visibility==="public"&&item.status==="ready"&&<a href={`/api/media/${item.id}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-cyan-500/30 px-2 py-1 font-semibold text-cyan-300">View</a>}</div>
   </article>)}
   {!loading&&!(data?.assets?.length)&&<p className="rounded-xl border border-dashed border-slate-700 px-5 py-10 text-center text-sm text-slate-400">No media has been uploaded through the new storage system yet.</p>}
  </div>}
 </section>
}
