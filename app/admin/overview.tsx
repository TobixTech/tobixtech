"use client"

import { useEffect, useState } from "react"
import { ArrowUpRight, Bell, BookOpen, Building2, ClipboardCheck, Flag, Gift, GraduationCap, Layers, MessageSquare, Package, RefreshCw, SlidersHorizontal, Smartphone, type LucideIcon } from "lucide-react"
import { adminRoot, adminSections, sectionHref } from "./unibix/sections"
import type { WorkspaceId } from "./directory"

type Action = [string, string, LucideIcon, string]
const general:Action[]=[
  ["partners","Pending applications",Building2,"/admin?section=partner_applications"],
  ["agreements","Unverified agreements",ClipboardCheck,"/admin?section=agreements"],
  ["exams","Published exams",GraduationCap,"/admin?section=learning_library"],
]
const app:Action[]=[
  ["reports","Open partner reports",Flag,adminRoot+"/features#partner-reports"],
  ["drafts","Draft packs",Layers,adminRoot+"/offline-practice"],
  ["packs","Published packs",Package,adminRoot+"/offline-practice"],
]
const tools:Action[]=[
  ["CBT production","Prepare and publish exams",BookOpen,"/admin/cbt-production"],
  ["Room requests","Review yearly rental requests",Building2,"/admin?section=accommodation_requests"],
  ["Feedback inbox","Read student feedback",MessageSquare,"/admin?section=student_feedback"],
  ["Drops","Manage rewards and claims",Gift,"/admin?section=drops"],
]
const appTools:Action[]=[
  ["Feature controls","Review availability and reports",SlidersHorizontal,adminRoot+"/features"],
  ["Notifications","Prepare a campus notice",Bell,adminRoot+"/notifications"],
  ["Student support","Respond to app feedback",MessageSquare,adminRoot+"/student-support"],
  ["Android releases","Check the public download",Smartphone,adminRoot+"/android-releases"],
]

type Snapshot={counts:Record<string,number|null>;at:string}
export function Overview({unibix=false,navigate}:{unibix?:boolean;navigate?:(id:WorkspaceId)=>void}){
  const [data,setData]=useState<Snapshot>()
  const [error,setError]=useState(false)
  const [busy,setBusy]=useState(true)
  const [tick,setTick]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    let alive=true
    const timer=setTimeout(()=>controller.abort(),12000)
    setBusy(true)
    fetch("/api/admin/overview?view="+(unibix?"unibix":"all"),{cache:"no-store",signal:controller.signal})
      .then(async res=>{
        if(!res.ok)throw Error()
        const snapshot=await res.json()
        if(!snapshot.counts||!snapshot.at)throw Error()
        if(alive){setData(snapshot);setError(false)}
      })
      .catch(()=>{if(alive){setError(true);setData(undefined)}})
      .finally(()=>{clearTimeout(timer);if(alive)setBusy(false)})
    return ()=>{alive=false;controller.abort();clearTimeout(timer)}
  },[unibix,tick])
  function link(href:string){
    return {href,onClick:(e:React.MouseEvent)=>{
      if(!navigate||!href.startsWith("/admin?section=")||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
      e.preventDefault()
      navigate(href.split("=")[1] as WorkspaceId)
    }}
  }
  return <div className="ops-overview">
    <div className="ops-summary">
      <div className="ops-line">
        <div><p className="ops-kicker">{unibix?"Student app":"Campus operations"}</p>
          <h1>{unibix?"UniBix":"Overview"}</h1></div>
        <button disabled={busy} aria-label="Refresh overview" onClick={()=>setTick(t=>t+1)}><RefreshCw size={17} className={busy?"motion-safe:animate-spin":""}/></button>
      </div>
      <div className="ops-stats" aria-busy={busy}>
        {(unibix?app:general).map(([key,label,Icon,href])=>
          <a key={key} {...link(href)}>
            <Icon size={20}/><strong>{data?.counts[key]?.toLocaleString("en-NG")??(busy?"…":"—")}</strong>
            {label}<ArrowUpRight size={16}/>
          </a>)}
      </div>
      <p role="status">{busy?"Updating counts…":error?"Unable to load counts. Use refresh to retry.":data&&
        "Updated "+new Date(data.at).toLocaleTimeString("en-NG",{hour:"2-digit",minute:"2-digit"})+(Object.values(data.counts).includes(null)?" · A dash means unavailable.":"")}</p>
    </div>
    <h2>{unibix?"Manage the app":"Quick actions"}</h2>
    <div className="ops-tools">
      {(unibix?appTools:tools).map(([label,description,Icon,href])=>
        <a key={label} {...link(href)}><Icon size={20}/><span><b>{label}</b>{description}</span><ArrowUpRight size={17}/></a>)}
    </div>
    {unibix?<details className="ops-more"><summary>All UniBix tools</summary>
      {adminSections.map(item=><a key={item.id} href={sectionHref(item)}>{item.title}<ArrowUpRight size={16}/></a>)}
      <a href="/unibix">Public app page <ArrowUpRight size={16}/></a>
    </details>:<a href={adminRoot} className="ops-banner"><Smartphone/><span><b>UniBix</b>Feature controls, offline packs and app releases</span><ArrowUpRight/></a>}
  </div>
}
