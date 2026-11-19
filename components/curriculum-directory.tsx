"use client"

import {useMemo,useState} from "react"
import Link from "next/link"
import {ArrowRight,BookOpen,Building2,CheckCircle2,Filter,Search} from "lucide-react"
export type CurriculumDirectoryEntry={name:string;faculty:string;slug:string;verifiedCourses:number}
export function CurriculumDirectory({departments}:{departments:CurriculumDirectoryEntry[]}){
 const [query,setQuery]=useState("")
 const [faculty,setFaculty]=useState("")
 const [onlyVerified,setOnlyVerified]=useState(false)
 const [expanded,setExpanded]=useState(false)
 const faculties=useMemo(()=>[...new Set(departments.map(x=>x.faculty))].sort(),[departments])
 const filtered=useMemo(()=>departments.filter(d=>
  (!faculty||d.faculty===faculty)&&(!onlyVerified||d.verifiedCourses>0)&&
  `${d.name} ${d.faculty}`.toLowerCase().includes(query.trim().toLowerCase())
 ).sort((a,b)=>(b.verifiedCourses>0?1:0)-(a.verifiedCourses>0?1:0)||a.name.localeCompare(b.name)),[departments,faculty,onlyVerified,query])
 const visible=query||faculty||onlyVerified||expanded?filtered:filtered.slice(0,24)
 return <section className="mx-auto max-w-6xl px-3 pb-24 pt-24 text-white sm:px-6 sm:pt-28">
  <div className="max-w-3xl">
   <Link href="/exam-practice" className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-cyan-300 hover:underline"><BookOpen size={15}/> Exam Practice</Link>
   <p className="mt-5 text-xs font-bold uppercase tracking-[.14em] text-cyan-300">FUOYE verified course guide</p>
   <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Find your department. See your courses.</h1>
   <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">Browse first or second-semester courses from 100 level to the final year wherever FUOYE has published a verified curriculum. Jump straight into available CBT practice.</p>
  </div>
  <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-md">
   <div className="rounded-xl border border-cyan-400/20 bg-[#0e2334] p-3"><p className="text-2xl font-bold">{departments.length}</p><p className="mt-1 text-xs text-slate-400">Departments</p></div>
   <div className="rounded-xl border border-cyan-400/20 bg-[#0e2334] p-3"><p className="text-2xl font-bold">{departments.filter(x=>x.verifiedCourses>0).length}</p><p className="mt-1 text-xs text-slate-400">Verified curricula</p></div>
  </div>
  <div className="mt-6 space-y-3 rounded-2xl border border-slate-700 bg-[#0d1d2e] p-3 sm:p-4">
   <label className="block text-xs font-semibold text-slate-300">Find a department or faculty
    <div className="relative mt-2"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
     <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Software Engineering, Microbiology, Public Relations..."
       className="min-h-12 w-full min-w-0 rounded-xl border border-slate-700 bg-slate-950 py-2 pl-10 pr-3 text-base text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none sm:text-sm"/>
    </div>
   </label>
   <div className="flex flex-wrap items-end gap-3">
    <label className="min-w-[220px] flex-1 text-xs font-semibold text-slate-300"><span className="inline-flex items-center gap-2"><Filter size={14}/> Faculty</span>
     <select className="mt-2 min-h-11 w-full min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white" value={faculty} onChange={e=>setFaculty(e.target.value)}>
      <option value="">All faculties</option>{faculties.map(f=><option key={f} value={f}>{f}</option>)}
     </select>
    </label>
    <label className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs font-semibold text-slate-200">
      <input type="checkbox" checked={onlyVerified} onChange={e=>setOnlyVerified(e.target.checked)} className="h-4 w-4 accent-cyan-300"/> Verified curricula only
    </label>
   </div>
  </div>
  <p className="mt-4 text-xs text-slate-400" aria-live="polite">{filtered.length} matching departments · Verified course outlines appear first</p>
  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
   {visible.map(d=><Link key={d.slug} href={`/admission/department/${d.slug}#department-courses`}
    className="group flex min-w-0 flex-col rounded-2xl border border-slate-700/80 bg-[#0f1d2e] p-4 transition-colors hover:border-cyan-400/40 hover:bg-[#112338]">
    <div className="flex items-start justify-between gap-2"><Building2 size={19} className="shrink-0 text-cyan-300"/><ArrowRight size={17} className="text-slate-500 group-hover:text-cyan-300"/></div>
    <h2 className="mt-3 text-sm font-bold leading-6 text-white">{d.name}</h2>
    <p className="mt-1 text-xs text-slate-400">{d.faculty}</p>
    <div className="mt-auto pt-4">{d.verifiedCourses>0?
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300"><CheckCircle2 size={14}/>{d.verifiedCourses} course entries · View by semester</span>:
      <span className="text-[11px] text-slate-400">Course outline under verification</span>}</div>
   </Link>)}
  </div>
  {!visible.length&&<p className="mt-5 rounded-xl border border-dashed border-slate-700 p-6 text-sm text-slate-300">No department matches that search. Clear a filter and try again.</p>}
  {filtered.length>visible.length&&<button onClick={()=>setExpanded(true)} className="mt-5 min-h-11 w-full rounded-xl border border-cyan-400/30 px-4 text-sm font-bold text-cyan-200 hover:bg-cyan-400/10">Show all {filtered.length} departments</button>}
  <p className="mt-8 text-xs leading-6 text-slate-400">Courses and electives can change between academic sessions. Verify your final registered subjects with FUOYE's current faculty handbook or student registration portal. We never label incomplete research as an official course list.</p>
 </section>
}
