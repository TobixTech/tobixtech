"use client"

import { useEffect, useState } from "react"
import { CheckCircle2, Send, Star } from "lucide-react"
import { getLocalEmail, getLocalUserInfo } from "@/lib/user-profile"

export const feedbackTypes = [
  {value:"contact",label:"Contact / general enquiry"},
  {value:"bug",label:"Report a problem"},
  {value:"suggestion",label:"Share an idea"},
  {value:"feature",label:"Request a feature"},
  {value:"contribution",label:"Offer to contribute"},
  {value:"review",label:"Rate TobixFuoye"},
] as const
export type FeedbackKind=typeof feedbackTypes[number]["value"]
const descriptions:Record<FeedbackKind,string>={
  contact:"Ask a question or contact the TobixFuoye team.",
  bug:"Describe what broke, what you expected and which page you were using.",
  suggestion:"Tell us how TobixFuoye could work better for students.",
  feature:"What would you like us to build next?",
  contribution:"Volunteer, provide study materials, offer a partnership or help improve the platform.",
  review:"Share a genuine rating and what you liked or would improve.",
}

export function FeedbackForm({
  defaultKind="contact",reviewOnly=false,onSuccess,
}:{
  defaultKind?:FeedbackKind;reviewOnly?:boolean;onSuccess?:(reference:string)=>void
}){
  const [kind,setKind]=useState<FeedbackKind>(defaultKind)
  const [name,setName]=useState("")
  const [email,setEmail]=useState("")
  const [subject,setSubject]=useState("")
  const [message,setMessage]=useState("")
  const [rating,setRating]=useState(0)
  const [consent,setConsent]=useState(false)
  const [website,setWebsite]=useState("")
  const [sending,setSending]=useState(false)
  const [error,setError]=useState("")
  const [receipt,setReceipt]=useState<string|null>(null)

  useEffect(()=>{
    const details=getLocalUserInfo()
    setName(details?.name??"")
    setEmail(getLocalEmail()??"")
  },[])
  useEffect(()=>{setKind(defaultKind)},[defaultKind])

  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(sending)return
    setSending(true);setError("");setReceipt(null)
    try {
      const response=await fetch("/api/feedback",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({kind,name,email,subject,message,rating,consent,website,
          pagePath:window.location.pathname}),
      })
      const body=await response.json().catch(()=>null)
      if(!response.ok || body?.success!==true){
        throw new Error(body?.error||"Unable to send right now. Please try again.")
      }
      const ref=String(body.reference||"")
      setReceipt(ref)
      setMessage("");setSubject("");setRating(0);setConsent(false)
      onSuccess?.(ref)
    }catch(err){setError(err instanceof Error?err.message:"Unable to submit feedback")}
    finally{setSending(false)}
  }

  return <form onSubmit={event=>void submit(event)} className="space-y-5" aria-label={reviewOnly?"Rate TobixFuoye":"Send feedback to TobixFuoye"}>
    {!reviewOnly && <div>
      <label htmlFor="feedback-kind" className="mb-2 block text-sm font-semibold">How can we help?</label>
      <select id="feedback-kind" value={kind} onChange={event=>{setKind(event.target.value as FeedbackKind);setReceipt(null)}}
        className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-[#102236] dark:text-white">
        {feedbackTypes.map(type=><option value={type.value} key={type.value}>{type.label}</option>)}
      </select>
    </div>}
    <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{descriptions[kind]}</p>
    {kind==="review"&&<fieldset>
      <legend className="text-sm font-bold">Your rating *</legend>
      <div className="mt-2 flex gap-2" aria-label="Choose your star rating">
        {[1,2,3,4,5].map(star=><button key={star} type="button"
          aria-label={`Rate ${star} out of 5 stars`} aria-pressed={rating===star}
          onClick={()=>setRating(star)}
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 text-slate-400 transition hover:-translate-y-0.5 hover:border-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 dark:border-slate-700">
          <Star size={25} className={star<=rating?"fill-amber-400 text-amber-400":"text-slate-400"}/>
        </button>)}
      </div>
    </fieldset>}
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={reviewOnly?"review-name":"feedback-name"} className="mb-2 block text-sm font-semibold">Your name *</label>
        <input id={reviewOnly?"review-name":"feedback-name"} autoComplete="name" required maxLength={100} minLength={2}
          value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"
          className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-[#102236] dark:text-white"/>
      </div>
      <div>
        <label htmlFor={reviewOnly?"review-email":"feedback-email"} className="mb-2 block text-sm font-semibold">Email address *</label>
        <input id={reviewOnly?"review-email":"feedback-email"} autoComplete="email" type="email" required maxLength={254}
          value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"
          className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-[#102236] dark:text-white"/>
      </div>
    </div>
    {kind!=="review"&&<div>
      <label htmlFor="feedback-subject" className="mb-2 block text-sm font-semibold">Subject *</label>
      <input id="feedback-subject" value={subject} onChange={e=>setSubject(e.target.value)} required minLength={3} maxLength={160}
        placeholder="A short summary of your message"
        className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-[#102236] dark:text-white"/>
    </div>}
    <div>
      <label htmlFor={reviewOnly?"review-message":"feedback-message"} className="mb-2 block text-sm font-semibold">{kind==="review"?"Your review":"Tell us more"} *</label>
      <textarea id={reviewOnly?"review-message":"feedback-message"} value={message} onChange={e=>setMessage(e.target.value)} required minLength={10} maxLength={3000} rows={5}
        placeholder={kind==="bug"?"What happened? Which page? Steps to reproduce?":kind==="contribution"?"How would you like to help? Please include relevant details.":"Write your message here..."}
        className="w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-[#102236] dark:text-white"/>
      <p className="mt-1 text-right text-xs text-slate-500 dark:text-slate-400">{message.length}/3000</p>
    </div>
    {kind==="review"&&<label className="flex items-start gap-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
      <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} required className="mt-1 h-4 w-4 accent-cyan-700"/>
      I agree that my name, rating and review may be displayed publicly if approved. My email remains private.
    </label>}
    <div className="absolute h-px w-px overflow-hidden opacity-0" aria-hidden="true">
      <label>Website<input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></label>
    </div>
    {error&&<p role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
    {receipt&&<div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
      <span className="flex items-center gap-2 font-semibold"><CheckCircle2 size={17}/> Successfully received</span>
      <p className="mt-1">{kind==="review"?"Your review is awaiting approval.":"Your message is in our support inbox."} Reference: <strong>{receipt}</strong>.</p>
    </div>}
    <button type="submit" disabled={sending||(kind==="review"&&(rating===0||!consent))}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-700 px-6 text-sm font-bold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300">
      <Send size={17}/>{sending?"Sending securely…":kind==="review"?"Submit my review":"Send to TobixFuoye"}
    </button>
  </form>
}
