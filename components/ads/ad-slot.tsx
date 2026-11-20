"use client"

import {useCallback,useEffect,useRef,useState} from "react"
import type {AdVariant} from "@/lib/ads/ad-policy"
import {legacySlot,type DeliveredAd,type SlotKey} from "@/lib/ads/studio"
import {AdCreative} from "@/components/ads/ad-creative"
import {AdSenseUnit} from "@/components/ads/adsense-unit"
import {AdsterraUnit} from "@/components/ads/adsterra-unit"

export function AdSlot({slot,adIndex=0,dismissKey,source="auto"}:{slot:SlotKey;adIndex?:number;dismissKey?:string;source?:"auto"|"internal"}){
 const [delivery,setDelivery]=useState<DeliveredAd|null>(null)
 const [dismissed,setDismissed]=useState(false)
 const root=useRef<HTMLDivElement>(null)
 const tracked=useRef(false)
 const [rotationCycle,setRotationCycle]=useState(0)
 const seen=useRef<string[]>([])
 const [onScreen,setOnScreen]=useState(false)
 const rotation=useRef(adIndex)
 const dismissalKey=dismissKey||`tbx-ad3-dismissed-${slot}`
 const emit=useCallback(async(type:"impression"|"click"|"dismiss",id:string)=>{
   try{await fetch("/api/ads/events",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,slot,type}),keepalive:true})}catch{}
 },[slot])
 useEffect(()=>{
  let mounted=true
  const controller=new AbortController()
  tracked.current=false
  setDelivery(null);setDismissed(false)
  try{
   if(sessionStorage.getItem(dismissalKey)==="1")return()=>{mounted=false}
   const key=`tbx-ad3-rotation-${slot}`
   const previous=Number(sessionStorage.getItem(key)||0)
   rotation.current=Number.isSafeInteger(previous)?previous:adIndex
   sessionStorage.setItem(key,String(rotation.current+1))
  }catch{rotation.current=adIndex}
  const url=`/api/ads/deliver?slot=${encodeURIComponent(slot)}&rotation=${rotation.current}&vw=${typeof window!=="undefined"?Math.max(320,Math.min(1920,window.innerWidth)):1024}&source=${source}&avoid=${encodeURIComponent(seen.current.slice(-12).join(","))}`
  fetch(url,{signal:controller.signal,cache:"no-store"})
   .then(async response=>{if(!response.ok)throw new Error("Ad inventory unavailable");return response.json() as Promise<DeliveredAd>})
   .then(result=>{
    if(!mounted)return
    if(result.kind==="campaign"){
      try{
        const views=Number(sessionStorage.getItem(`tbx-ad3-viewed-${result.campaign.id}`)||"0")
        const cap=Math.max(1,result.campaign.max_impressions_per_session||3)
        if(Number.isFinite(views)&&views>=cap){setDelivery({kind:"empty",slot});return}
      }catch{}
    }
    if(result.kind==="campaign"&&!seen.current.includes(result.campaign.id)){
      seen.current=[...seen.current,result.campaign.id].slice(-12)
    }
    setDelivery(result)
   })
   .catch(()=>{})
  return()=>{mounted=false;controller.abort()}
 },[slot,dismissalKey,adIndex,source,rotationCycle])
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
       sessionStorage.setItem(key,String((Number.isFinite(views)?views:0)+1))
      }catch{}
      void emit("impression",adId)
    },1000)
   }else{if(timer)clearTimeout(timer);timer=undefined}
  },{threshold:[0,.5,1]})
  observer.observe(root.current.querySelector("[data-ad-slot]")||root.current)
  return()=>{observer.disconnect();if(timer)clearTimeout(timer)}
 },[delivery,dismissed,emit])
 if(!delivery||delivery.kind==="empty"||dismissed)return null
 if(delivery.kind==="network")return <div ref={root} className="min-w-0">{delivery.unit.provider==="adsterra" ?
   <AdsterraUnit unit={delivery.unit} slot={slot} onUnfilled={()=>{
     // An unfilled/blocked publisher tag must not leave a blank white box.
     // Only fall back to approved internal campaigns; do NOT reload the third-party tag.
     fetch(`/api/ads/deliver?slot=${encodeURIComponent(slot)}&source=internal&rotation=${rotation.current+1}&avoid=${encodeURIComponent(seen.current.join(","))}`,{cache:"no-store"})
      .then(r=>r.ok?r.json():null).then((next:DeliveredAd|null)=>{
        if(next&&next.kind==="campaign"){
          const cap=Math.max(1,next.campaign.max_impressions_per_session||3)
          const views=Number(sessionStorage.getItem(`tbx-ad3-viewed-${next.campaign.id}`)||"0")
          setDelivery(Number.isFinite(views)&&views>=cap?{kind:"empty",slot}:next)
        }else setDelivery({kind:"empty",slot})
      }).catch(()=>setDelivery({kind:"empty",slot}))
   }}/> : <AdSenseUnit unit={delivery.unit} slot={slot}/>}</div>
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
