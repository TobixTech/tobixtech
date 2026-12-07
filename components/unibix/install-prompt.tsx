"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { eligibleAndroidBrowser, hasInstallableAndroidRelease, installPromptSnoozeMs, officialAndroid } from "./install-prompt-policy"

const key = "tobixfuoye:unibix-install-until"
let shown = false

export function UniBixInstallPrompt(){
 const [visible,setVisible]=useState(false)
 useEffect(()=>{
  const n=navigator as Navigator & {userAgentData?:{platform?:string}}
  if(shown||!eligibleAndroidBrowser(n.userAgent,n.userAgentData?.platform))return
  try{if(Number(localStorage.getItem(key))>Date.now())return}catch{}
  const controller=new AbortController()
  const timer=setTimeout(()=>{
   void fetch("/api/unibix/releases/"+officialAndroid,{cache:"no-store",signal:controller.signal,headers:{Accept:"application/json"}})
    .then(async r=>r.ok&&hasInstallableAndroidRelease(await r.json()))
    .then(ok=>{if(ok&&!controller.signal.aborted&&!shown){shown=true;setVisible(true)}})
    .catch(()=>{})
  },10000)
  return()=>{clearTimeout(timer);controller.abort()}
 },[])
 if(!visible)return null
 function dismiss(){
  setVisible(false)
  try{localStorage.setItem(key,String(Date.now()+installPromptSnoozeMs))}catch{}
 }
 return <aside aria-label="UniBix for Android" className="fixed inset-x-3 bottom-[max(5.25rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-sm rounded-2xl border border-cyan-400/30 bg-slate-950 p-4 text-slate-100 shadow-lg">
   <div className="pr-12"><p className="font-semibold">Install UniBix for a better experience</p><p className="mt-1 text-sm text-slate-300">Take CBT practice, campus updates and study guides with you.</p></div>
   <button type="button" onClick={dismiss} aria-label="Dismiss install prompt" className="absolute right-2 top-2 min-h-11 min-w-11 rounded-lg text-2xl text-slate-300 focus-visible:outline-cyan-300">×</button>
   <Link href="/unibix" onClick={dismiss} className="mt-2 inline-flex min-h-11 items-center rounded-xl bg-cyan-300 px-4 text-sm font-semibold text-slate-950">Get UniBix</Link>
 </aside>
}
