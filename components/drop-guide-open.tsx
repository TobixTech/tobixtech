"use client"

import {useEffect,useState} from "react"
import {createClient} from "@/lib/supabase/client"

const endpoint="/api/drops/guide-open"

export function DropGuideOpen({slug}:{slug:string}) {
  const [enabled,setEnabled]=useState(false)

  useEffect(()=>{
    const ctl=new AbortController()
    let timer:number|undefined
    setEnabled(false)
    async function check() {
      try{
        if(document.visibilityState!=="visible")return
        const {data}=await createClient().auth.getSession()
        if(!data.session?.user.email_confirmed_at||data.session.user.is_anonymous||ctl.signal.aborted)return
        const info=await fetch(endpoint,{cache:"no-store",credentials:"same-origin",signal:ctl.signal})
        if(!info.ok)return
        const state=await info.json()
        if(state.enabled!==true||ctl.signal.aborted)return
        setEnabled(true)
        timer=window.setTimeout(()=>{
          if(document.visibilityState!=="visible"||ctl.signal.aborted)return
          void fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slug}),credentials:"same-origin",signal:ctl.signal}).catch(()=>{})
        },700)
      }catch{/* Opening a guide must never depend on Drops. */}
    }
    void check()
    return ()=>{ctl.abort();window.clearTimeout(timer)}
  },[slug])

  if(!enabled)return null
  return <p className="mt-2 text-xs leading-5 text-stone-600 dark:text-slate-400">When you’re signed in, guide opens may count toward TobixFuoye Drops. We don’t measure your reading time for Drops.</p>
}
