"use client"

import {useEffect,useMemo,useState} from "react"
import type {NetworkUnit,SlotKey} from "@/lib/ads/studio"
import {ADSTERRA_BANNERS,ADSTERRA_NATIVE} from "@/lib/ads/studio"

type AdsterraUnitProps={unit:Extract<NetworkUnit,{provider:"adsterra"}>;slot:SlotKey}
const activeUnits=new Set<string>()

/**
 * Restrict third-party execution to a sandboxed frame, and render a given
 * Adsterra code at most once per route. These are explicitly supplied codes,
 * not executable code fetched from the database or entered by advertisers.
 */
export function AdsterraUnit({unit,slot}:AdsterraUnitProps){
 const [allowed,setAllowed]=useState(false)
 const [viewport,setViewport]=useState(0)
 useEffect(()=>{
  const update=()=>setViewport(window.innerWidth)
  update()
  window.addEventListener("resize",update)
  return()=>window.removeEventListener("resize",update)
 },[])
 const selected=unit.format==="native"?ADSTERRA_NATIVE:
  Object.values(ADSTERRA_BANNERS).find(item=>item.key===unit.key)
 // Never load an unrecognized third-party URL or code.
 const valid=Boolean(selected)
 const tooWide=unit.format==="banner" && viewport>0 && (unit.width??0)>viewport-32
 useEffect(()=>{
  if(!valid||tooWide)return
  // Avoid several duplicate impressions from the same publisher unit on a page.
  const scope=window.location.pathname+":"+unit.key
  if(activeUnits.has(scope))return
  activeUnits.add(scope)
  setAllowed(true)
  return()=>{activeUnits.delete(scope);setAllowed(false)}
 },[unit.key,valid,tooWide])
 const srcDoc=useMemo(()=>{
  if(!selected)return ""
  const base='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{padding:0;margin:0;background:transparent;overflow:hidden}body{display:flex;justify-content:center;align-items:flex-start}</style></head><body>'
  if(unit.format==="native"){
   return base+'<div style="width:100%;min-height:180px" id="container-'+ADSTERRA_NATIVE.key+'"></div>'+
    '<script async data-cfasync="false" src="'+ADSTERRA_NATIVE.src+'"><\/script></body></html>'
  }
  const banner=Object.values(ADSTERRA_BANNERS).find(item=>item.key===unit.key)
  if(!banner)return ""
  const opts=JSON.stringify({key:banner.key,format:"iframe",height:banner.height,width:banner.width,params:{}})
  return base+'<script>var atOptions='+opts+';<\/script>'+
    '<script src="'+banner.src+'"><\/script></body></html>'
 },[selected,unit.format,unit.key])
 if(!valid || tooWide || !allowed)return null
 const width=unit.format==="native"?"100%":unit.width??300
 const height=unit.format==="native"?280:unit.height??250
 return <aside aria-label="Advertisement" data-ad-placement={slot} className="mx-auto flex w-full min-w-0 flex-col items-center gap-2 overflow-hidden rounded-2xl border border-slate-200/30 bg-slate-400/5 px-2 py-3">
  <span className="text-[10px] font-semibold uppercase tracking-[.15em] text-muted-foreground">Advertisement</span>
  <iframe title={"Advertisement · "+slot} sandbox="allow-scripts allow-popups" loading="lazy"
    referrerPolicy="strict-origin-when-cross-origin" scrolling="no"
    srcDoc={srcDoc} style={{border:0,width,maxWidth:"100%",height,display:"block",background:"transparent"}} />
 </aside>
}
