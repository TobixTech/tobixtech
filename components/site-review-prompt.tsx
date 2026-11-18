"use client"

import { useEffect, useState } from "react"
import { MessageSquareHeart, Star, X } from "lucide-react"
import { FeedbackForm } from "@/components/feedback-form"

const PROMPT_LAST="tobix:review-prompt:last-shown"
const PROMPT_SENT="tobix:review-prompt:submitted"
const COOLDOWN=21*24*60*60*1000

/**
 * A small, once-in-a-while invitation after finishing a CBT.
 * Never interrupts an ongoing test or appears on every page load.
 */
export function SiteReviewPrompt({enabled}:{enabled:boolean}){
  const [open,setOpen]=useState(false)
  const [sent,setSent]=useState(false)
  useEffect(()=>{
    if(!enabled)return
    let shown=false
    try{
      const last=Number(window.localStorage.getItem(PROMPT_LAST)||0)
      shown=window.localStorage.getItem(PROMPT_SENT)==="true" ||
        (last>0 && Date.now()-last<COOLDOWN)
    }catch{}
    if(shown)return
    const timer=window.setTimeout(()=>{
      setOpen(true)
      try{window.localStorage.setItem(PROMPT_LAST,String(Date.now()))}catch{}
    },1800)
    return ()=>window.clearTimeout(timer)
  },[enabled])
  useEffect(()=>{
    if(!open)return
    const close=(event:KeyboardEvent)=>{if(event.key==="Escape")setOpen(false)}
    document.addEventListener("keydown",close)
    return()=>document.removeEventListener("keydown",close)
  },[open])
  if(!open)return null
  return <div className="fixed inset-0 z-[140] flex items-center justify-center overflow-y-auto bg-[#020a16]/80 p-4 backdrop-blur-sm"
    onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
    <section role="dialog" aria-modal="true" aria-labelledby="tobix-review-invite" className="my-auto w-full max-w-lg overflow-hidden rounded-[1.6rem] border border-cyan-300/20 bg-white text-slate-950 shadow-2xl dark:bg-[#101e2f] dark:text-white">
      <header className="relative bg-[#071e30] px-6 py-6 text-white sm:px-8">
        <button type="button" aria-label="Close review prompt" onClick={()=>setOpen(false)}
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 hover:bg-white/10"><X size={18}/></button>
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-200"><MessageSquareHeart size={24}/></span>
        <h2 id="tobix-review-invite" className="mt-4 pr-9 text-2xl font-extrabold tracking-tight">How was your experience?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">You've completed a CBT. Your honest review can help us improve TobixFuoye for other students.</p>
        <div className="mt-3 flex gap-1 text-amber-400" aria-hidden="true">{[1,2,3,4,5].map(n=><Star key={n} size={17}/>)}</div>
      </header>
      <div className="max-h-[65vh] overflow-y-auto px-5 py-5 sm:px-8">
        <FeedbackForm defaultKind="review" reviewOnly onSuccess={()=>{
          setSent(true)
          try{window.localStorage.setItem(PROMPT_SENT,"true")}catch{}
        }}/>
        <button type="button" className="mt-3 min-h-11 w-full rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          onClick={()=>setOpen(false)}>{sent?"Close":"Maybe later"}</button>
      </div>
    </section>
  </div>
}
