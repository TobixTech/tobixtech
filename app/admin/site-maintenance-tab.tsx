"use client"

import {useCallback,useEffect,useMemo,useState} from "react"
import {AlertTriangle,Check,CheckCircle2,ChevronDown,Construction,ExternalLink,Globe2,Loader2,Plus,RefreshCcw,Save,ShieldCheck,Trash2} from "lucide-react"
import {DEFAULT_MAINTENANCE_MESSAGE,DEFAULT_MAINTENANCE_TITLE,normalizeMaintenancePath,type MaintenanceRule} from "@/lib/site-maintenance"

const suggestedPaths=[
 {label:"Entire public site",path:"*"},
 {label:"Homepage",path:"/"},
 {label:"About",path:"/about"},
 {label:"CBT practice",path:"/exam-practice"},
 {label:"Accommodation",path:"/accommodation"},
 {label:"Admission",path:"/admission"},
 {label:"Courses",path:"/courses"},
 {label:"Community",path:"/talk"},
 {label:"Contact",path:"/contact"},
 {label:"Study resources",path:"/study-resources"},
 {label:"JAMB guide",path:"/jamb-guide"},
 {label:"Projects",path:"/projects"},
]
type Rule=MaintenanceRule&{updated_at?:string}
const panel="rounded-2xl border border-white/10 bg-[#101c2a] p-4 sm:p-5"
const field="w-full rounded-xl border border-slate-600 bg-[#081421] px-3 py-3 text-sm text-white outline-none focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20"
const baseRule:Rule={path:"",enabled:false,include_children:false,title:DEFAULT_MAINTENANCE_TITLE,message:DEFAULT_MAINTENANCE_MESSAGE}
export function SiteMaintenanceTab(){
 const [rules,setRules]=useState<Rule[]>([])
 const [draft,setDraft]=useState<Rule|null>(null)
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [feedback,setFeedback]=useState("")
 const [error,setError]=useState("")
 const [filter,setFilter]=useState("")
 const load=useCallback(async()=>{
  setLoading(true);setError("")
  try{
   const res=await fetch("/api/admin/site-maintenance",{cache:"no-store"})
   const body=await res.json()
   if(!res.ok)throw new Error(body.error||"Unable to load site controls")
   setRules(Array.isArray(body.rules)?body.rules:[])
  }catch(err){setError(err instanceof Error?err.message:"Could not load site controls")}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void load()},[load])
 const sorted=useMemo(()=>rules.filter(rule=>(rule.path+" "+rule.title).toLowerCase().includes(filter.toLowerCase()))
  .sort((a,b)=>a.path==="*"?-1:b.path==="*"?1:a.path.localeCompare(b.path)),[rules,filter])
 const active=rules.filter(rule=>rule.enabled).length
 function edit(rule:Rule){setDraft({...rule});setError("");setFeedback("")}
 function begin(path:string){
  const found=rules.find(rule=>rule.path===path)
  edit(found??{...baseRule,path})
 }
 async function save(){
  if(!draft||saving)return
  const path=normalizeMaintenancePath(draft.path)
  if(!path){setError("Enter a page path beginning with /, or * for the entire public website.");return}
  if(draft.enabled && path==="*" && !window.confirm("Enable maintenance for the entire public site? Admin and essential APIs remain available, but public visitors will see the maintenance screen."))return
  setSaving(true);setError("");setFeedback("")
  try{
   const response=await fetch("/api/admin/site-maintenance",{
    method:"PUT",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({...draft,path})
   })
   const body=await response.json()
   if(!response.ok)throw new Error(body.error||"Could not save")
   setDraft(null)
   setFeedback(path==="*"?"Site-wide setting saved.":"Page availability saved.")
   await load()
  }catch(err){setError(err instanceof Error?err.message:"Unable to save")}
  finally{setSaving(false)}
 }
 async function changeEnabled(rule:Rule,enabled:boolean){
  if(saving)return
  if(enabled&&rule.path==="*"&&!window.confirm("Turn ON site-wide maintenance? All public pages will show the maintenance message."))return
  setSaving(true);setError("");setFeedback("")
  try{
   const response=await fetch("/api/admin/site-maintenance",{
    method:"PUT",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({...rule,enabled})
   })
   const body=await response.json()
   if(!response.ok)throw new Error(body.error||"Could not change availability")
   setFeedback((enabled?"Maintenance enabled for ":"Page reopened: ")+rule.path)
   await load()
  }catch(err){setError(err instanceof Error?err.message:"Unable to update")}
  finally{setSaving(false)}
 }
 async function remove(rule:Rule){
  if(rule.path==="*"||saving)return
  if(!window.confirm('Remove the custom maintenance control for "'+rule.path+'"?'))return
  setSaving(true);setError("")
  try{
   const response=await fetch("/api/admin/site-maintenance?path="+encodeURIComponent(rule.path),{method:"DELETE"})
   const body=await response.json()
   if(!response.ok)throw new Error(body.error||"Could not remove")
   setFeedback("Page setting removed.");await load()
  }catch(err){setError(err instanceof Error?err.message:"Unable to remove")}
  finally{setSaving(false)}
 }
 return <section className="space-y-5 text-white">
  <div className={panel+" flex flex-wrap items-start justify-between gap-4"}>
   <div><p className="text-xs font-bold uppercase tracking-[.15em] text-cyan-300">Website availability</p>
    <h2 className="mt-2 text-2xl font-extrabold">Page development controls</h2>
    <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-400">Show visitors a polished "We're working on this page" message while you make changes. Turn the homepage, an individual page, a section with child pages or the entire public site on and off at any time.</p>
   </div>
   <div className="flex gap-2"><button type="button" onClick={()=>void load()} disabled={loading} className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-white/10"><RefreshCcw size={16}/></button>
    <button type="button" onClick={()=>begin("")} className="inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-xs font-bold text-[#061523]"><Plus size={16}/> Add page</button></div>
  </div>
  <div className="grid gap-3 sm:grid-cols-3">
   <div className={panel}><p className="text-xs font-bold text-slate-400">Configured pages / sections</p><p className="mt-2 text-3xl font-black">{rules.length}</p></div>
   <div className={panel}><p className="text-xs font-bold text-slate-400">Maintenance rules enabled</p><p className="mt-2 text-3xl font-black text-amber-300">{active}</p></div>
   <div className={panel}><p className="text-xs font-bold text-slate-400">Admin access</p><p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-emerald-300"><ShieldCheck size={17}/> Always available</p></div>
  </div>
  <div className={panel}>
   <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">Quick access</h3><p className="mt-1 text-xs text-slate-400">Choose a page, then customize its message.</p></div><span className="text-xs text-slate-500">All rules start OFF</span></div>
   <div className="mt-4 flex flex-wrap gap-2">{suggestedPaths.map(item=><button key={item.path} type="button" onClick={()=>begin(item.path)} className="rounded-xl border border-slate-700 bg-slate-950/30 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-cyan-400 hover:text-cyan-300">{item.label}</button>)}</div>
  </div>
  {feedback&&<p role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-200"><CheckCircle2 className="mr-2 inline" size={16}/>{feedback}</p>}
  {error&&<p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200"><AlertTriangle className="mr-2 inline" size={16}/>{error}</p>}
  {draft&&<div className={panel+" space-y-4 border-cyan-300/40"}>
   <div className="flex items-center justify-between gap-2"><h3 className="text-lg font-bold">{rules.some(rule=>rule.path===draft.path)?"Edit page availability":"Add page / section"}</h3>
    <button type="button" onClick={()=>setDraft(null)} className="text-sm text-slate-400 hover:text-white">Cancel</button></div>
   <div className="grid gap-4 sm:grid-cols-2">
    <label className="text-sm font-semibold text-slate-200">Page path
     <input className={field+" mt-2"} placeholder="/exam-practice or /" value={draft.path} onChange={e=>setDraft(v=>v?{...v,path:e.target.value}:v)} disabled={rules.some(rule=>rule.path===draft.path)}/>
     <span className="mt-2 block text-xs font-normal text-slate-500">Use * for the whole website. Protected /admin and /api routes are exempt.</span>
    </label>
    <div className="flex flex-col justify-end gap-3">
     <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="accent-cyan-300" checked={draft.enabled} onChange={e=>setDraft(v=>v?{...v,enabled:e.target.checked}:v)}/> Show maintenance screen</label>
     <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="accent-cyan-300" checked={draft.include_children} disabled={draft.path==="*"} onChange={e=>setDraft(v=>v?{...v,include_children:e.target.checked}:v)}/> Include subpages</label>
    </div>
   </div>
   <label className="block text-sm font-semibold">Maintenance heading<input className={field+" mt-2"} maxLength={120} value={draft.title} onChange={e=>setDraft(v=>v?{...v,title:e.target.value}:v)}/></label>
   <label className="block text-sm font-semibold">Message shown to visitors<textarea className={field+" mt-2 min-h-28"} maxLength={600} value={draft.message} onChange={e=>setDraft(v=>v?{...v,message:e.target.value}:v)}/></label>
   <div className="rounded-xl border border-cyan-400/15 bg-[#071523] p-5">
    <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">Visitor preview</p>
    <div className="mt-4 flex items-start gap-4"><div className="rounded-xl bg-cyan-300/10 p-3 text-cyan-300"><Construction size={24}/></div><div><p className="text-lg font-bold">{draft.title}</p><p className="mt-2 text-sm leading-6 text-slate-400">{draft.message}</p></div></div>
   </div>
   <button type="button" disabled={saving} onClick={()=>void save()} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-300 px-5 text-sm font-extrabold text-[#071725] disabled:opacity-50">{saving?<Loader2 className="animate-spin" size={18}/>:<Save size={18}/>} Save page setting</button>
  </div>}
  <div className={panel}>
   <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h3 className="font-bold">Managed site pages</h3>
    <input className={field+" max-w-xs"} value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Search page or route…" aria-label="Search managed pages" /></div>
   {loading?<p className="py-10 text-center text-sm text-slate-400"><Loader2 className="mr-2 inline animate-spin" size={16}/>Loading pages…</p>:
    <div className="space-y-3">{sorted.map(rule=><div key={rule.path} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-slate-950/35 px-4 py-4">
     <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-bold text-cyan-200">{rule.path==="*"?"Entire public site":rule.path}</span>
      {rule.include_children&&<span className="rounded-full bg-slate-700 px-2 py-1 text-[10px] font-semibold">Includes subpages</span>}
      <span className={"rounded-full px-2 py-1 text-[10px] font-bold "+(rule.enabled?"bg-amber-500/15 text-amber-200":"bg-emerald-500/15 text-emerald-300")}>{rule.enabled?"Under development":"Available"}</span></div>
     <p className="mt-1 truncate text-xs text-slate-400">{rule.title}</p></div>
     <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={saving} onClick={()=>void changeEnabled(rule,!rule.enabled)}
       className={"rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50 "+(rule.enabled?"bg-emerald-400/15 text-emerald-200":"bg-amber-400/15 text-amber-200")}>
        {rule.enabled?"Reopen":"Set under development"}</button>
      <button type="button" onClick={()=>edit(rule)} className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold hover:bg-white/10">Edit</button>
      {rule.path!=="*"&&<button type="button" onClick={()=>void remove(rule)} aria-label={"Remove "+rule.path} className="rounded-lg border border-rose-900/40 px-3 py-2 text-rose-300 hover:bg-rose-500/10"><Trash2 size={15}/></button>}
     </div>
    </div>)}
    {sorted.length===0&&<p className="py-5 text-center text-sm text-slate-500">No matching page rules. Use Add page to manage another route.</p>}
   </div>}
  </div>
  <p className="text-xs leading-6 text-slate-500">Changes take effect on new public requests, normally within about 10 seconds. Setting a parent route to include subpages can also block forms or payment pages within that section. Check important student workflows before turning it on.</p>
 </section>
}
