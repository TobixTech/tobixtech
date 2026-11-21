"use client"

import {useEffect,useMemo,useRef,useState} from "react"
import type {NetworkUnit,SlotKey} from "@/lib/ads/studio"
import {ADSTERRA_BANNERS,ADSTERRA_NATIVE} from "@/lib/ads/studio"

type AdsterraUnitProps={unit:Extract<NetworkUnit,{provider:"adsterra"}>;slot:SlotKey;onUnfilled?:()=>void}
const activeUnits=new Set<string>()

/**
 * Restrict third-party execution to a sandboxed frame, and render a given
 * Adsterra code at most once per route. These are explicitly supplied codes,
 * not executable code fetched from the database or entered by advertisers.
 */
export function AdsterraUnit({unit,slot,onUnfilled}:AdsterraUnitProps){
 const frame=useRef<HTMLIFrameElement>(null)
 const shell=useRef<HTMLElement>(null)
 const onUnfilledRef=useRef(onUnfilled)
 const failedRef=useRef(false)
 const fail=()=>{if(failedRef.current)return;failedRef.current=true;onUnfilledRef.current?.()}
 useEffect(()=>{onUnfilledRef.current=onUnfilled},[onUnfilled])
 const [filled,setFilled]=useState(false)
 const [visible,setVisible]=useState(false)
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
  if(!valid||tooWide){fail();return}
  // Never request the same network publisher unit twice on a route.
  // Duplicate positions must use the internal campaign fallback.
  const scope=window.location.pathname+":"+unit.key
  if(activeUnits.has(scope)){fail();return}
  activeUnits.add(scope)
  setAllowed(true)
  return()=>{activeUnits.delete(scope);setAllowed(false)}
 },[unit.key,valid,tooWide])
 // Start no-fill timeout only when the unit enters the viewport.
 useEffect(()=>{
  if(!allowed||!shell.current)return
  const observer=new IntersectionObserver(entries=>setVisible(entries.some(e=>e.isIntersecting)),{threshold:0})
  observer.observe(shell.current)
  return()=>observer.disconnect()
 },[allowed])
 useEffect(()=>{
  if(!allowed||!visible)return
  let rendered=false
  function handle(e:MessageEvent){
   if(e.source!==frame.current?.contentWindow||!e.data||typeof e.data!=="object")return
   if(e.data.type==="tbx-ad-creative-ready"&&e.data.key===unit.key){rendered=true;setFilled(true)}
  }
  window.addEventListener("message",handle)
  const timeout=window.setTimeout(()=>{if(!rendered)fail()},10000)
  return()=>{window.removeEventListener("message",handle);window.clearTimeout(timeout)}
 },[unit.key,allowed,visible])
 // A network request must never leave a persistent "loading" card.
 // Fail closed to the existing internal-ad fallback if the viewport observer
 // does not fire, the iframe is blocked, or the vendor never supplies content.
 useEffect(()=>{
  if(!allowed)return
  const timer=window.setTimeout(()=>{if(!filled)fail()},18000)
  return()=>window.clearTimeout(timer)
 },[allowed,filled])
 const srcDoc=useMemo(()=>{
  if(!selected)return ""
  const base='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{padding:0;margin:0;background:transparent;overflow:hidden}body{display:flex;justify-content:center;align-items:flex-start}</style></head><body>'
  // Watch for an inserted creative without trusting the third-party script with
  // access to the parent page. A blank iframe can then fall back to house ads.
  const probe='<script>(function(){var key='+JSON.stringify(unit.key)+';var sent=false;function check(){if(sent)return;var box=document.querySelector("[id^=container-]");var filled=!!document.querySelector("body iframe,body img[src],body a[href]")||(box&&box.children.length>0);if(filled){sent=true;parent.postMessage({type:"tbx-ad-creative-ready",key:key},"*")}}new MutationObserver(check).observe(document.body,{childList:true,subtree:true});setInterval(check,500);check()})();<\/script>'

  if(unit.format==="native"){
   return base+'<div style="width:100%;min-height:180px" id="container-'+ADSTERRA_NATIVE.key+'"></div>'+probe+
    '<script async data-cfasync="false" src="'+ADSTERRA_NATIVE.src+'"><\/script></body></html>'
  }
  const banner=Object.values(ADSTERRA_BANNERS).find(item=>item.key===unit.key)
  if(!banner)return ""
  const opts=JSON.stringify({key:banner.key,format:"iframe",height:banner.height,width:banner.width,params:{}})
  return base+probe+'<script>var atOptions='+opts+';<\/script>'+
    '<script src="'+banner.src+'"><\/script></body></html>'
 },[selected,unit.format,unit.key])
 if(!valid || tooWide || !allowed)return null
 const width=unit.format==="native"?"100%":unit.width??300
 const height=unit.format==="native"?280:unit.height??250
 return <aside ref={shell} aria-label="Advertisement" data-ad-placement={slot} className="mx-auto flex w-full min-w-0 flex-col items-center gap-2 overflow-hidden rounded-2xl border border-slate-700 bg-[#0c2030] px-2 py-3">
  <span className="text-[10px] font-semibold uppercase tracking-[.15em] text-muted-foreground">Advertisement</span>
  {!filled&&<span className="text-xs text-slate-400">Sponsored content loading…</span>}
  <iframe ref={frame} title={"Advertisement · "+slot} sandbox="allow-scripts allow-popups" loading="lazy"
    referrerPolicy="strict-origin-when-cross-origin" scrolling="no"
    srcDoc={srcDoc} style={{border:0,width,maxWidth:"100%",height,display:"block",background:"transparent",opacity:filled?1:0}} />
 </aside>
}
