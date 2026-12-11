"use client"

import Link from "next/link"

import {useEffect,useState,useCallback} from "react"
import {RefreshCw,Check,ShieldAlert,ChevronDown,ChevronUp,Mail} from "lucide-react"

type Item={
 id:string;category:string;area:string;display_name:string;email:string|null;subject:string;message:string;
 rating:number|null;status:"new"|"in_review"|"resolved"|"rejected"|"spam";approved_for_public:boolean;
 admin_note:string|null;created_at:string
}
const statuses=["new","in_review","resolved","rejected","spam"] as const
// One-to-one support replies use the email on the selected request, not campaign recipients.
function supportReplyHref(email:string,subject:string,body:string) {
 const address=email.trim()
 if (address.length>254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address)) return ""
 const line=subject.replace(/[\r\n]+/g," ").trim()
 if(!line||!body.trim())return ""
 // Percent-encode all header delimiters; the original form address is untrusted.
 return "mailto:"+encodeURIComponent(address).replace(/%40/g,"@")+"?subject="+encodeURIComponent(line)+"&body="+encodeURIComponent(body.trim())
}

function DirectSupportReply({email,originalSubject}:{email:string;originalSubject:string}){
 const [open,setOpen]=useState(false)
 const [subject,setSubject]=useState(()=>("Re: "+originalSubject.replace(/[\r\n]+/g," ")).slice(0,180))
 const [body,setBody]=useState("")
 const [review,setReview]=useState(false)
 const href=supportReplyHref(email,subject,body)
 if(!supportReplyHref(email,"Support reply","Check"))return null
 const field="mt-2 min-w-0 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-base text-white sm:text-sm"
 return <div className="mt-3 min-w-0">
  <button type="button" aria-expanded={open} onClick={()=>{setOpen(!open);setReview(false)}} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-cyan-500/40 px-3 text-xs font-bold text-cyan-200"><Mail size={15} aria-hidden/>{open?"Close direct reply":"Draft direct reply"}</button>
  {open&&<section aria-label="Direct support reply" className="mt-2 grid gap-3 rounded-xl border border-slate-700 bg-slate-950/40 p-3 sm:p-4">
   <div><h4 className="text-sm font-bold text-white">Direct support reply</h4><p className="mt-1 text-xs leading-5 text-slate-400">One reply about this request. It opens as a draft in your email app and isn’t sent automatically.</p></div>
   <p className="text-xs text-slate-300"><span className="font-bold">To:</span> <span className="break-all">{email}</span></p>
   {review?<div aria-label="Reply preview" className="min-w-0 rounded-lg border border-slate-700 p-3">
    <p className="break-words text-sm font-semibold text-white">{subject}</p>
    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-300">{body}</p>
   </div>:<>
    <label className="min-w-0 text-xs text-slate-300">Subject<input value={subject} onChange={e=>setSubject(e.target.value)} maxLength={180} className={field}/></label>
    <label className="min-w-0 text-xs text-slate-300">Reply<textarea rows={5} value={body} onChange={e=>setBody(e.target.value)} maxLength={1600} className={field} placeholder="Reply to the issue this student raised."/></label>
   </>}
   <div className="flex flex-wrap items-center gap-2">
    {review?<><button type="button" onClick={()=>setReview(false)} className="min-h-10 rounded-lg border border-slate-600 px-3 text-xs font-bold text-slate-200">Edit reply</button>{href&&<a href={href} className="inline-flex min-h-10 items-center rounded-lg bg-cyan-300 px-3 text-xs font-bold text-slate-950">Open draft in email app</a>}</>:<button type="button" disabled={!href} onClick={()=>setReview(true)} className="min-h-10 rounded-lg bg-cyan-300 px-3 text-xs font-bold text-slate-950 disabled:opacity-40">Review reply</button>}
   </div>
  </section>}
 </div>
}

export function StudentFeedbackTab(){
 const [items,setItems]=useState<Item[]>([])
 const [loading,setLoading]=useState(true)
 const [filter,setFilter]=useState("all")
 const [error,setError]=useState("")
 const [message,setMessage]=useState("")
 const [saving,setSaving]=useState<string|null>(null)
 const [notes,setNotes]=useState<Record<string,string>>({})
 const [expanded,setExpanded]=useState<Record<string,boolean>>({})
 const [editingNote,setEditingNote]=useState<Record<string,boolean>>({})
 const load=useCallback(async()=>{
  setLoading(true);setError("")
  try{
   const r=await fetch("/api/admin/student-feedback",{cache:"no-store"})
   const data=await r.json()
   if(!r.ok)throw new Error(data.error||"Unable to load inbox")
   setItems(data.items??[])
   setNotes(Object.fromEntries((data.items??[]).map((x:Item)=>[x.id,x.admin_note??""])))
  }catch(e){setError(e instanceof Error?e.message:"Unable to load inbox")}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void load()},[load])
 async function update(id:string, patch:Record<string,unknown>){
  setSaving(id);setError("");setMessage("")
  try{
   const r=await fetch("/api/admin/student-feedback",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,...patch})})
   const data=await r.json()
   if(!r.ok)throw new Error(data.error||"Could not update")
   setItems(current=>current.map(item=>item.id===id?{...item,...data.item}:item))
   setMessage("Update saved")
  }catch(e){setError(e instanceof Error?e.message:"Update failed")}
  finally{setSaving(null)}
 }
 const visible=items.filter(x=>filter==="all" ? x.status!=="spam" : filter.startsWith("category:") ? x.category===filter.slice(9)&&x.status!=="spam" : filter==="cbt_reports" ? x.category==="problem"&&x.area==="exam-practice"&&x.status!=="spam" : x.status===filter)
 const pending=items.filter(x=>x.status==="new").length
 const spamCount=items.filter(x=>x.status==="spam").length
 const cbtReports=items.filter(x=>x.category==="problem"&&x.area==="exam-practice").length
 return <div className="min-w-0 space-y-4">
  <header className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-400">Student voices</p><h2 className="mt-1 text-xl font-bold text-white">Review & Support Inbox</h2><p className="mt-2 text-xs text-slate-400">{items.length-spamCount} inbox messages · {pending} new · {spamCount} spam</p></div><button type="button" onClick={()=>void load()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-4 text-sm text-slate-200"><RefreshCw size={15}/> Refresh</button></header>
  <Link href="/admin/learning-contributions" className="inline-flex rounded-xl border border-cyan-500/35 px-4 py-2 text-sm text-cyan-200">CBT requests &amp; contributions</Link>
  {error&&<p role="alert" className="rounded-xl border border-rose-900 bg-rose-950/30 p-3 text-sm text-rose-300">{error}</p>}
  {message&&<p role="status" className="rounded-xl border border-emerald-900 bg-emerald-950/30 p-3 text-sm text-emerald-300">{message}</p>}
  <div className="flex flex-wrap gap-2">{["all","cbt_reports","category:contact","category:contribution","category:suggestion","category:problem",...statuses].map(s=><button key={s} type="button" onClick={()=>setFilter(s)} className={`rounded-full border px-3 py-2 text-xs font-semibold capitalize ${filter===s?"border-cyan-400 bg-cyan-500/15 text-cyan-200":"border-slate-700 text-slate-400 hover:text-white"}`}>{s==="cbt_reports"?`CBT reports (${cbtReports})`:s.startsWith("category:")?s.slice(9):s.replaceAll("_"," ")}</button>)}</div>
  {loading?<p className="py-10 text-sm text-slate-400">Loading inbox...</p>:visible.length===0?<p className="rounded-2xl border border-dashed border-slate-700 py-12 text-center text-sm text-slate-400">No messages in this category.</p>:<div className="space-y-3">{visible.map(item=><article key={item.id} className="min-w-0 w-full rounded-xl border border-slate-700 bg-slate-900/70 p-3 sm:rounded-2xl sm:p-5">
   <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">{item.category} · {item.area}</p><h3 className="mt-2 font-bold text-white">{item.subject}</h3><p className="mt-1 text-xs text-slate-400">{item.display_name} · {new Date(item.created_at).toLocaleString()} {item.email&&<>· <a href={`mailto:${item.email}`} className="text-cyan-300 underline">{item.email}</a></>}</p></div><span className="rounded-full border border-slate-600 px-3 py-1 text-xs font-semibold capitalize text-slate-300">{item.status.replaceAll("_"," ")}</span></div>
   {item.rating&&<p className="mt-3 text-amber-400">{"★".repeat(item.rating)}{"☆".repeat(5-item.rating)}</p>}
   <p className={`mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-200 ${expanded[item.id]?"":"line-clamp-3"}`}>{item.message}</p>
   {(item.message.length>180||item.message.includes("\\n"))&&<button type="button" aria-expanded={Boolean(expanded[item.id])} onClick={()=>setExpanded(v=>({...v,[item.id]:!v[item.id]}))} className="mt-2 inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-100">{expanded[item.id]?<>Show less <ChevronUp size={14}/></>:<>Read full message <ChevronDown size={14}/></>}</button>}
   {item.category==="problem"&&item.area==="exam-practice"&&(()=>{
     const match=item.message.match(/Exam ID: ([0-9a-f-]{36})\nQuestion ID: ([0-9a-f-]{36})/i)
     return match?<a href={`/admin?section=learning_library&exam_id=${encodeURIComponent(match[1])}&question_id=${encodeURIComponent(match[2])}`}
       className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-cyan-500/40 px-3 text-xs font-bold text-cyan-200 hover:bg-cyan-500/10">Open reported question in editor</a>:null
   })()}
   <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-700 pt-3"><label className="text-xs text-slate-300">Status<select value={item.status} disabled={saving===item.id} onChange={e=>void update(item.id,{status:e.target.value})} className="ml-2 rounded-lg border border-slate-600 bg-slate-950 px-2 py-2 text-sm text-white">{statuses.map(status=><option key={status} value={status}>{status.replaceAll("_"," ")}</option>)}</select></label>
    {item.category==="review"&&<label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={item.approved_for_public} disabled={saving===item.id||item.status==="rejected"||item.status==="spam"} onChange={e=>void update(item.id,{approved_for_public:e.target.checked})} className="accent-cyan-400"/> Approve public review</label>}
   </div>
   <div className="mt-3 flex flex-wrap items-center gap-2">
    {item.status!=="spam"?<button type="button" disabled={saving===item.id} onClick={()=>void update(item.id,{status:"spam"})} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-500/30 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"><ShieldAlert size={14}/> Mark as spam</button>:<button type="button" disabled={saving===item.id} onClick={()=>void update(item.id,{status:"in_review"})} className="inline-flex min-h-9 items-center rounded-lg border border-cyan-500/30 px-3 text-xs font-semibold text-cyan-300">Restore to inbox</button>}
    <button type="button" aria-expanded={Boolean(editingNote[item.id])} onClick={()=>setEditingNote(v=>({...v,[item.id]:!v[item.id]}))} className="inline-flex min-h-9 items-center rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300">{editingNote[item.id]?"Close note":"Internal note"}{item.admin_note&&!editingNote[item.id]?" · Saved":""}</button>
   </div>
   {item.email&&(item.category==="contact"||item.category==="problem")&&item.status!=="rejected"&&item.status!=="spam"&&<DirectSupportReply email={item.email} originalSubject={item.subject}/>}
   {editingNote[item.id]&&<div className="mt-3 flex min-w-0 flex-col items-stretch gap-2 rounded-xl border border-slate-700/70 bg-slate-950/40 p-3"><label className="min-w-0 w-full text-xs text-slate-400">Private note<textarea rows={2} value={notes[item.id]??""} onChange={e=>setNotes(v=>({...v,[item.id]:e.target.value}))} maxLength={2000} className="mt-2 min-w-0 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 p-3 text-base text-white sm:text-sm" placeholder="Follow-up details..."/></label><button type="button" disabled={saving===item.id} onClick={()=>void update(item.id,{admin_note:notes[item.id]??""})} className="inline-flex min-h-10 items-center justify-center gap-2 self-end rounded-xl bg-cyan-400 px-4 text-xs font-bold text-slate-950 disabled:opacity-40"><Check size={15}/> Save note</button></div>}
  </article>)}</div>}
 </div>
}
