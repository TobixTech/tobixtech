"use client"

import {useEffect,useState,type FormEvent} from "react"
import {CheckCircle2,ChevronDown,Send,Star} from "lucide-react"

export type FeedbackCategory="review"|"problem"|"suggestion"|"contribution"|"contact"
const choices:{id:FeedbackCategory;label:string;subject:string}[]=[
 {id:"review",label:"Rate TobixFuoye",subject:"Student experience review"},
 {id:"problem",label:"Report a problem",subject:"Problem reported on TobixFuoye"},
 {id:"suggestion",label:"Suggest an idea",subject:"Suggestion for TobixFuoye"},
 {id:"contribution",label:"Contribute something",subject:"Student contribution offer"},
 {id:"contact",label:"Ask for support",subject:"Student support request"},
]
const areaOptions=[
 ["general","Whole website"],["exam-practice","Exams and study"],["accommodation","Accommodation and roommates"],
 ["admission","Admissions"],["community","Community"],["other","Other"],
] as const
type Props={initialCategory?:FeedbackCategory;compact?:boolean;onSubmitted?:()=>void}
const input="mt-1.5 block min-w-0 w-full rounded-xl border border-white/15 bg-[#071624] px-3 py-3 text-base text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 sm:text-sm"
export function ReviewSupportForm({initialCategory="review",compact=false,onSubmitted}:Props){
 const [category,setCategory]=useState<FeedbackCategory>(initialCategory)
 const [rating,setRating]=useState(0)
 const [name,setName]=useState("")
 const [email,setEmail]=useState("")
 const [message,setMessage]=useState("")
 const [area,setArea]=useState("general")
 const [details,setDetails]=useState(false)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState("")
 const [success,setSuccess]=useState(false)
 useEffect(()=>{setCategory(initialCategory);setRating(0);setError("");setSuccess(false)},[initialCategory])
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return
  if(category==="review"&&rating===0){setError("Select a rating to continue.");return}
  setBusy(true);setError("");setSuccess(false)
  try{
   const response=await fetch("/api/student-feedback",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({category,name,email,subject:choices.find(c=>c.id===category)!.subject,message,
     rating:category==="review"?rating:null,area})})
   const body=await response.json().catch(()=>({}))
   if(!response.ok)throw new Error(body.error||"Unable to send feedback.")
   setSuccess(true);setMessage("");setRating(0);onSubmitted?.()
  }catch(reason){setError(reason instanceof Error?reason.message:"Unable to send feedback.")}
  finally{setBusy(false)}
 }
 return <form onSubmit={submit} className="min-w-0 space-y-3.5">
  <label className="block text-xs font-semibold text-slate-300">What would you like to do?
   <select value={category} onChange={e=>{setCategory(e.target.value as FeedbackCategory);setError("");setSuccess(false)}} className={input}>
    {choices.map(choice=><option value={choice.id} key={choice.id}>{choice.label}</option>)}
   </select>
  </label>
  {category==="review"&&<fieldset><legend className="text-xs font-semibold text-slate-300">Your rating</legend>
   <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label="Rate TobixFuoye">
    {[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={`Rate ${n} out of 5 stars`} aria-pressed={rating===n} onClick={()=>setRating(n)}
      className="flex h-11 w-11 items-center justify-center rounded-xl transition hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">
      <Star size={compact?23:25} className={rating>=n?"fill-amber-400 text-amber-400":"text-slate-500"}/>
    </button>)}
   </div></fieldset>}
  <label className="block text-xs font-semibold text-slate-300">Your name or nickname
   <input className={input} autoComplete="name" required value={name} onChange={e=>setName(e.target.value)} placeholder="What should we call you?" minLength={2} maxLength={100}/>
  </label>
  <label className="block text-xs font-semibold text-slate-300">Your message
   <textarea className={input+" resize-y"} required rows={compact?3:4} value={message} onChange={e=>setMessage(e.target.value)}
    placeholder="Tell us in a few words..." minLength={10} maxLength={4000}/>
  </label>
  <details open={details} onToggle={e=>setDetails(e.currentTarget.open)} className="rounded-xl border border-white/10 bg-white/[.025] px-3 py-1">
   <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-slate-300 marker:hidden">
    <span>Optional details</span><ChevronDown size={16} className={details?"rotate-180 transition-transform":"transition-transform"}/>
   </summary>
   <div className="space-y-3 pb-3">
    <label className="block text-xs text-slate-300">Website section
     <select className={input} value={area} onChange={e=>setArea(e.target.value)}>
      {areaOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}
     </select>
    </label>
    <label className="block text-xs text-slate-300">Email for reply (optional)
     <input className={input} type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} placeholder="you@example.com"/>
    </label>
   </div>
  </details>
  {error&&<p role="alert" className="rounded-xl border border-rose-500/25 bg-rose-950/30 p-3 text-xs text-rose-200">{error}</p>}
  {success&&<p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-950/30 p-3 text-xs text-emerald-200"><CheckCircle2 size={17}/> Message received. Thank you!</p>}
  <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50">
   {busy?"Sending...":<>Send message <Send size={16}/></>}
  </button>
  {!compact&&<p className="text-[11px] leading-5 text-slate-400">Please avoid sharing passwords or payment details. Contributions are text-only for now.</p>}
 </form>
}
