"use client"

import {useState} from "react"
import Image from "next/image"
import {ArrowUpRight, Megaphone, X} from "lucide-react"
import {safeAdHref,safeAdImage} from "@/lib/ads/ad-policy"
import type {AdCampaign,SlotKey} from "@/lib/ads/studio"
import type {AdVariant} from "@/lib/ads/ad-policy"

type Props={
 ad:AdCampaign;slot:SlotKey;variant?:AdVariant;
 onDismiss?:()=>void;onClick?:()=>void;preview?:boolean
}
const ctaStyle="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-bold text-[#071521] transition-colors hover:bg-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
export function AdCreative({ad,slot,variant=ad.variant,onDismiss,onClick,preview=false}:Props){
 const [imageBroken,setImageBroken]=useState(false)
 const href=safeAdHref(ad.cta_link)
 const src=imageBroken?null:safeAdImage(ad.image_url)
 const sponsored=ad.advertiser_kind==="direct"
 const sourceLabel=sponsored?"Sponsored":"From TobixFuoye"
 const label=sponsored?(ad.advertiser_name?.trim()||"Paid promotion"):"TobixFuoye"
 const picture=<div className="relative h-full w-full overflow-hidden rounded-xl bg-gradient-to-br from-cyan-500/20 via-slate-800 to-slate-950">
  {src?<Image src={src} alt="" fill unoptimized sizes="(max-width:640px) 80vw, 480px" className="object-cover" onError={()=>setImageBroken(true)}/>:
   <div className="flex h-full items-center justify-center text-cyan-300"><Megaphone size={28}/></div>}
 </div>
 const link=href&&!preview?<a href={href} onClick={onClick} target={href.startsWith("http")?"_blank":undefined}
     rel={href.startsWith("http")?"noopener noreferrer sponsored":"sponsored"} className={ctaStyle}>
     {ad.cta_text||"Learn more"} <ArrowUpRight size={16}/>
   </a>:
   <span className={ctaStyle}>{ad.cta_text||"Learn more"} <ArrowUpRight size={16}/></span>
 const dismiss=onDismiss?<button type="button" aria-label="Dismiss promotion" onClick={onDismiss}
   className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 text-slate-200 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-cyan-300"><X size={17}/></button>:null
 const heading=<div className="min-w-0"><p className="line-clamp-2 break-words text-sm font-bold leading-snug text-white sm:text-base">{ad.title}</p>
   {ad.subtitle&&variant!=="short"&&<p className="mt-1 line-clamp-2 break-words text-xs leading-5 text-slate-300">{ad.subtitle}</p>}</div>
 const meta=<span className="text-[10px] font-semibold uppercase tracking-[.1em] text-cyan-200">{sourceLabel} · {label}</span>

 if(variant==="floating")return <aside aria-label={sourceLabel} data-ad-slot={slot}
   className="fixed bottom-[5.5rem] right-3 z-40 w-[min(19rem,calc(100vw-1.5rem))] rounded-2xl border border-cyan-300/25 bg-[#0b2030] p-3 text-white shadow-[0_16px_60px_rgba(0,0,0,.35)] lg:bottom-5">
   <div className="flex items-center justify-between gap-2">{meta}{dismiss}</div>
   <div className="mt-2 grid grid-cols-[60px_minmax(0,1fr)] items-center gap-3"><div className="h-[60px]">{picture}</div>{heading}</div>
   <div className="mt-3">{link}</div>
 </aside>
 if(variant==="card")return <aside aria-label={sourceLabel} data-ad-slot={slot}
   className={`min-w-0 overflow-hidden rounded-2xl border border-cyan-300/20 bg-[#102032] p-3 text-white sm:p-4 ${slot==="exam_catalog"||slot==="exam_catalog_secondary"?"flex min-h-[265px] flex-col sm:min-h-[310px]":""}`}>
   <div className="flex items-center justify-between gap-2">{meta}{dismiss}</div>
   {slot==="exam_catalog"||slot==="exam_catalog_secondary"?
     <div className="mt-3 flex flex-1 flex-col gap-3">
       <div className="h-28 w-full overflow-hidden rounded-xl sm:h-36">{picture}</div>
       <div className="space-y-2">{heading}</div>
       <div className="mt-auto pt-1">{link}</div>
     </div>:
     <div className="mt-3 grid grid-cols-[68px_minmax(0,1fr)] gap-3 sm:grid-cols-[92px_minmax(0,1fr)]">
       <div className="h-[78px] sm:h-[98px]">{picture}</div><div className="flex min-w-0 flex-col items-start gap-3">{heading}{link}</div>
     </div>}
 </aside>
 if(variant==="interstitial")return <div className="min-w-0 space-y-3 text-white">
   <div className="h-28 sm:h-40">{picture}</div>{meta}
   {ad.badge_text&&<span className="block text-[11px] font-semibold text-amber-200">{ad.badge_text}</span>}
   <h2 className="line-clamp-2 text-xl font-extrabold leading-tight sm:text-2xl">{ad.title}</h2>
   {ad.subtitle&&<p className="line-clamp-3 text-sm leading-6 text-slate-300">{ad.subtitle}</p>}
   {link}
 </div>
 return <aside aria-label={sourceLabel} data-ad-slot={slot}
   className={`min-w-0 w-full overflow-hidden rounded-2xl border border-cyan-300/20 bg-[#0c2030] p-3 text-white sm:p-4 ${variant==="large"?"max-w-5xl mx-auto":""}`}>
   <div className="flex min-w-0 flex-wrap items-center gap-3 sm:flex-nowrap">
     {variant==="large"&&<div className="hidden h-[86px] w-[108px] shrink-0 sm:block">{picture}</div>}
     <div className="min-w-0 flex-1 space-y-1">{meta}{heading}</div>
     <div className="flex w-full items-center justify-between gap-2 sm:w-auto">{link}{dismiss}</div>
   </div>
 </aside>
}
