"use client"
import {useRef,useState,type FormEvent} from "react"
import {CheckCircle2,Loader2,Send} from "lucide-react"
import Link from "next/link"
const topics=[
 {id:"general",label:"General support",category:"contact",area:"general"},
 {id:"cbt",label:"CBT, questions & study resources",category:"problem",area:"exam-practice"},
 {id:"admission",label:"Admission & registration",category:"contact",area:"admission"},
 {id:"housing",label:"Housing & bookings",category:"contact",area:"accommodation"},
 {id:"technical",label:"Report a technical problem",category:"problem",area:"general"},
 {id:"correction",label:"Content correction",category:"problem",area:"content"},
 {id:"contribution",label:"Contribute study materials",category:"contribution",area:"study-resources"},
 {id:"suggestion",label:"Suggest an improvement",category:"suggestion",area:"general"},
 {id:"partnership",label:"Partnership & advertising",category:"contact",area:"partnership"},
] as const
const field="mt-2 block w-full min-w-0 rounded-xl border border-input bg-background px-3 py-3 text-base outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-60"
export function ContactSupportForm(){
 const [topic,setTopic]=useState("general")
 const [message,setMessage]=useState("")
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState("")
 const [success,setSuccess]=useState(false)
 const lock=useRef(false)
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(lock.current)return
  const form=e.currentTarget;const data=new FormData(form)
  const chosen=topics.find(t=>t.id===topic)||topics[0]
  const name=String(data.get("name")||"").trim(),email=String(data.get("email")||"").trim(),subject=String(data.get("subject")||"").trim(),body=message.trim()
  if(name.length<2||subject.length<3||body.length<10){setError("Please enter your name, a subject and a message of at least 10 characters.");return}
  lock.current=true;setBusy(true);setError("");setSuccess(false)
  try{const response=await fetch("/api/student-feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({category:chosen.category,area:chosen.area,name,email,subject,message:body,website:data.get("website")})})
  const result=await response.json().catch(()=>({}));if(!response.ok||result.success!==true)throw new Error(result.error||"Unable to send your message. Please try again.")
  form.reset();setMessage("");setTopic("general");setSuccess(true)
  }catch(reason){setError(reason instanceof Error?reason.message:"Unable to send your message. Please try again.")}
  finally{lock.current=false;setBusy(false)}
 }
 if(success)return <div role="status" className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400"/><h3 className="mt-4 text-xl font-bold">Message received</h3><p className="mt-3 text-sm leading-6 text-muted-foreground">Your request has been submitted to the support inbox. Thank you for contacting TobixFuoye.</p><button type="button" onClick={()=>setSuccess(false)} className="mt-5 rounded-xl border border-border px-4 py-3 text-sm font-semibold hover:bg-muted">Send another message</button></div>
 return <form onSubmit={submit} className="space-y-5"><fieldset disabled={busy} className="min-w-0 space-y-5"><label className="block text-sm font-semibold">What do you need help with?<select className={field} value={topic} onChange={e=>setTopic(e.target.value)}>{topics.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">Your name<input name="name" autoComplete="name" required minLength={2} maxLength={100} className={field} placeholder="Name or nickname"/></label><label className="block text-sm font-semibold">Email for reply<input name="email" type="email" autoComplete="email" required maxLength={254} className={field} placeholder="you@example.com"/></label></div><label className="block text-sm font-semibold">Subject<input name="subject" required minLength={3} maxLength={180} className={field} placeholder="A short summary of your request"/></label><label className="block text-sm font-semibold">Your message<textarea required minLength={10} maxLength={4000} rows={6} className={field+" resize-y"} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Describe the issue or enquiry. Include a page link, course code or booking reference if relevant."/><span className="mt-1 block text-right text-xs font-normal text-muted-foreground">{message.length}/4000</span></label><div className="hidden" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div></fieldset>
 {error&&<p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm">{error}</p>}
 <p className="text-xs leading-5 text-muted-foreground">We use your contact details to review and respond to your request. Read our <Link href="/privacy" className="underline">privacy policy</Link>. Contributions are text-only for now.</p><button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-60">{busy?<><Loader2 className="h-4 w-4 animate-spin"/> Sending...</>:<>Send message <Send size={16}/></>}</button></form>
}
