"use client"

import {useCallback,useEffect,useRef,useState} from "react"
import {createPortal} from "react-dom"
import {usePathname} from "next/navigation"
import {ArrowRight,X} from "lucide-react"
import {isInterstitialSafePath,INTERSTITIAL_FIRST_SHOW_DELAY_MS,INTERSTITIAL_SKIP_AFTER_MS,INTERSTITIAL_COOLDOWN_MS} from "@/lib/ads/ad-policy"
import type {AdCampaign,DeliveredAd} from "@/lib/ads/studio"
import {AdCreative} from "@/components/ads/ad-creative"

// Match the dialog selectors used by the other site prompts, ignoring our own.
function hasCompetingDialog() {
 return Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"], dialog[open]')).some(dialog=>dialog.id!=="tbx-ad-interstitial-dialog")
}

const ONCE="tbx-ad-interstitial-shown-v3"
const LAST="tbx-ad-interstitial-last-v3"
const ROTATION="tbx-ad-interstitial-rotation-v3"
export function InterstitialAdManager(){
 const pathname=usePathname()
 const [mounted,setMounted]=useState(false)
 const [open,setOpen]=useState(false)
 const [campaign,setCampaign]=useState<AdCampaign|null>(null)
 const [elapsed,setElapsed]=useState(0)
 const [autoCloseMs,setAutoCloseMs]=useState(12000)
 const [loadFailed,setLoadFailed]=useState(false)
 const focusBefore=useRef<HTMLElement|null>(null)
 const closeButton=useRef<HTMLButtonElement>(null)
 const emit=useCallback((type:"impression"|"click"|"dismiss",id:string)=>{
  void fetch("/api/ads/events",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({id,slot:"interstitial_global",type}),keepalive:true}).catch(()=>{})
 },[])
 const dismiss=useCallback((reason:"close"|"timeout"|"backdrop"|"escape"="close")=>{
   setOpen(false)
   if(campaign&&reason!=="timeout")emit("dismiss",campaign.id)
 },[campaign,emit])
 useEffect(()=>setMounted(true),[])
 useEffect(()=>{
  let alive=true
  let timer:ReturnType<typeof setTimeout>|null=null
  const controller=new AbortController()
  setCampaign(null);setOpen(false);setElapsed(0);setLoadFailed(false)
  if(!isInterstitialSafePath(pathname))return()=>{alive=false}
  try{
   if(sessionStorage.getItem(ONCE)==="1")return()=>{alive=false}
   const last=Number(localStorage.getItem(LAST)||0)
   if(last>0 && Number.isFinite(last) && Date.now()-last<INTERSTITIAL_COOLDOWN_MS)return()=>{alive=false}
  }catch{return()=>{alive=false}}
  timer=setTimeout(async()=>{
   if(!alive||document.visibilityState!=="visible"||hasCompetingDialog())return
   try{
    // Runtime settings are owned by Ad Studio. A failed fetch must not show
    // an unconfigured overlay or trap a visitor.
    const settingsResponse = await fetch("/api/ads/runtime",{signal:controller.signal,cache:"no-store"})
    if(!settingsResponse.ok)return
    const settings = await settingsResponse.json() as {interstitial_enabled:boolean;interstitial_auto_close_seconds:number}
    if(!settings.interstitial_enabled)return
    const duration=Number(settings.interstitial_auto_close_seconds)
    setAutoCloseMs((Number.isInteger(duration) && duration>=10 && duration<=15 ? duration : 12)*1000)
    const raw=Number(localStorage.getItem(ROTATION)||0)
    const index=Number.isSafeInteger(raw)?Math.max(0,raw):0
    const r=await fetch(`/api/ads/deliver?slot=interstitial_global&rotation=${index}`,{cache:"no-store",signal:controller.signal})
    if(!r.ok)throw new Error("Ad delivery unavailable")
    const data:DeliveredAd=await r.json()
    if(!alive||document.visibilityState!=="visible"||!isInterstitialSafePath(window.location.pathname)||hasCompetingDialog())return
    if(data.kind!=="campaign")return // Never burn the visitor's cap when nothing rendered.
    try{
      if(sessionStorage.getItem(ONCE)==="1")return
      sessionStorage.setItem(ONCE,"1")
      localStorage.setItem(LAST,String(Date.now()))
      localStorage.setItem(ROTATION,String((index+1)%100000))
    }catch{return}
    setCampaign(data.campaign)
    setOpen(true)
    emit("impression",data.campaign.id)
   }catch(error){if(alive && !(error instanceof Error && error.name==="AbortError"))setLoadFailed(true)}
  },INTERSTITIAL_FIRST_SHOW_DELAY_MS)
  return()=>{alive=false;controller.abort();if(timer)clearTimeout(timer)}
 },[pathname,emit])
 useEffect(()=>{
  if(!open||!campaign)return
  if(hasCompetingDialog()){setOpen(false);return}
  const competing=new MutationObserver(()=>{if(hasCompetingDialog())setOpen(false)})
  competing.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["open","role"]})
  const started=Date.now()
  focusBefore.current=document.activeElement as HTMLElement|null
  const oldOverflow=document.body.style.overflow
  const oldPadding=document.body.style.paddingRight
  const gap=window.innerWidth-document.documentElement.clientWidth
  if(gap>0)document.body.style.paddingRight=`${gap}px`
  document.body.style.overflow="hidden"
  closeButton.current?.focus()
  const tick=window.setInterval(()=>setElapsed(Math.min(autoCloseMs,Date.now()-started)),100)
  const timeout=window.setTimeout(()=>setOpen(false),autoCloseMs)
  const onKey=(event:KeyboardEvent)=>{
   if(event.key==="Escape")dismiss("escape")
   if(event.key==="Tab"){
    const dialog=document.getElementById("tbx-ad-interstitial-dialog")
    if(!dialog)return
    const focusable=Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]),a[href]'))
    if(!focusable.length)return
    const first=focusable[0],last=focusable[focusable.length-1]
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
   }
  }
  window.addEventListener("keydown",onKey)
  return()=>{
   clearInterval(tick);clearTimeout(timeout);window.removeEventListener("keydown",onKey)
   document.body.style.overflow=oldOverflow
   document.body.style.paddingRight=oldPadding
   competing.disconnect()
   if(!hasCompetingDialog())focusBefore.current?.focus()
  }
 },[open,campaign,dismiss,autoCloseMs])
 if(!mounted||!open||!campaign||!isInterstitialSafePath(pathname))return null
 const remain=Math.max(0,Math.ceil((autoCloseMs-elapsed)/1000))
 const progress=Math.min(100,Math.round((elapsed/autoCloseMs)*100))
 return createPortal(
  <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-[3px] sm:items-center sm:p-5"
   role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)dismiss("backdrop")}}>
   <section id="tbx-ad-interstitial-dialog" role="dialog" aria-modal="true"
    aria-labelledby="tbx-ad-interstitial-title"
    className="my-0 max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl border border-cyan-400/20 bg-[#0b1d2d] p-4 shadow-[0_24px_80px_rgba(0,0,0,.5)] sm:my-auto sm:rounded-3xl sm:p-5">
    <header className="mb-4 flex items-center justify-between gap-3">
      <div><p className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">A quick TobixFuoye promotion</p>
       <p id="tbx-ad-interstitial-title" className="mt-1 text-xs text-slate-400">You will return to the website automatically.</p></div>
      <button ref={closeButton} autoFocus type="button" onClick={()=>dismiss("close")}
       className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20"><X size={17}/> Close</button>
    </header>
    <AdCreative ad={campaign} slot="interstitial_global" variant="interstitial"
      onClick={()=>emit("click",campaign.id)}/>
    <div className="mt-4 rounded-xl border border-cyan-300/15 bg-slate-950/50 p-3">
      <p className="text-xs text-slate-300">Returning automatically in <strong className="tabular-nums text-white">{remain}s</strong></p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-300 transition-[width] duration-100" style={{width:`${progress}%`}}/></div>
    </div>
    {elapsed>=INTERSTITIAL_SKIP_AFTER_MS?
      <button type="button" onClick={()=>dismiss("close")}
        className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-cyan-300 bg-cyan-300/10 text-sm font-bold text-cyan-100 hover:bg-cyan-300 hover:text-slate-950">
         Continue to website <ArrowRight size={17}/>
      </button>:
      <p className="mt-3 text-center text-xs text-slate-400">Continue button appears in {Math.max(0,Math.ceil((INTERSTITIAL_SKIP_AFTER_MS-elapsed)/1000))}s. Close works now.</p>}
   </section>
  </div>,document.body)
}
