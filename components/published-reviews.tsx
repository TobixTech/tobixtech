"use client"

import { useEffect, useState } from "react"
import { Star } from "lucide-react"

type Review = {id:string;display_name:string;subject:string;message:string;rating:number;created_at:string}
export function PublishedReviews(){
  const [reviews,setReviews]=useState<Review[]>([])
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    let active=true
    fetch("/api/student-feedback",{cache:"no-store"})
      .then(async response=>{if(!response.ok)throw new Error("Unable to load reviews");return response.json()})
      .then(data=>{if(active)setReviews(Array.isArray(data.reviews)?data.reviews:[])})
      .catch(()=>{if(active)setFailed(true)})
    return ()=>{active=false}
  },[])
  if(failed)return <p className="mt-4 rounded-xl border border-white/10 p-4 text-sm text-slate-400">Reviews are temporarily unavailable.</p>
  if(!reviews.length)return <p className="mt-4 rounded-xl border border-dashed border-white/15 p-5 text-sm text-slate-400">No public reviews yet. Your review could be the first!</p>
  return <div className="mt-4 grid gap-3 sm:grid-cols-2">{reviews.map(r=><article key={r.id} className="rounded-2xl border border-white/10 bg-[#0d2131] p-5"><div className="flex gap-1 text-amber-400">{Array.from({length:r.rating},(_,i)=><Star key={i} size={15} fill="currentColor"/>)}</div><h3 className="mt-3 text-sm font-bold text-white">{r.subject}</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">{r.message}</p><p className="mt-4 text-xs text-slate-400">{r.display_name} · {new Date(r.created_at).toLocaleDateString("en-NG")}</p></article>)}</div>
}
