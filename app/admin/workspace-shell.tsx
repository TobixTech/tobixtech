"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { createClient } from "@/lib/supabase/client"
import { usePathname } from "next/navigation"
import { ArrowUpRight, BookOpen, Building2, ChevronDown, LayoutGrid, LogOut, Menu, MessagesSquare, Search, Settings, Smartphone, Users, Wallet, X } from "lucide-react"
import { titles, WORKSPACE_GROUPS, type WorkspaceId } from "./directory"
import { adminRoot, adminSections, sectionHref } from "./unibix/sections"

type Entry = { label:string; href:string; id?:WorkspaceId }
const groups = WORKSPACE_GROUPS.slice(1).map(({label,sections},i) => ({
  label, Icon:[Building2,BookOpen,MessagesSquare,Wallet,Settings][i],
  entries:sections.map((id):Entry=>({id,label:titles[id],href:"/admin?section="+id}))
}))
groups[0].entries.push({label:"Rental reviews & reports",href:adminRoot+"/housing"})
groups[1].entries.push(
  {label:"CBT production",href:"/admin/cbt-production"},
  {label:"Import CBT questions",href:"/admin/exam-practice"},
  {label:"Learning contributions",href:"/admin/learning-contributions"},
  {label:"Visual maths",href:"/admin/visual-math"})
groups.unshift({label:"UniBix", Icon:Smartphone, entries:[
  {label:"UniBix overview",href:adminRoot},
  ...adminSections.filter(item=>!["housing","drops"].includes(item.id)).map(item=>({label:item.title,href:sectionHref(item)}))
]})
const shortcuts:Entry[]=[{label:"Overview",href:"/admin",id:"overview"},{label:"Student profiles",href:"/admin/profiles"}]
type Props={children:ReactNode; current?:WorkspaceId; navigate?:(id:WorkspaceId)=>void; counts?:Partial<Record<WorkspaceId,number>>}

export function WorkspaceShell({children,current,navigate,counts}:Props){
  const [logoutError,setLogoutError]=useState(false)
  async function signOut(){
    try {
      const {error}=await createClient().auth.signOut()
      if(error)throw error
      window.location.replace("/auth/login")
    } catch {setLogoutError(true)}
  }
  const path=usePathname()
  const selected=({id,href}:Entry)=>current ? id===current : path===href ||
    (href!=="/admin" && href!==adminRoot && path.startsWith(href+"/")) ||
    (path==="/admin/drops"&&id==="drops") || (path===adminRoot+"/shared-bookings"&&href===adminRoot+"/housing")
  const active=groups.find(g=>g.entries.some(selected))
  const [open,setOpen]=useState(active?.label)
  const [query,setQuery]=useState("")
  const drawer=useRef<HTMLDialogElement>(null)
  useEffect(()=>{setOpen(active?.label);drawer.current?.close();setQuery("")},[active,path,current])
  useEffect(()=>{
    const wide=matchMedia("(min-width:1024px)")
    const close=()=>{if(wide.matches) drawer.current?.close()}
    wide.addEventListener("change",close)
    return ()=>wide.removeEventListener("change",close)
  },[])
  const terms=query.toLowerCase().trim().split(/\s+/)
  function matches(entry:Entry,group=""){
    return terms.every(term=>(group+" "+(entry.id==="drops" || entry.href.endsWith("/housing") ? "unibix " : "")+entry.label+" "+entry.href.replace(/[_-]/g," ")).toLowerCase().includes(term))
  }
  function entryLink(item:Entry,icon?:ReactNode){
    const n=item.id && counts?.[item.id]
    return <a key={item.href} className="ops-item" href={item.href} aria-current={selected(item)?"page":undefined}
      onClick={event=>{
        if(event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return
        drawer.current?.close()
        setQuery("")
        if(item.id && navigate){event.preventDefault();navigate(item.id)}
      }}>{icon}{item.label}{n!=null&&<small>{n}</small>}</a>
  }
  const menu=<nav className="ops-nav" aria-label="Admin workspaces">
    <label><Search size={16}/><input type="search" aria-label="Find an admin workspace" placeholder="Find a tool" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    {shortcuts.map((item,i)=>matches(item)&&entryLink(item,i?<Users size={18}/>:<LayoutGrid size={18}/>))}
    {groups.map(({label,Icon,entries})=>{
      const items=entries.filter(item=>matches(item,label))
      if(!items.length)return null
      const expanded=!!query.trim()||open===label
      return <div key={label}>
        <button type="button" className="ops-item" aria-expanded={expanded} data-active={active?.label===label}
          onClick={()=>{setQuery("");setOpen(expanded?undefined:label)}}><Icon size={18}/>{label}<ChevronDown size={15}/></button>
        {expanded&&<div className="ops-entries">{items.map(item=>entryLink(item))}</div>}
      </div>
    })}
    {!shortcuts.some(item=>matches(item))&&!groups.some(g=>g.entries.some(item=>matches(item,g.label)))&&<p role="status">No matching tools</p>}
    <a className="ops-item ops-site" href="/" target="_blank" rel="noopener noreferrer">View website <ArrowUpRight size={16}/></a>
    {logoutError&&<p role="alert">Sign out failed. Please retry.</p>}
    <button type="button" className="ops-item" onClick={signOut}><LogOut size={17}/>Sign out</button>
  </nav>
  return <div className="ops dark">
    <header className="ops-head">
      <button type="button" aria-label="Open admin menu" aria-haspopup="dialog" onClick={()=>drawer.current?.showModal()}><Menu size={21}/></button>
      <a href="/admin"><img src="/tobix-logo.jpg" width="34" height="34" alt=""/>TobixFUOYE</a>
      <span>Admin</span>
      <a className="ops-inbox" href="/admin?section=student_feedback" aria-label="Feedback inbox"><MessagesSquare size={17}/><b>Feedback</b></a>
    </header>
    <div className="ops-body">
      <aside>{menu}</aside>
      <dialog ref={drawer} aria-label="Admin menu" onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();drawer.current?.close()}}} onClose={()=>setQuery("")} onClick={e=>{if(e.target===drawer.current)drawer.current.close()}}>
        <div><div className="ops-title">Workspaces<button type="button" aria-label="Close menu" onClick={()=>drawer.current?.close()}><X size={21}/></button></div>{menu}</div>
      </dialog>
      <div className="ops-panel">{children}</div>
    </div>
  </div>
}

export function AdminFrame({children}:{children:ReactNode}){
  const path=usePathname()
  return path==="/admin" ? children : <WorkspaceShell>{children}</WorkspaceShell>
}
