"use client"

import {useEffect,useState} from "react"

const endpoint="/api/study-guides/open"

export function DropGuideOpen({slug}:{slug:string}) {
 const [dropsEnabled,setDropsEnabled]=useState(false)
 useEffect(()=>{
  const ctl=new AbortController()
  let timer:number|undefined
  let checking=false
  setDropsEnabled(false)
  async function check() {
   if(checking || document.visibilityState!=="visible" || ctl.signal.aborted)return
   checking=true
   try{
    const info=await fetch(endpoint,{cache:"no-store",credentials:"same-origin",signal:ctl.signal})
    if(!info.ok)return
    const state=await info.json()
    if(state.enabled!==true||ctl.signal.aborted)return
    setDropsEnabled(state.dropsEnabled===true)
    timer=window.setTimeout(()=>{
     if(document.visibilityState!=="visible" || ctl.signal.aborted){checking=false;return}
     void fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slug}),credentials:"same-origin",signal:ctl.signal}).catch(()=>{})
    },700)
   }catch{checking=false}
  }
  void check()
  document.addEventListener("visibilitychange",check)
  return ()=>{ctl.abort();window.clearTimeout(timer);document.removeEventListener("visibilitychange",check)}
 },[slug])
 return <p className="mt-2 text-xs leading-5 text-stone-600 dark:text-slate-400">
   Signed-in guide opens are recorded once per guide each day. We don’t track reading time or completion here.
   {dropsEnabled ? " Eligible study activity may also count toward TobixFuoye Drops." : ""}
 </p>
}
