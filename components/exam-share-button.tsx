"use client"

import {useEffect,useState} from "react"
import {Share2,Copy,ExternalLink,Link2,X,Users,MousePointerClick,MessageCircle} from "lucide-react"

type Props={examId:string;title:string;compact?:boolean}
type Stats={shares:number;visitors:number;newProfiles:number}
const BASE="https://tobixfuoye.com.ng"

export function ExamShareButton({examId,title,compact=false}:Props){
 const [open,setOpen]=useState(false)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState("")
 const [notice,setNotice]=useState("")
 const [stats,setStats]=useState<Stats>({shares:0,visitors:0,newProfiles:0})
 useEffect(()=>{
   let active=true
   fetch(`/api/exam-shares?examId=${encodeURIComponent(examId)}`,{cache:"no-store"})
    .then(r=>r.ok?r.json():null).then(data=>{if(active&&data)setStats(data)}).catch(()=>{})
   return()=>{active=false}
 },[examId])
 const caption=`Try ${title} on TobixFuoye! Practice timed CBT questions and track your score.`
 async function share(channel:"whatsapp"|"snapchat"|"facebook"|"telegram"|"x"|"native"|"copy"){
   if(busy)return
   setBusy(true);setNotice("");setError("")
   try{
     const response=await fetch("/api/exam-shares",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({examId,channel})})
     const body=await response.json()
     if(!response.ok)throw new Error(body.error||"Unable to prepare a share link")
     const url=String(body.url)
     if(channel==="copy"||channel==="snapchat"){
       await navigator.clipboard.writeText(`${caption}\n${url}`)
       setNotice(channel==="snapchat"?"Link copied! Paste it into your Snapchat story or chat.":"Short link copied!")
     }else if(channel==="native"){
       if(typeof navigator.share==="function"){
         try{await navigator.share({title, text:caption,url});setNotice("Your sharing options have been opened.")}
         catch(e){if((e as Error)?.name==="AbortError")setNotice("Share cancelled.");else throw e}
       }else{await navigator.clipboard.writeText(url);setNotice("Short link copied for sharing.")}
     }else{
       const message=encodeURIComponent(`${caption}\n${url}`)
       const target=channel==="whatsapp"?`https://wa.me/?text=${message}`:
        channel==="facebook"?`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`:
        channel==="telegram"?`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(caption)}`:
        `https://twitter.com/intent/tweet?text=${message}`
       window.open(target,"_blank","noopener,noreferrer")
       setNotice("Share window opened. Your count records the share action, not a confirmed post.")
     }
     const refresh=await fetch(`/api/exam-shares?examId=${encodeURIComponent(examId)}`,{cache:"no-store"})
     if(refresh.ok)setStats(await refresh.json())
   }catch(e){setError(e instanceof Error?e.message:"Unable to share this exam.")}
   finally{setBusy(false)}
 }
 return <>
   <button type="button" onClick={()=>setOpen(true)} aria-label={`Share ${title}`}
     className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cyan-500/25 bg-cyan-400/10 px-3 text-xs font-bold text-cyan-800 transition hover:bg-cyan-400/20 focus-visible:ring-2 focus-visible:ring-cyan-500 dark:text-cyan-200">
      <Share2 size={17}/>{compact?"Share":`Share · ${stats.shares}`}
   </button>
   {open&&<div role="presentation" className="fixed inset-0 z-[160] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
     <section role="dialog" aria-modal="true" aria-labelledby="exam-share-title" className="w-full max-w-md rounded-3xl border border-cyan-300/25 bg-[#0b1c2d] p-5 text-white shadow-2xl sm:p-7">
       <div className="flex items-start justify-between gap-3"><div><p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">Spread the knowledge</p><h2 id="exam-share-title" className="mt-2 text-xl font-extrabold">Share this exam</h2><p className="mt-2 line-clamp-2 text-sm text-slate-300">{title}</p></div><button type="button" autoFocus aria-label="Close share options" onClick={()=>setOpen(false)} className="rounded-lg border border-white/15 p-2 hover:bg-white/10"><X size={19}/></button></div>
       <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-slate-700 bg-slate-900/60 p-4 text-center">
         <div><strong className="block text-lg text-cyan-200">{stats.shares}</strong><span className="text-[10px] text-slate-400">Share actions</span></div>
         <div><strong className="block text-lg text-cyan-200">{stats.visitors}</strong><span className="text-[10px] text-slate-400">Unique visits</span></div>
         <div><strong className="block text-lg text-cyan-200">{stats.newProfiles}</strong><span className="text-[10px] text-slate-400">New profiles</span></div>
       </div>
       <div className="mt-5 grid grid-cols-2 gap-2">
         {([{channel:"whatsapp",label:"WhatsApp",icon:"💬"},{channel:"snapchat",label:"Snapchat",icon:"👻"},{channel:"facebook",label:"Facebook",icon:"f"},{channel:"telegram",label:"Telegram",icon:"✈️"},{channel:"x",label:"X",icon:"𝕏"},{channel:"native",label:"More apps",icon:"🔗"}] as const).map(item=><button key={item.channel} type="button" disabled={busy} onClick={()=>void share(item.channel)} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-900 text-sm font-semibold transition hover:border-cyan-300 hover:bg-cyan-400/10 disabled:opacity-40"><span aria-hidden="true">{item.icon}</span>{item.label}</button>)}
       </div>
       <button type="button" disabled={busy} onClick={()=>void share("copy")} className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 text-sm font-extrabold text-slate-950 hover:bg-cyan-200 disabled:opacity-50"><Copy size={18}/> Copy short exam link</button>
       {notice&&<p role="status" className="mt-3 rounded-lg border border-emerald-400/30 bg-emerald-950/30 p-3 text-xs text-emerald-200">{notice}</p>}
       {error&&<p role="alert" className="mt-3 rounded-lg border border-rose-400/30 bg-rose-950/30 p-3 text-xs text-rose-200">{error}</p>}
       <p className="mt-4 text-center text-[11px] leading-5 text-slate-400">Share actions track button use, not verified Snapchat or WhatsApp posts. New profiles count only newly registered visitors reached through short links.</p>
     </section>
   </div>}
 </>
}
