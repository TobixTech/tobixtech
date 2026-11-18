"use client"

import {useEffect,useState} from "react"
import Link from "next/link"
import {Star,MessageCircleWarning,Lightbulb,BookPlus,Send,CheckCircle2,ArrowLeft} from "lucide-react"

type Category = "review"|"problem"|"suggestion"|"contribution"|"contact"
type Review = {id:string;display_name:string;subject:string;message:string;rating:number;created_at:string}
const categories: {id:Category;label:string;detail:string}[]=[
  {id:"review",label:"Rate TobixFuoye",detail:"Tell us how useful your experience has been"},
  {id:"problem",label:"Report a problem",detail:"Wrong question, broken feature or any issue"},
  {id:"suggestion",label:"Suggest an improvement",detail:"What should we build or change next?"},
  {id:"contribution",label:"Contribute",detail:"Offer past questions, notes or ideas for the library"},
  {id:"contact",label:"General enquiry",detail:"Ask our team a question"}
]

export default function StudentFeedbackPage(){
 const [category,setCategory]=useState<Category>("review")
 const [rating,setRating]=useState(0)
 const [name,setName]=useState("")
 const [email,setEmail]=useState("")
 const [subject,setSubject]=useState("")
 const [message,setMessage]=useState("")
 const [busy,setBusy]=useState(false)
 const [success,setSuccess]=useState(false)
 const [error,setError]=useState("")
 const [reviews,setReviews]=useState<Review[]>([])
 useEffect(()=>{fetch("/api/student-feedback").then(r=>r.ok?r.json():{reviews:[]}).then(v=>setReviews(v.reviews??[])).catch(()=>{})},[])
 async function submit(e:React.FormEvent){
  e.preventDefault();if(busy)return
  setBusy(true);setError("");setSuccess(false)
  try{
   const response=await fetch("/api/student-feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category,name,email,subject,message,rating:category==="review"?rating:null,area:"exam-practice"})})
   const body=await response.json()
   if(!response.ok)throw new Error(body.error||"Unable to send feedback")
   setSuccess(true);setMessage("");setSubject("");setRating(0)
  }catch(e){setError(e instanceof Error?e.message:"Please try again")}
  finally{setBusy(false)}
 }
 return <main className="min-h-screen bg-[#071321] px-4 pb-24 pt-28 text-slate-100">
  <div className="mx-auto max-w-5xl"><Link href="/exam-practice" className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 hover:text-cyan-100"><ArrowLeft size={16}/> Exam practice</Link>
   <header className="relative mt-6 overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-[#102c3d] to-[#0a1827] p-7 sm:p-10">
    <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl"/>
    <p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">Your voice matters</p>
    <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Review & Support</h1>
    <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">Rate our exam practice, report mistakes, suggest improvements or contribute questions. Every message reaches the TobixFuoye admin inbox.</p>
   </header>
   <div className="mt-8 grid gap-7 lg:grid-cols-[.85fr_1.15fr]">
    <section className="space-y-3" aria-label="Support topics">
     {categories.map(item=><button key={item.id} type="button" onClick={()=>{setCategory(item.id);setSuccess(false);setError("")}} aria-pressed={category===item.id} className={`w-full rounded-2xl border p-4 text-left transition hover:border-cyan-400/70 ${category===item.id?"border-cyan-400 bg-cyan-400/10":"border-slate-700 bg-[#0c1c2b]"}`}><span className="font-bold text-white">{item.label}</span><span className="mt-1 block text-xs text-slate-400">{item.detail}</span></button>)}
    </section>
    <section className="rounded-3xl border border-slate-700 bg-[#0c1c2b] p-5 sm:p-8">
     <h2 className="text-lg font-bold">{categories.find(c=>c.id===category)?.label}</h2>
     <form className="mt-5 space-y-4" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
       <label className="text-sm text-slate-300">Your name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={100} className="mt-2 h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-white outline-none focus:border-cyan-400" placeholder="Name or nickname"/></label>
       <label className="text-sm text-slate-300">Email (optional)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} className="mt-2 h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-white outline-none focus:border-cyan-400" placeholder="For a possible reply"/></label>
      </div>
      {category==="review"&&<fieldset><legend className="mb-2 text-sm text-slate-300">Your rating</legend><div className="flex gap-2">{[1,2,3,4,5].map(n=><button type="button" key={n} onClick={()=>setRating(n)} aria-label={`Rate ${n} out of 5`} aria-pressed={rating===n} className="rounded-lg p-1.5 transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-cyan-400"><Star size={29} className={n<=rating?"fill-amber-400 text-amber-400":"text-slate-500"}/></button>)}</div></fieldset>}
      <label className="block text-sm text-slate-300">Subject<input value={subject} onChange={e=>setSubject(e.target.value)} required minLength={3} maxLength={180} placeholder={category==="problem"?"E.g. Incorrect answer in GST 101":"Give your message a title"} className="mt-2 h-11 w-full rounded-xl border border-slate-600 bg-slate-950 px-3 text-white outline-none focus:border-cyan-400"/></label>
      <label className="block text-sm text-slate-300">Details<textarea value={message} onChange={e=>setMessage(e.target.value)} required minLength={10} maxLength={4000} rows={6} placeholder="Tell us what happened, which exam or page, and what we can improve..." className="mt-2 w-full rounded-xl border border-slate-600 bg-slate-950 p-3 text-white outline-none focus:border-cyan-400"/></label>
      <p className="text-xs leading-5 text-slate-400">Please do not include passwords, payment details or sensitive personal information. Contributions can be discussed here; file uploads are not enabled yet.</p>
      {error&&<p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</p>}
      {success&&<p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-950/30 p-3 text-sm text-emerald-200"><CheckCircle2 size={18}/> Your message has been saved and sent to the admin inbox.</p>}
      <button disabled={busy||(category==="review"&&rating===0)} type="submit" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"><Send size={17}/>{busy?"Submitting...":"Submit to TobixFuoye"}</button>
     </form>
    </section>
   </div>
   <section className="mt-12"><h2 className="text-xl font-bold">Student experiences</h2><p className="mt-2 text-sm text-slate-400">Only reviews approved for public display are shown below.</p>
    {reviews.length?<div className="mt-5 grid gap-3 sm:grid-cols-2">{reviews.map(r=><article key={r.id} className="rounded-2xl border border-slate-700 bg-[#0c1c2b] p-5"><div className="text-amber-400">{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</div><h3 className="mt-3 font-semibold">{r.subject}</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-300">{r.message}</p><p className="mt-4 text-xs text-slate-400">{r.display_name} · {new Date(r.created_at).toLocaleDateString()}</p></article>)}</div>:<p className="mt-4 rounded-2xl border border-dashed border-slate-700 px-5 py-8 text-center text-sm text-slate-400">No published reviews yet. Be the first to share your experience.</p>}
   </section>
  </div>
 </main>
}
