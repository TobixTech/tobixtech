"use client"

import {useState,type FormEvent} from "react"
import {CheckCircle2,Send} from "lucide-react"
const control="mt-1.5 min-h-11 w-full min-w-0 rounded-xl border border-slate-700 bg-[#071827] px-3 py-3 text-base text-white placeholder:text-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 sm:text-sm"
export function AdvertiserInquiryForm(){
 const [business_name,setBusiness]=useState("")
 const [contact_name,setContact]=useState("")
 const [email,setEmail]=useState("")
 const [whatsapp,setWhatsapp]=useState("")
 const [interested_placement,setPlacement]=useState("all")
 const [budget_band,setBudget]=useState("not_sure")
 const [message,setMessage]=useState("")
 const [website,setWebsite]=useState("")
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState("")
 const [sent,setSent]=useState(false)
 async function submit(e:FormEvent){
  e.preventDefault();if(busy)return
  setBusy(true);setError("");setSent(false)
  try{
   const r=await fetch("/api/ad-inquiries",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({business_name,contact_name,email,whatsapp,interested_placement,budget_band,message,website})})
   const data=await r.json()
   if(!r.ok)throw new Error(data.error||"Could not send your enquiry")
   setSent(true);setMessage("")
  }catch(e){setError(e instanceof Error?e.message:"Could not send enquiry")}
  finally{setBusy(false)}
 }
 return <form onSubmit={submit} className="grid min-w-0 gap-3 sm:grid-cols-2">
  <label className="block text-xs font-semibold text-slate-300">Business / brand name *
   <input className={control} required maxLength={120} minLength={2} value={business_name} onChange={e=>setBusiness(e.target.value)} placeholder="Your business"/></label>
  <label className="block text-xs font-semibold text-slate-300">Contact name *
   <input className={control} required maxLength={120} minLength={2} autoComplete="name" value={contact_name} onChange={e=>setContact(e.target.value)} placeholder="Your name"/></label>
  <label className="block text-xs font-semibold text-slate-300">Email address *
   <input className={control} required type="email" maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="hello@example.com"/></label>
  <label className="block text-xs font-semibold text-slate-300">WhatsApp (optional)
   <input className={control} type="tel" maxLength={45} value={whatsapp} onChange={e=>setWhatsapp(e.target.value)} placeholder="For easier communication"/></label>
  <label className="block text-xs font-semibold text-slate-300">Preferred audience *
   <select className={control} value={interested_placement} onChange={e=>setPlacement(e.target.value)}>
    <option value="all">All eligible site sections</option><option value="home">Homepage</option>
    <option value="accommodation">Accommodation seekers</option><option value="study">Students and exam preparation</option>
    <option value="talk">Community conversations</option>
   </select></label>
  <label className="block text-xs font-semibold text-slate-300">Indicative budget *
   <select className={control} value={budget_band} onChange={e=>setBudget(e.target.value)}>
    <option value="not_sure">Discuss a suitable package</option><option value="under_10000">Under ₦10,000</option>
    <option value="10000_50000">₦10,000–₦50,000</option><option value="over_50000">Over ₦50,000</option>
   </select></label>
  <label className="block text-xs font-semibold text-slate-300 sm:col-span-2">What would you like to promote? *
   <textarea className={control+" resize-y"} required minLength={15} maxLength={2500} rows={4} value={message}
    onChange={e=>setMessage(e.target.value)} placeholder="Tell us about your campaign, expected dates, and what success means to you."/></label>
  <label aria-hidden="true" className="hidden">Website <input tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></label>
  {error&&<p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-950/35 p-3 text-xs text-rose-200 sm:col-span-2">{error}</p>}
  {sent&&<p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/35 p-3 text-xs text-emerald-200 sm:col-span-2"><CheckCircle2 size={17}/> Enquiry received. We will review it before contacting you.</p>}
  <button type="submit" disabled={busy} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-5 text-sm font-bold text-slate-950 hover:bg-cyan-200 disabled:opacity-50 sm:col-span-2">
   {busy?"Sending...":<>Request advertising details <Send size={16}/></>}
  </button>
  <p className="text-[11px] leading-5 text-slate-400 sm:col-span-2">Submitting an enquiry does not reserve a placement or make a payment. We review promotions and discuss terms before publication.</p>
 </form>
}
