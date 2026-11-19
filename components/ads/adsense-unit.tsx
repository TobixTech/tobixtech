"use client"

import {useEffect,useRef,useState} from "react"
import Script from "next/script"
import type {NetworkUnit,SlotKey} from "@/lib/ads/studio"

declare global { interface Window { adsbygoogle?: unknown[] } }

export function AdSenseUnit({unit,slot}:{unit:NetworkUnit;slot:SlotKey}){
 const container=useRef<HTMLDivElement>(null)
 const pushed=useRef(false)
 const [loaded,setLoaded]=useState(false)
 useEffect(()=>{
  if(!loaded||pushed.current||!container.current)return
  if(container.current.getBoundingClientRect().width<1)return
  pushed.current=true
  try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}
  catch{pushed.current=false;/* Network can reject a slot, never block content. */}
 },[loaded])
 return <aside aria-label="Advertisement" data-ad-slot={slot}
  className="w-full min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-muted/30 px-3 py-4">
   <span className="mb-3 block text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Advertisement</span>
   <div ref={container} className="min-h-[100px] w-full overflow-hidden">
    <ins className="adsbygoogle" style={{display:"block",width:"100%"}}
      data-ad-client={unit.publisher_id} data-ad-slot={unit.slot_id}
      data-ad-format="auto" data-full-width-responsive="true"/>
   </div>
   <Script id={`adsense-loader-${unit.publisher_id}`}
    src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${unit.publisher_id}`}
    strategy="afterInteractive" crossOrigin="anonymous" onReady={()=>setLoaded(true)}/>
 </aside>
}
