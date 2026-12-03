"use client"

import {useCallback,useEffect,useMemo,useRef,useState} from "react"
import {Activity,CheckCircle2,Clock3,FileText,Mail,RefreshCw,Send,ShieldCheck,Sparkles,Users,AlertTriangle,BookOpen,CalendarClock} from "lucide-react"

import {decodeCampaignAudience,MAX_PASTED_RECIPIENT_CHARS,normalizeCampaignEmail,pastedCampaignTokens,resolveCampaignSelection,type CampaignStudent} from "@/lib/email-campaign-selection"

type RecipientSummary={invalid:number;duplicate:number;ineligible:number;skipped:number}
type Review={students:CampaignStudent[];summary:RecipientSummary;reviewId:string;reviewToken:string}

type Campaign={audience?:string|null;id:string;name:string;headline?:string|null;template_type:string;subject:string;preheader?:string|null;content:string;cta_label?:string|null;cta_url?:string|null;status:string;recipient_count:number;sent_count:number;failed_count:number;created_at:string}
type Event={id:string;event_type:string;recipient_email:string;subject:string;status:string;attempts:number;created_at:string;sent_at:string|null}
type Stats={pending:number;failed:number;sent:number;subscribers:number;enabledPreferences:number;profiles:number;preferenceRecords:number;cbtSubscribers:number}
type Form={name:string;subject:string;headline:string;content:string;ctaLabel:string;ctaUrl:string;preheader:string}
type View="overview"|"drafts"|"compose"|"automation"|"delivery"|"audience"
const templates={
 custom:{label:"Custom announcement",emoji:"✉️",subject:"",headline:"An update from TobixFuoye",content:"",ctaLabel:"Visit TobixFuoye",ctaUrl:"https://tobixfuoye.com.ng"},
 cbt:{label:"CBT study update",emoji:"📚",subject:"📚 New CBT resources for your studies",headline:"Keep your study momentum",content:"Fresh practice materials are available. Review your topics and continue improving with TobixFuoye.",ctaLabel:"Continue practising",ctaUrl:"https://tobixfuoye.com.ng/exam-practice"},
 revision:{label:"Revision encouragement",emoji:"🎯",subject:"🎯 Your next revision session",headline:"Ready for a little revision?",content:"A short practice session can help reinforce what you've learned. Open your revision dashboard and focus on the topics needing attention.",ctaLabel:"Open revision",ctaUrl:"https://tobixfuoye.com.ng/exam-practice/revision"},
 admission:{label:"Admission update",emoji:"🎓",subject:"🎓 FUOYE admission information",headline:"An important admission update",content:"Check the official university portal for verified announcements. Do not share your login credentials with anyone.",ctaLabel:"Admission guide",ctaUrl:"https://tobixfuoye.com.ng/jamb-guide"},
 accommodation:{label:"Accommodation availability",emoji:"🏠",subject:"🏠 Student accommodation update",headline:"Accommodation information",content:"Review verified accommodation updates on TobixFuoye. Please confirm current availability before making any payment.",ctaLabel:"Accommodation",ctaUrl:"https://tobixfuoye.com.ng/accommodation"},
} as const
const field="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300"
const views:[View,string][]=[["overview","Overview"],["drafts","Drafts"],["compose","Compose"],["automation","Automations"],["delivery","Delivery log"],["audience","Audience"]]
const count=(value:number)=>new Intl.NumberFormat("en-NG").format(value)
export function EmailCampaignsTab(){
 const [view,setView]=useState<View>("overview")
 const [campaigns,setCampaigns]=useState<Campaign[]>([])
 const [events,setEvents]=useState<Event[]>([])
 const [stats,setStats]=useState<Stats>({pending:0,failed:0,sent:0,subscribers:0,enabledPreferences:0,profiles:0,preferenceRecords:0,cbtSubscribers:0})
 const [template,setTemplate]=useState<keyof typeof templates>("custom")
 const [editingId,setEditingId]=useState<string|null>(null)
 const [form,setForm]=useState<Form>({...templates.custom,name:"",preheader:""})
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState("")
 const [notice,setNotice]=useState("")
 const [dashboardReady,setDashboardReady]=useState(false)
 const [eligible,setEligible]=useState<CampaignStudent[]>([])
 const [recipientIds,setRecipientIds]=useState<string[]>([])
 const [pastedRecipients,setPastedRecipients]=useState("")
 const [recipientSearch,setRecipientSearch]=useState("")
 const [eligibleState,setEligibleState]=useState<"idle"|"loading"|"ready"|"error">("idle")
 const [review,setReview]=useState<Review|null>(null)
 const reviewTitle=useRef<HTMLHeadingElement>(null)
 const loadEligible=useCallback(async()=>{
  setEligibleState("loading")
  try{
   const response=await fetch("/api/admin/email/campaigns?view=eligible",{cache:"no-store"})
   const result=await response.json()
   if(!response.ok||!Array.isArray(result.students))throw new Error("Could not load eligible students")
   setEligible(result.students)
   setEligibleState("ready")
  }catch{
   setEligible([])
   setEligibleState("error")
  }
 },[])
 useEffect(()=>{if(view==="compose"&&eligibleState==="idle")void loadEligible()},[view,eligibleState,loadEligible])
 useEffect(()=>{if(review)reviewTitle.current?.focus()},[review])
 const selection=useMemo(()=>resolveCampaignSelection(eligible,recipientIds,pastedRecipients),[eligible,recipientIds,pastedRecipients])
 const selectedIds=useMemo(()=>new Set(selection.selected.map(student=>student.id)),[selection])
 const filteredStudents=useMemo(()=>{
  const search=recipientSearch.trim().toLowerCase()
  return eligible.filter(student=>!search||student.email.includes(search)||student.name.toLowerCase().includes(search))
 },[eligible,recipientSearch])
 function resetRecipients(ids:string[]=[]){
  setRecipientIds(ids)
  setPastedRecipients("")
  setRecipientSearch("")
  setReview(null)
 }
 function toggleRecipient(student:CampaignStudent,checked:boolean){
  setReview(null)
  if(checked){
   setRecipientIds(current=>current.includes(student.id)?current:[...current,student.id])
  }else{
   setRecipientIds(current=>current.filter(id=>id!==student.id))
   setPastedRecipients(current=>pastedCampaignTokens(current).filter(token=>normalizeCampaignEmail(token)!==student.email).join("\n"))
  }
 }
 const load=useCallback(async()=>{
  setLoading(true);setError("")
  try{
   const [campaignResponse,dashboardResponse]=await Promise.all([
    fetch("/api/admin/email/campaigns",{cache:"no-store"}),fetch("/api/admin/email/dashboard",{cache:"no-store"})
   ])
   const campaignData=await campaignResponse.json().catch(()=>({}))
   if(!campaignResponse.ok)throw new Error(campaignData.error||"Could not load campaigns")
   setCampaigns(campaignData.campaigns||[])
   if(dashboardResponse.ok){
    const dashboard=await dashboardResponse.json()
    setStats(dashboard.stats)
    setEvents(dashboard.events||[])
    setDashboardReady(true)
   }else{
    setDashboardReady(false)
    setError("Delivery dashboard requires the Email Studio v2 database migration.")
   }
  }catch(e){setError(e instanceof Error?e.message:"Email Studio could not load")}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void load()},[load])
 const words=useMemo(()=>form.content.trim().split(/\s+/).filter(Boolean).length,[form.content])
 const update=<K extends keyof Form>(key:K,value:Form[K])=>{setReview(null);setForm(current=>({...current,[key]:value}))}
 function choose(key:keyof typeof templates){resetRecipients();setEditingId(null);setTemplate(key);setForm({...templates[key],name:key==="custom"?"":templates[key].label,preheader:""});setView("compose");setNotice("")}
 function openDraft(c:Campaign){
  if(c.status!=="draft")return
  resetRecipients(decodeCampaignAudience(c.audience))
  setEditingId(c.id)
  setTemplate(c.template_type in templates?c.template_type as keyof typeof templates:"custom")
  setForm({name:c.name,headline:c.headline||c.name,subject:c.subject,preheader:c.preheader||"",
    content:c.content,ctaLabel:c.cta_label||"",ctaUrl:c.cta_url||""})
  setError("");setNotice("");setView("compose")
 }
 function duplicate(c:Campaign){
  resetRecipients()
  setEditingId(null)
  setTemplate(c.template_type in templates?c.template_type as keyof typeof templates:"custom")
  setForm({name:c.name+" (copy)",headline:c.headline||c.name,subject:c.subject,preheader:c.preheader||"",
    content:c.content,ctaLabel:c.cta_label||"",ctaUrl:c.cta_url||""})
  setView("compose");setNotice("New unsaved copy. Save it as a separate draft.")
 }
 async function removeDraft(c:Campaign){
  if(c.status!=="draft"||!confirm('Delete the draft "'+c.name+'"? This cannot be undone.'))return
  setSaving(true);setError("")
  try{
   const response=await fetch("/api/admin/email/campaigns?id="+encodeURIComponent(c.id),{method:"DELETE"})
   const result=await response.json().catch(()=>({}))
   if(!response.ok)throw new Error(result.error||"Unable to delete draft")
   if(editingId===c.id)setEditingId(null)
   setNotice("Draft deleted")
   await load()
  }catch(e){setError(e instanceof Error?e.message:"Unable to delete draft")}
  finally{setSaving(false)}
 }
 async function save(action:"draft"|"review"|"send"|"test"){
  if(saving)return
  setError("");setNotice("")
  if(!form.subject.trim()||!form.content.trim()){setError("Subject and message are required.");return}
  if(form.ctaUrl&&!/^https:\/\//i.test(form.ctaUrl)){setError("Button link must start with https://");return}
  if(action==="send"&&!review){setError("Review the recipients first.");return}
  if(action==="review")setReview(null)
  setSaving(true)
  try{
   const response=await fetch("/api/admin/email/campaigns",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action,templateType:template,...form,...(editingId?{id:editingId}:{}),...(action!=="test"?{recipientIds,pastedRecipients}:{}),...(action==="send"&&review?{reviewId:review.reviewId,reviewToken:review.reviewToken}:{})})})
   const result=await response.json().catch(()=>({}))
   if(!response.ok){
    if(action==="send"&&response.status===409){setReview(null);void loadEligible()}
    throw new Error(result.error||"Unable to save message")
   }
   if(action==="review"){setReview(result);return}
   if(action==="draft"&&result.campaign?.id){
    setEditingId(result.campaign.id)
    resetRecipients(decodeCampaignAudience(result.campaign.audience))
   }
   if(action==="send"){resetRecipients();setEditingId(null);setView("overview")}
   setNotice(action==="draft"?`Draft saved. ${result.summary?.skipped?result.summary.skipped+" skipped; only eligible recipients were saved.":"Reopen it to edit or review recipients."}`:action==="test"?"Test email submitted to your admin address":
    `Queued ${result.queued??0} subscribed recipients${result.failed?` (${result.failed} failed to queue)`:""}`)
   await load()
  }catch(e){setError(e instanceof Error?e.message:"Email operation failed")}
  finally{setSaving(false)}
 }
 const drafts=campaigns.filter(c=>c.status==="draft")
 const formatDate=(value:string)=>new Date(value).toLocaleString()
 return <div className="min-w-0 space-y-5 text-slate-100">
  <header className="flex flex-wrap items-center justify-between gap-3">
   <div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-cyan-300">TobixFuoye · Communications</p>
   <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Email Studio <span className="text-cyan-300">v2</span></h2>
   <p className="mt-1 max-w-xl text-xs leading-5 text-slate-400">Student communication, study updates and email preferences.</p></div>
   <button type="button" onClick={()=>void load()} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-3 text-xs font-bold text-slate-200 disabled:opacity-40"><RefreshCw size={15}/>{loading?"Loading":"Refresh"}</button>
  </header>
  {error&&<p role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">{error}</p>}
  {notice&&<p role="status" className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs text-cyan-200">{notice}</p>}
  <nav aria-label="Email Studio sections" className="flex gap-2 overflow-x-auto pb-1">
   {views.map(([key,label])=><button key={key} type="button" onClick={()=>setView(key)}
    className={`min-h-10 shrink-0 rounded-xl px-3 text-xs font-semibold ${view===key?"bg-cyan-300 text-slate-950":"border border-slate-700 bg-slate-900 text-slate-300"}`}>{label}</button>)}
  </nav>
  {view==="overview"&&<div className="space-y-5">
   <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
    {([{label:"Enabled email preferences",value:stats.enabledPreferences,icon:Users},{label:"Queued",value:stats.pending,icon:Clock3},
       {label:"Delivered",value:stats.sent,icon:CheckCircle2},{label:"Failed",value:stats.failed,icon:AlertTriangle}] as const).map(x=>
     <article key={x.label} className="rounded-2xl border border-slate-700 bg-slate-900/70 p-3 sm:p-4"><x.icon className="text-cyan-300" size={18}/><p className="mt-3 text-2xl font-extrabold">{dashboardReady?count(x.value):"—"}</p><p className="text-xs text-slate-400">{x.label}</p></article>)}
   </div>
   <div className="grid gap-4 lg:grid-cols-2">
    <section className="rounded-2xl border border-slate-700 bg-slate-900/60 p-4">
     <h3 className="text-sm font-bold">Start from a template</h3>
     <div className="mt-3 grid grid-cols-2 gap-2">{Object.entries(templates).map(([key,t])=><button type="button" key={key} onClick={()=>choose(key as keyof typeof templates)} className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-left text-xs hover:border-cyan-400"><span className="text-lg">{t.emoji}</span><p className="mt-2 font-semibold">{t.label}</p></button>)}</div>
    </section>
    <section className="rounded-2xl border border-slate-700 bg-slate-900/60 p-4">
     <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-sm font-bold"><Activity size={16} className="text-cyan-300"/> Latest campaigns</h3><button type="button" onClick={()=>setView("drafts")} className="text-xs font-semibold text-cyan-300">Manage {drafts.length} drafts</button></div>
     <div className="mt-3 space-y-2">{campaigns.slice(0,6).map(c=><div key={c.id} className="rounded-lg border border-slate-800 p-3"><div className="flex flex-wrap justify-between gap-2 text-xs"><strong>{c.name}</strong><span className="text-cyan-300">{c.status}</span></div><p className="mt-1 text-[11px] text-slate-400">{formatDate(c.created_at)}</p>{c.status==="draft"&&<button type="button" onClick={()=>openDraft(c)} className="mt-2 rounded-lg border border-cyan-400/40 px-3 py-2 text-xs font-bold text-cyan-300">Edit draft</button>}</div>)}
      {!campaigns.length&&<p className="py-5 text-xs text-slate-400">No campaigns yet.</p>}</div>
    </section>
   </div>
  </div>}
  {view==="drafts"&&<section className="space-y-3 rounded-2xl border border-slate-700 bg-slate-900/60 p-4 sm:p-5">
   <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">Saved drafts ({drafts.length})</h3><p className="mt-1 text-xs text-slate-400">Reopen, edit, test, duplicate or delete. Sending uses the same saved campaign.</p></div><button type="button" onClick={()=>choose("custom")} className="rounded-lg bg-cyan-300 px-3 py-2 text-xs font-bold text-slate-950">New draft</button></div>
   {drafts.length?drafts.map(c=><article key={c.id} className="rounded-xl border border-slate-700 bg-slate-950/60 p-3 sm:p-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><p className="text-sm font-bold">{c.name}</p><p className="mt-1 break-words text-xs text-slate-300">{c.subject}</p><p className="mt-1 text-[11px] text-slate-500">{formatDate(c.created_at)}</p></div><span className="rounded-full border border-cyan-400/30 px-2 py-1 text-[11px] text-cyan-300">Draft</span></div>
    <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={()=>openDraft(c)} className="rounded-lg bg-cyan-300 px-3 py-2 text-xs font-bold text-slate-950">Edit / Send</button>
    <button type="button" onClick={()=>duplicate(c)} className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold">Duplicate</button>
    <button type="button" disabled={saving} onClick={()=>void removeDraft(c)} className="rounded-lg border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-300 disabled:opacity-50">Delete</button></div>
   </article>):<p className="py-8 text-center text-sm text-slate-400">No drafts yet. Create one using a campaign template.</p>}
  </section>}
  {view==="compose"&&<div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_350px]">
    <section className="min-w-0 space-y-4 rounded-2xl border border-slate-700 bg-slate-900/70 p-4 sm:p-5">
     <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-bold"><Sparkles className="text-cyan-300" size={18}/>{editingId?"Edit saved draft":"Compose announcement"}</h3>{editingId&&<button type="button" className="text-xs font-semibold text-cyan-300" onClick={()=>setView("drafts")}>Back to drafts</button>}</div>
     <label className="block text-xs text-slate-300">Template<select className={field} value={template} onChange={e=>choose(e.target.value as keyof typeof templates)}>{Object.entries(templates).map(([key,t])=><option key={key} value={key}>{t.emoji} {t.label}</option>)}</select></label>
     <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-xs text-slate-300">Internal campaign name<input className={field} value={form.name} onChange={e=>update("name",e.target.value)}/></label>
      <label className="text-xs text-slate-300">Subject<input className={field} maxLength={180} value={form.subject} onChange={e=>update("subject",e.target.value)}/></label>
     </div>
     <label className="block text-xs text-slate-300">Preheader<input className={field} maxLength={180} value={form.preheader} onChange={e=>update("preheader",e.target.value)}/></label>
     <label className="block text-xs text-slate-300">Headline<input className={field} value={form.headline} onChange={e=>update("headline",e.target.value)}/></label>
     <label className="block text-xs text-slate-300">Message<textarea rows={7} className={field+" resize-y leading-6"} value={form.content} onChange={e=>update("content",e.target.value)}/><span className="mt-1 block text-right text-slate-500">{words} words</span></label>
     <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-xs text-slate-300">Action label<input className={field} value={form.ctaLabel} onChange={e=>update("ctaLabel",e.target.value)}/></label>
      <label className="text-xs text-slate-300">Secure destination<input className={field} type="url" value={form.ctaUrl} onChange={e=>update("ctaUrl",e.target.value)}/></label>
     </div>
     <fieldset disabled={saving} className="min-w-0 space-y-3 rounded-xl border border-slate-700 p-3 sm:p-4">
      <legend className="px-1 text-sm font-bold">Recipients</legend>
      <p className="text-xs leading-5 text-slate-400">Only registered students who explicitly opted in to campaign emails are eligible. No recipients are selected by default.</p>
      <label className="block text-xs text-slate-300">Paste email addresses
       <textarea className={field+" resize-y"} rows={3} maxLength={MAX_PASTED_RECIPIENT_CHARS} autoComplete="off" autoCapitalize="none" spellCheck={false}
        placeholder="Separate addresses with commas or new lines" value={pastedRecipients}
        onChange={e=>{setReview(null);setPastedRecipients(e.target.value)}}/>
      </label>
      <div aria-live="polite" className="break-words text-xs leading-5 text-slate-300">
       {eligibleState==="ready"?<><strong className="text-cyan-200">{selection.selected.length} selected</strong> · {selection.skipped} skipped
        {selection.skipped>0&&<p className="text-amber-200">{selection.invalid} invalid · {selection.duplicate} duplicate · {selection.ineligible} not eligible</p>}</>:
        eligibleState==="error"?"Eligibility unavailable. Refresh the list before reviewing.":"Checking eligible registered students…"}
      </div>
      <div className="flex flex-wrap items-center gap-2">
       <button type="button" className="min-h-11 rounded-lg border border-cyan-500/50 px-3 text-xs font-bold text-cyan-200 disabled:opacity-50"
        disabled={eligibleState!=="ready"||!eligible.length} onClick={()=>{setReview(null);setRecipientIds(eligible.map(student=>student.id));setPastedRecipients("")}}>Select all eligible</button>
       <button type="button" className="min-h-11 rounded-lg border border-slate-700 px-3 text-xs font-bold text-slate-200"
        onClick={()=>resetRecipients()}>Clear selection</button>
       <button type="button" className="min-h-11 px-2 text-xs font-semibold text-slate-300 disabled:opacity-50"
        disabled={eligibleState==="loading"} onClick={()=>{setReview(null);void loadEligible()}}>Refresh eligible students</button>
      </div>
      {eligibleState==="ready"&&<details className="min-w-0 rounded-lg border border-slate-700 bg-slate-950/50 p-2">
       <summary className="min-h-10 cursor-pointer px-1 py-2 text-xs font-semibold">Choose registered students ({eligible.length} eligible)</summary>
       {eligible.length>0?<><label className="block text-xs text-slate-300">Search eligible students
        <input className={field} type="search" value={recipientSearch} onChange={e=>setRecipientSearch(e.target.value)}/>
       </label>
       <ul className="mt-2 max-h-56 overflow-y-auto divide-y divide-slate-800">
        {filteredStudents.map(student=><li key={student.id}>
         <label className="flex min-h-11 min-w-0 items-center gap-3 px-1 py-2 text-xs">
          <input type="checkbox" className="h-4 w-4 shrink-0 accent-cyan-300" checked={selectedIds.has(student.id)}
           aria-label={student.email} onChange={e=>toggleRecipient(student,e.target.checked)}/>
          <span className="min-w-0 break-all"><strong>{student.name}</strong><span className="block text-slate-400">{student.email}</span></span>
         </label>
        </li>)}
        {!filteredStudents.length&&<li className="p-2 text-xs text-slate-400">No eligible matches.</li>}
       </ul></>:<p className="p-2 text-xs text-slate-400">No registered students with campaign consent.</p>}
      </details>}
     </fieldset>
     <div className="flex flex-wrap gap-2 border-t border-slate-700 pt-3">
      <button type="button" disabled={saving} onClick={()=>void save("draft")} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-4 text-xs font-bold disabled:opacity-40"><FileText size={15}/> {editingId?"Update draft":"Save draft"}</button>
      <button type="button" disabled={saving} onClick={()=>void save("test")} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-cyan-500/40 px-4 text-xs font-bold text-cyan-200 disabled:opacity-40"><Mail size={15}/> Test to my admin email</button>
      <button type="button" disabled={saving||eligibleState!=="ready"||!selection.selected.length} onClick={()=>void save("review")} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-xs font-bold text-slate-950 disabled:opacity-40"><ShieldCheck size={15}/> Review recipients</button>
     </div>
     {review&&<section aria-labelledby="recipient-review-title" className="min-w-0 space-y-3 rounded-xl border border-cyan-500/40 bg-slate-950/70 p-3">
      <h4 ref={reviewTitle} tabIndex={-1} id="recipient-review-title" className="font-bold">Review before queuing</h4>
      <p className="break-words text-xs text-slate-300"><strong className="text-slate-100">Subject:</strong> {form.subject}</p>
      <p className="text-xs text-slate-300">{review.students.length} eligible recipients · {review.summary.skipped} skipped. Consent is checked again at queue and delivery.</p>
      <ul aria-label="Reviewed recipients" className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-700 p-2 text-xs text-slate-200">
       {review.students.map(student=><li key={student.id} className="break-all">{student.email}</li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
       <button type="button" disabled={saving} onClick={()=>setReview(null)} className="min-h-11 rounded-lg border border-slate-700 px-3 text-xs font-bold disabled:opacity-50">Back to editing</button>
       <button type="button" disabled={saving} onClick={()=>void save("send")} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-cyan-300 px-3 text-xs font-bold text-slate-950 disabled:opacity-50"><Send size={15}/> Confirm queue to {review.students.length}</button>
      </div>
     </section>}
    </section>
    <aside className="min-w-0 space-y-3 rounded-2xl border border-slate-700 bg-[#0f1b2e] p-4">
     <p className="text-xs font-bold uppercase tracking-[.15em] text-cyan-300">Email preview</p>
     <div className="rounded-xl border border-cyan-900/50 p-4"><p className="text-xs text-slate-400">From: TobixFuoye</p>
     <p className="mt-2 text-sm font-bold">{form.subject||"Your subject"}</p><p className="mt-1 text-xs text-slate-400">{form.preheader}</p>
     <div className="my-4 border-t border-slate-700 pt-4"><p className="text-xs text-cyan-300">Hi Student 👋</p><h4 className="mt-3 text-xl font-bold">{form.headline||"Your headline"}</h4><p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-slate-300">{form.content||"Your message preview"}</p>
     {form.ctaUrl&&<p className="mt-4 inline-block rounded-lg bg-cyan-300 px-3 py-2 text-xs font-bold text-slate-950">{form.ctaLabel||"Read more"}</p>}</div>
     <p className="text-[11px] text-slate-500">Optional communication · Unsubscribe link automatically included.</p></div>
    </aside>
   </div>}
  {view==="automation"&&<section className="space-y-3">
   <h3 className="text-sm font-bold">Notification automations</h3>
   <div className="grid gap-3 md:grid-cols-2">
    <article className="rounded-2xl border border-cyan-500/30 bg-slate-900/70 p-4"><BookOpen className="text-cyan-300"/><h4 className="mt-3 font-semibold">📚 CBT completion email</h4><p className="mt-2 text-xs leading-5 text-slate-400">Queues a result notification after a classic CBT attempt is successfully submitted, only when the student opted in to CBT email updates.</p><p className="mt-3 text-[11px] text-cyan-300">Connected to notification outbox</p></article>
    <article className="rounded-2xl border border-slate-700 bg-slate-900/70 p-4"><CalendarClock className="text-cyan-300"/><h4 className="mt-3 font-semibold">🎯 Revision reminders</h4><p className="mt-2 text-xs leading-5 text-slate-400">Database preferences and templates are prepared. Scheduled study reminders need a dedicated daily job before activation.</p><p className="mt-3 text-[11px] text-amber-300">Not activated</p></article>
   </div>
  </section>}
  {view==="delivery"&&<section className="rounded-2xl border border-slate-700 bg-slate-900/70 p-4">
   <h3 className="text-sm font-bold">Recent notification deliveries</h3><div className="mt-3 space-y-2">
   {events.map(e=><article key={e.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
    <div className="flex flex-wrap justify-between gap-2"><p className="text-xs font-semibold">{e.subject}</p><span className={`text-xs ${e.status==="sent"?"text-emerald-300":e.status==="failed"?"text-rose-300":"text-cyan-300"}`}>{e.status}</span></div>
    <p className="mt-1 text-xs text-slate-400">{e.event_type} · {formatDate(e.created_at)} · {e.attempts} attempts</p>
   </article>)}
   {!events.length&&<p className="py-8 text-center text-xs text-slate-400">No queued notifications yet.</p>}</div>
  </section>}
  {view==="audience"&&<section className="max-w-2xl rounded-2xl border border-slate-700 bg-slate-900/70 p-5">
   <h3 className="flex items-center gap-2 text-sm font-bold"><Users size={18} className="text-cyan-300"/> Subscriber audience</h3>
   <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
    {[{label:"Registered students",value:stats.profiles},{label:"Email preference records",value:stats.preferenceRecords},
      {label:"CBT email subscribers",value:stats.cbtSubscribers},{label:"Enabled email preferences",value:stats.enabledPreferences}].map(item=>
     <div key={item.label} className="rounded-xl border border-slate-700 bg-slate-950/60 p-3">
      <p className="text-xl font-bold">{dashboardReady?count(item.value):"—"}</p><p className="mt-1 text-xs text-slate-400">{item.label}</p>
     </div>)}
   </div>
   <p className="mt-3 text-xs leading-5 text-slate-400">Students can manage their email preferences and unsubscribe from optional updates. Promotional campaigns have separate eligibility requirements.</p>
   <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-600/20 bg-emerald-900/10 p-3 text-xs leading-5 text-slate-300"><ShieldCheck className="shrink-0 text-emerald-300" size={18}/> Entering an email for a booking, CBT profile, or accommodation enquiry does not automatically subscribe a student to marketing.</div>
  </section>}
 </div>
}
