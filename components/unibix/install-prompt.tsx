"use client"
import {useEffect,useState} from "react"
import {usePathname} from "next/navigation"
import {ArrowUpRight,X} from "lucide-react"
import {canSuggest,hasInstallableAndroidRelease,installPromptSnoozeMs,officialAndroid,platformFor} from "./install-prompt-policy"

const key="tobixfuoye:unibix-install-until"
function snooze(ms:number){try{localStorage.setItem(key,String(Date.now()+ms))}catch{}}
function blocked(){try{return Number(localStorage.getItem(key))>Date.now()}catch{return false}}
export function useDevice(){
 const [device,set]=useState<ReturnType<typeof platformFor>|"installed"|"loading">("loading")
 useEffect(()=>{
  const n=navigator as Navigator & {standalone?:boolean;userAgentData?:{platform?:string}}
  const installed=()=>set("installed")
  if(n.standalone||matchMedia("(display-mode: standalone)").matches)installed()
  else set(platformFor(n.userAgent,n.userAgentData?.platform||n.platform,n.maxTouchPoints))
  window.addEventListener("appinstalled",installed)
  return()=>window.removeEventListener("appinstalled",installed)
 },[])
 return device
}
export function AppLink({className,children}:{className?:string;children?:React.ReactNode}){
 const d=useDevice()
 return <a className={className} href={d==="ios"?"/uni#install":d==="installed"||d==="web"?"/uni":"/unibix"} onClick={()=>snooze(30*86400000)}>
 {children??<>{d==="ios"?"Add UniBix to Home Screen":d==="android"?"Get UniBix for Android":"Open UniBix"} <ArrowUpRight size={17}/></>}</a>
}
export function UniBixInstallPrompt(){
 const path=usePathname()||"",device=useDevice()
 const [visible,set]=useState("")
 useEffect(()=>{
  set("")
  if(location.origin==="https://app.unibix.com.ng"||!canSuggest(path)||!["ios","android"].includes(device)||blocked())return
  const c=new AbortController()
  const timer=setTimeout(async()=>{
   if(device==="android"){
    try{const r=await fetch("/api/unibix/releases/"+officialAndroid,{cache:"no-store",signal:c.signal})
      if(!r.ok||!hasInstallableAndroidRelease(await r.json()))return
    }catch{return}
   }
   if(c.signal.aborted||document.hidden||blocked()||document.querySelector('dialog[open],[role="dialog"],input:focus,textarea:focus,[contenteditable=true]:focus'))return
   snooze(86400000);set(path)
  },12000)
  return()=>{clearTimeout(timer);c.abort()}
 },[path,device])
 if(!visible||visible!==path||device==="installed")return null
 function close(ms:number){snooze(ms);set("")}
 return <aside aria-label="Install UniBix" className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-sm rounded-3xl border border-cyan-200/25 bg-[#0c2432]/95 p-4 text-white shadow-2xl backdrop-blur-xl motion-safe:animate-in motion-safe:slide-in-from-bottom-4">
  <div className="flex gap-3 pr-7"><img src="/uni-assets/icon-180.png" alt="" width="46" height="46" className="size-12 rounded-2xl"/>
  <div><strong>{device==="ios"?"UniBix on your Home Screen":"UniBix for Android"}</strong><p className="mt-1 text-sm text-slate-300">Practise CBT and keep your study guides handy offline.</p></div></div>
  <button aria-label="Dismiss for seven days" className="absolute top-1 right-1 grid size-11 place-items-center" onClick={()=>close(installPromptSnoozeMs)}><X size={19}/></button>
  <div className="mt-3 flex items-center gap-3"><a href={device==="ios"?"/uni#install":"/unibix"} onClick={()=>close(30*86400000)} className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-cyan-200 px-3 text-sm font-bold text-slate-950">{device==="ios"?"See install steps":"Get Android app"}</a>
  <button onClick={()=>close(Number.MAX_SAFE_INTEGER-Date.now())} className="min-h-11 text-xs text-slate-300">Don’t show again</button></div>
 </aside>
}
