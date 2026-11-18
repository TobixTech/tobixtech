"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowLeft, ArrowRight, Bug, CheckCircle2, HeartHandshake, Lightbulb, MessageCircle, MessagesSquare, ShieldCheck, Sparkles, Star, Wrench } from "lucide-react"
import { FeedbackForm, type FeedbackKind } from "@/components/feedback-form"

type Review = { id:string; display_name:string;message:string;rating:number;created_at:string }
type Overview = { count:number;average:number|null;breakdown:Array<{rating:number;count:number}>;sample:string }
const categories: Array<{id:FeedbackKind;label:string;description:string;icon:typeof Bug}> = [
  {id:"review",label:"Rate your experience",description:"Help other students know what works well.",icon:Star},
  {id:"bug",label:"Report an issue",description:"Found a broken link, bad question or unexpected error?",icon:Bug},
  {id:"suggestion",label:"Suggest an improvement",description:"Tell us what would make TobixFuoye easier to use.",icon:Lightbulb},
  {id:"feature",label:"Request a feature",description:"An idea for something entirely new?",icon:Sparkles},
  {id:"contribution",label:"Contribute or partner",description:"Share questions, volunteer, or collaborate with us.",icon:HeartHandshake},
  {id:"contact",label:"Contact the team",description:"Ask a question, send an enquiry or get support.",icon:MessageCircle},
]
const emptyOverview:Overview={count:0,average:null,breakdown:[5,4,3,2,1].map(rating=>({rating,count:0})),sample:"No reviews yet"}

export default function FeedbackPage(){
  const [selected,setSelected]=useState<FeedbackKind>("review")
  const [reviews,setReviews]=useState<Review[]>([])
  const [overview,setOverview]=useState<Overview>(emptyOverview)
  const [loading,setLoading]=useState(true)
  const [unavailable,setUnavailable]=useState(false)

  useEffect(()=>{
    let active=true
    async function load(){
      try{
        const response=await fetch("/api/feedback", {cache:"no-store"})
        const body=await response.json()
        if(!active)return
        if(!response.ok)throw new Error("Reviews unavailable")
        setReviews(Array.isArray(body.reviews)?body.reviews:[])
        setOverview(body.summary||emptyOverview)
      }catch{if(active)setUnavailable(true)}
      finally{if(active)setLoading(false)}
    }
    void load()
    return()=>{active=false}
  },[])

  return <main className="min-h-screen bg-[#f5f8fb] px-4 pb-24 pt-28 text-slate-950 dark:bg-[#07111e] dark:text-white sm:px-6 lg:pt-36">
    <div className="mx-auto max-w-6xl">
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-800 hover:underline dark:text-cyan-300"><ArrowLeft size={16}/> TobixFuoye Hub</Link>
      <header className="relative mt-4 overflow-hidden rounded-[2rem] bg-[#081d30] px-6 py-10 text-white sm:px-11 sm:py-14">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-cyan-400/20 blur-3xl"/>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 left-0 h-72 w-72 rounded-full bg-blue-500/15 blur-3xl"/>
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold text-cyan-200"><MessagesSquare size={16}/> Feedback, Reviews & Support</span>
          <h1 className="mt-6 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">Help shape a better TobixFuoye.</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">Something you love? A problem to fix? A brilliant campus idea? Share it here. Your feedback goes to the team, not into a disappearing form.</p>
          <div className="mt-7 flex flex-wrap gap-3 text-xs text-cyan-100/85">
            <span className="inline-flex items-center gap-2"><ShieldCheck size={16}/> Private support messages</span>
            <span className="inline-flex items-center gap-2"><CheckCircle2 size={16}/> Moderated public reviews</span>
            <span className="inline-flex items-center gap-2"><HeartHandshake size={16}/> Contributions welcome</span>
          </div>
        </div>
      </header>
      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(290px,.85fr)]">
        <section id="send-feedback" className="rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_18px_60px_-38px_rgba(2,44,60,.5)] dark:border-slate-800 dark:bg-[#101e2f] sm:p-8">
          <h2 className="text-xl font-bold sm:text-2xl">What would you like to share?</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Choose a category. You can send feedback without visiting the admin area.</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2" role="group" aria-label="Feedback category">
            {categories.map(item=>{const Icon=item.icon;return <button key={item.id} type="button" onClick={()=>setSelected(item.id)}
              aria-pressed={selected===item.id}
              className={`flex min-h-[76px] items-start gap-3 rounded-xl border p-3 text-left transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 ${selected===item.id?"border-cyan-600 bg-cyan-50 text-cyan-950 dark:border-cyan-400 dark:bg-cyan-400/10 dark:text-cyan-100":"border-slate-200 hover:border-cyan-400 dark:border-slate-700"}`}>
              <Icon size={19} className="mt-1 shrink-0 text-cyan-700 dark:text-cyan-300"/>
              <span><span className="block text-sm font-bold">{item.label}</span><span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">{item.description}</span></span>
            </button>})}
          </div>
          <div className="my-6 h-px bg-slate-200 dark:bg-slate-700"/>
          <FeedbackForm defaultKind={selected} reviewOnly={selected==="review"}/>
        </section>
        <aside className="space-y-5">
          <section className="rounded-[1.6rem] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#101e2f]">
            <h2 className="text-lg font-bold">Student ratings</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Only genuine submitted reviews approved for public display are counted.</p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <strong className="text-5xl font-extrabold tabular-nums">{overview.average===null?"—":overview.average.toFixed(1)}</strong>
              <div>
                <div className="flex gap-0.5" aria-label={overview.average===null?"No ratings yet":`Average rating ${overview.average} of 5`}>
                  {[1,2,3,4,5].map(i=><Star key={i} size={20} className={overview.average!==null && i<=Math.round(overview.average)?"fill-amber-400 text-amber-400":"text-slate-300"}/>)}
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{loading?"Loading ratings…":`${overview.count} approved reviews`}</p>
              </div>
            </div>
            <div className="mt-5 space-y-2">
              {overview.breakdown.map(item=><div key={item.rating} className="grid grid-cols-[28px_minmax(0,1fr)_30px] items-center gap-3 text-xs">
                <span className="font-bold">{item.rating}★</span>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-full rounded-full bg-amber-400 transition-[width]" style={{width:`${overview.count?item.count/overview.count*100:0}%`}}/>
                </div>
                <span className="text-right tabular-nums text-slate-500">{item.count}</span>
              </div>)}
            </div>
            {unavailable&&<p className="mt-4 text-xs leading-5 text-amber-700 dark:text-amber-300">Reviews cannot load until the feedback database is configured.</p>}
          </section>
          <section className="rounded-[1.6rem] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#101e2f]">
            <h2 className="text-lg font-bold">Recent student voices</h2>
            {loading?<p className="mt-5 text-sm text-slate-500">Loading approved reviews…</p>
              :reviews.length?<div className="mt-5 space-y-4">
                {reviews.slice(0,6).map(review=><article key={review.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0 dark:border-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{review.display_name}</strong><span className="text-xs text-slate-400">{new Date(review.created_at).toLocaleDateString()}</span></div>
                  <div className="mt-2 flex gap-1" aria-label={`${review.rating} out of 5 stars`}>{[1,2,3,4,5].map(i=><Star key={i} size={14} className={i<=review.rating?"fill-amber-400 text-amber-400":"text-slate-300"}/>)}</div>
                  <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-slate-700 dark:text-slate-300">{review.message}</p>
                </article>)}
              </div>:<p className="mt-5 text-sm leading-6 text-slate-500 dark:text-slate-400">No public reviews yet. Be one of the first students to share an experience.</p>}
          </section>
          <section className="rounded-[1.6rem] bg-cyan-900 p-6 text-white">
            <Wrench size={22} className="text-cyan-200"/>
            <h2 className="mt-4 text-lg font-bold">Found a problem during your CBT?</h2>
            <p className="mt-2 text-sm leading-6 text-cyan-100/80">Include the course name, what happened and the page where it occurred. Never send your password or secret access code.</p>
            <button type="button" onClick={()=>{setSelected("bug");document.getElementById("send-feedback")?.scrollIntoView({behavior:"smooth"})}}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-cyan-950">Report a problem <ArrowRight size={16}/></button>
          </section>
        </aside>
      </div>
    </div>
  </main>
}
