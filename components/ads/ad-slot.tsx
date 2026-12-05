"use client"

import {useCallback,useEffect,useRef,useState} from "react"
import type {AdVariant} from "@/lib/ads/ad-policy"
import {campaignCapReached} from "@/lib/ads/campaign-rotation"
import {legacySlot,type DeliveredAd,type SlotKey} from "@/lib/ads/studio"
import {AdCreative} from "@/components/ads/ad-creative"
import {usePathname} from "next/navigation"
import {isInternalAdPlacement} from "@/lib/ads/editorial-policy"

export function AdSlot({slot,adIndex=0,dismissKey,source="auto"}:{slot:SlotKey;adIndex?:number;dismissKey?:string;source?:"auto"|"internal"}){
 const pathname=usePathname() || "/"
 const allowed = isInternalAdPlacement(pathname,slot)
 const [delivery,setDelivery]=useState<DeliveredAd|null>(null)
 const [dismissed,setDismissed]=useState(false)
 const root=useRef<HTMLDivElement>(null)
 const tracked=useRef(false)
 const [rotationCycle,setRotationCycle]=useState(0)
 const seen=useRef<string[]>([])
 const [onScreen,setOnScreen]=useState(false)
 const rotation=useRef(adIndex)
 const reserved=useRef<{requestKey:string;index:number}|null>(null)
 const dismissalKey=dismissKey||`tbx-ad3-dismissed-${slot}`
 const emit=useCallback(async(type:"impression"|"click"|"dismiss",id:string)=>{
   try{await fetch("/api/ads/events",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,slot,type}),keepalive:true})}catch{}
 },[slot])
 useEffect(()=>{
  if(!allowed){setDelivery(null);return}
  let mounted=true
  const controller=new AbortController()
  tracked.current=false
  setDelivery(null);setDismissed(false)
  try{
   if(sessionStorage.getItem(dismissalKey)==="1")return()=>{mounted=false}
   const key=`tbx-ad3-rotation-${slot}`
   const requestKey=JSON.stringify([pathname,slot,dismissalKey,adIndex,rotationCycle])
   if(reserved.current?.requestKey===requestKey)rotation.current=reserved.current.index
   else {
    const previous=Number(sessionStorage.getItem(key)||0)
    rotation.current=Number.isSafeInteger(previous)&&previous>=0?previous:adIndex
    reserved.current={requestKey,index:rotation.current}
    sessionStorage.setItem(key,String((rotation.current+1)%100000))
   }
  }catch{rotation.current=adIndex}
  async function loadDelivery() {
    const excluded=new Set<string>()
    for(let attempts=0;attempts<16;attempts++){
      const params=new URLSearchParams({slot,rotation:String(rotation.current),source:"internal",avoid:seen.current.slice(-12).join(","),exclude:[...excluded].join(",")})
      const response=await fetch(`/api/ads/deliver?${params}`,{signal:controller.signal,cache:"no-store"})
      if(!response.ok)throw new Error("Ad inventory unavailable")
      const result=await response.json() as DeliveredAd
      if(!mounted)return
      if(result.kind!=="campaign") { setDelivery(result); return }
      const id=result.campaign.id
      if(excluded.has(id))break
      try {
        const views=Number(sessionStorage.getItem(`tbx-ad3-viewed-${id}`)||"0")
        if(campaignCapReached(result.campaign.max_impressions_per_session,views)){ excluded.add(id); continue }
      }catch{}
      if(!seen.current.includes(id))seen.current=[...seen.current,id].slice(-12)
      setDelivery(result)
      return
    }
    if(mounted)setDelivery({kind:"empty",slot})
  }
  void loadDelivery().catch(()=>{})
  return()=>{mounted=false;controller.abort()}
 },[slot,dismissalKey,adIndex,source,rotationCycle,allowed,pathname])
 // Count only meaningful time while an internal card is visible.
 useEffect(()=>{
   if(!root.current)return
   const ob=new IntersectionObserver(entries=>setOnScreen(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.4)),{threshold:[0,.4,1]})
   ob.observe(root.current)
   return()=>ob.disconnect()
 },[delivery])
 useEffect(()=>{
   if(!onScreen||document.visibilityState!=="visible"||!delivery||delivery.kind!=="campaign"||dismissed)return
   const seconds=delivery.rotate_after_seconds??0
   if(seconds<30||(delivery.eligible_campaigns??0)<2)return
   const timer=window.setTimeout(()=>setRotationCycle(c=>c+1),seconds*1000)
   return()=>window.clearTimeout(timer)
 },[delivery,onScreen,dismissed])
 useEffect(()=>{
  if(!delivery||delivery.kind!=="campaign"||!root.current||dismissed||tracked.current)return
  const adId=delivery.campaign.id
  let timer:ReturnType<typeof setTimeout>|undefined
  const observer=new IntersectionObserver(entries=>{
   const inView=entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.5)
   if(inView&&document.visibilityState==="visible"&&!tracked.current){
    if(!timer)timer=setTimeout(()=>{
      if(tracked.current||document.visibilityState!=="visible")return
      tracked.current=true
      try{
       const key=`tbx-ad3-viewed-${adId}`
       const views=Number(sessionStorage.getItem(key)||0)
       if(campaignCapReached(delivery.campaign.max_impressions_per_session,views)){
        // Another placement may have used the remaining budget after delivery.
        setDelivery(null)
        setRotationCycle(c=>c+1)
        return
       }
       sessionStorage.setItem(key,String((Number.isFinite(views)?views:0)+1))
      }catch{}
      void emit("impression",adId)
    },1000)
   }else{if(timer)clearTimeout(timer);timer=undefined}
  },{threshold:[0,.5,1]})
  observer.observe(root.current.querySelector("[data-ad-slot]")||root.current)
  return()=>{observer.disconnect();if(timer)clearTimeout(timer)}
 },[delivery,dismissed,emit])
 if(!allowed||!delivery||delivery.kind==="empty"||dismissed)return null
 if(delivery.kind==="network")return null
 const ad=delivery.campaign
 function dismiss(){
  setDismissed(true)
  try{sessionStorage.setItem(dismissalKey,"1")}catch{}
  void emit("dismiss",ad.id)
 }
 return <div ref={root} className="min-w-0" data-ad-placement={slot}>
   <AdCreative ad={ad} slot={slot}
     onDismiss={dismiss}
     onClick={()=>{void emit("click",ad.id)}}/>
 </div>
}

/** Keeps all existing page placements working while the new slot UI rolls out. */
export default function IkehAdBanner({variant="banner",target="all",adIndex=0,dismissKey,slot}:{
 variant?:AdVariant;target?:string;adIndex?:number;dismissKey?:string;slot?:SlotKey;
}){
 if(variant==="interstitial")return null // The global manager owns this format.
 return <AdSlot slot={slot||legacySlot(variant,target)} adIndex={adIndex} dismissKey={dismissKey}/>
}
