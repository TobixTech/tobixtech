"use client"

import {useEffect,useRef,useState} from "react"
import {createPortal} from "react-dom"
import {Share2,Copy,X,Check,Users,MousePointerClick} from "lucide-react"

type Channel="whatsapp"|"snapchat"|"facebook"|"telegram"|"x"|"native"|"copy"
type Props={examId:string;title:string;compact?:boolean}
type Stats={shares:number;visitors:number;newProfiles:number}
type ResponseBody={url?:string;error?:string}
const defaultStats:Stats={shares:0,visitors:0,newProfiles:0}

export function ExamShareButton({examId,title}:Props){
  const [mounted,setMounted]=useState(false)
  const [open,setOpen]=useState(false)
  const [busy,setBusy]=useState(false)
  const [url,setUrl]=useState("")
  const [error,setError]=useState("")
  const [notice,setNotice]=useState("")
  const [stats,setStats]=useState<Stats>(defaultStats)
  const closeButton=useRef<HTMLButtonElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)

  useEffect(()=>setMounted(true),[])
  useEffect(()=>{
    let active=true
    fetch(`/api/exam-shares?examId=${encodeURIComponent(examId)}`,{cache:"no-store"})
      .then(r=>r.ok?r.json():null)
      .then(data=>{if(active&&data)setStats({shares:data.shares||0,visitors:data.visitors||0,newProfiles:data.newProfiles||0})})
      .catch(()=>{})
    return()=>{active=false}
  },[examId])

  useEffect(()=>{
    if(!open)return
    let active=true
    const previousOverflow=document.body.style.overflow
    const previousPadding=document.body.style.paddingRight
    const gap=window.innerWidth-document.documentElement.clientWidth
    if(gap>0)document.body.style.paddingRight=`${gap}px`
    document.body.style.overflow="hidden"
    closeButton.current?.focus()
    const onKey=(event:KeyboardEvent)=>{
      if(event.key==="Escape")setOpen(false)
      if(event.key==="Tab"){
        const dialog=document.getElementById("exam-share-dialog")
        if(!dialog)return
        const focusable=Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled])'))
        if(!focusable.length)return
        const first=focusable[0],last=focusable[focusable.length-1]
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
      }
    }
    window.addEventListener("keydown",onKey)
    setError("");setNotice("");setUrl("")
    fetch("/api/exam-shares",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({examId,channel:"prepare"})
    }).then(async r=>{
      const body:ResponseBody=await r.json().catch(()=>({}))
      if(!r.ok||!body.url)throw new Error(body.error||"Unable to generate share link")
      return body.url
    }).then(link=>{if(active)setUrl(link)}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Short link unavailable")})
    return()=>{
      active=false
      document.body.style.overflow=previousOverflow
      document.body.style.paddingRight=previousPadding
      window.removeEventListener("keydown",onKey)
      trigger.current?.focus()
    }
  },[open,examId])

  async function record(channel:Channel){
    try{
      await fetch("/api/exam-shares",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({examId,channel})
      })
      const response=await fetch(`/api/exam-shares?examId=${encodeURIComponent(examId)}`,{cache:"no-store"})
      if(response.ok)setStats(await response.json())
    }catch{/* Sharing still works if analytics is temporarily unavailable. */}
  }
  const message=`Try ${title} on TobixFuoye! Practice timed CBT questions and track your score.`
  const encoded=()=>encodeURIComponent(`${message}\n${url}`)
  const destinations:Partial<Record<Channel,string>>={
    whatsapp:`https://wa.me/?text=${encoded()}`,
    facebook:`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    telegram:`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(message)}`,
    x:`https://twitter.com/intent/tweet?text=${encoded()}`
  }
  async function share(channel:Channel){
    if(!url||busy)return
    setError("");setNotice("")
    if(channel==="whatsapp"||channel==="facebook"||channel==="telegram"||channel==="x"){
      // Open synchronously inside the click to avoid popup blockers after a fetch.
      const destination=destinations[channel]
      if(destination){
        const opened=window.open(destination,"_blank","noopener,noreferrer")
        if(!opened){setNotice("Open the short link using Copy instead if your browser blocked the share window.")}
        else setNotice("Sharing opened. This counts an initiated share, not a confirmed social post.")
        void record(channel)
      }
      return
    }
    setBusy(true)
    try{
      if(channel==="native"&&typeof navigator.share==="function"){
        try{
          await navigator.share({title,text:message,url})
          setNotice("Share completed.")
          void record("native")
        }catch(e){
          if((e as Error)?.name!=="AbortError")throw e
          setNotice("Share cancelled.")
        }
      }else{
        await navigator.clipboard.writeText(channel==="snapchat"?`${message}\n${url}`:url)
        setNotice(channel==="snapchat"?"Copied! Paste the link into your Snapchat story or chat.":"Short link copied.")
        void record(channel==="snapchat"?"snapchat":channel==="native"?"copy":"copy")
      }
    }catch{setError("Could not share automatically. Try copying the link using your browser.")}
    finally{setBusy(false)}
  }

  const dialog=open&&mounted?createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
      <section id="exam-share-dialog" role="dialog" aria-modal="true" aria-labelledby="exam-share-heading"
        className="relative my-0 max-h-[88dvh] w-full max-w-md min-w-0 overflow-y-auto overscroll-contain rounded-t-2xl border border-cyan-400/25 bg-[#0b1c2d] p-4 text-white shadow-2xl sm:my-auto sm:max-h-[85dvh] sm:rounded-2xl sm:p-6">
        <header className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">Share this practice test</p>
            <h2 id="exam-share-heading" className="mt-1 text-lg font-bold leading-snug">Invite your classmates</h2>
            <p className="mt-1 line-clamp-2 break-words text-xs leading-5 text-slate-300">{title}</p>
          </div>
          <button ref={closeButton} type="button" onClick={()=>setOpen(false)} aria-label="Close share dialog"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-cyan-300"><X size={20}/></button>
        </header>
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-700 bg-slate-950/50 p-3 text-center">
          <div><strong className="block text-lg text-cyan-200">{stats.shares}</strong><span className="text-[10px] text-slate-400">Shares</span></div>
          <div><strong className="block text-lg text-cyan-200">{stats.visitors}</strong><span className="text-[10px] text-slate-400">Visits</span></div>
          <div><strong className="block text-lg text-cyan-200">{stats.newProfiles}</strong><span className="text-[10px] text-slate-400">Profiles</span></div>
        </div>
        <p className="mt-3 truncate rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-xs text-cyan-100" aria-label="Short exam link">{url||"Generating short exam link..."}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {([{id:"whatsapp",label:"WhatsApp",icon:"💬"},{id:"snapchat",label:"Snapchat",icon:"👻"},
             {id:"facebook",label:"Facebook",icon:"f"},{id:"telegram",label:"Telegram",icon:"✈️"},
             {id:"x",label:"X",icon:"𝕏"},{id:"native",label:"More apps",icon:"↗"}] as const).map(item=>
            <button key={item.id} type="button" onClick={()=>void share(item.id)} disabled={!url||busy}
              className="flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-900 px-2 text-sm font-medium transition hover:border-cyan-400/60 hover:bg-cyan-400/10 disabled:opacity-45">
              <span aria-hidden="true">{item.icon}</span>{item.label}
            </button>)}
        </div>
        <button type="button" disabled={!url||busy} onClick={()=>void share("copy")}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-200 disabled:opacity-50">
          <Copy size={17}/> Copy short link
        </button>
        {notice&&<p role="status" className="mt-3 rounded-lg bg-emerald-950/45 p-3 text-xs text-emerald-200">{notice}</p>}
        {error&&<p role="alert" className="mt-3 rounded-lg bg-rose-950/50 p-3 text-xs text-rose-200">{error}</p>}
        <p className="mt-3 text-[10px] leading-4 text-slate-400">Shares count initiated actions. Visits and new profiles are counted separately.</p>
      </section>
    </div>,document.body):null

  return <>
    <button ref={trigger} type="button" onClick={()=>setOpen(true)} aria-label={`Share ${title}`}
      className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-cyan-500/25 bg-cyan-400/10 px-3 text-xs font-bold text-cyan-800 transition hover:bg-cyan-400/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 dark:text-cyan-200">
      <Share2 size={16}/><span>Share · {stats.shares}</span>
    </button>
    {dialog}
  </>
}
