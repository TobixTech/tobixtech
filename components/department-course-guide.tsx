"use client"

import {useMemo,useState} from "react"
import Link from "next/link"
import {ArrowRight,BookOpen,CheckCircle2,ExternalLink,Search,Clock3} from "lucide-react"

export type CourseGuideRow={
 id:string;course_code:string;course_title:string;level:number;
 semester:"first"|"second";credit_units:number|null;
 requirement_status:string;source_url:string|null;
 examSets:{id:string;title:string;questionCount:number;available:boolean}[]
}
export function DepartmentCourseGuide({department,courses}:{department:string;courses:CourseGuideRow[]}){
 const levels=useMemo(()=>[...new Set(courses.map(c=>c.level))].sort((a,b)=>a-b),[courses])
 const [level,setLevel]=useState(levels[0]||100)
 const [semester,setSemester]=useState<"first"|"second">("first")
 const [query,setQuery]=useState("")
 const clean=query.trim().toLowerCase()
 const visible=useMemo(()=>courses.filter(c=>{
  if(clean)return `${c.course_code} ${c.course_title}`.toLowerCase().includes(clean)
  return c.level===level&&c.semester===semester
 }),[courses,clean,level,semester])
 const sources=[...new Set(courses.map(c=>c.source_url).filter((url):url is string=>Boolean(url)))]
 const availableCount=courses.filter(c=>c.examSets.some(e=>e.available)).length
 return <section id="department-courses" className="scroll-mt-24 border-t border-white/10 px-3 py-8 sm:px-6 sm:py-12 lg:px-24">
  <div className="mx-auto max-w-5xl">
   <header className="flex flex-wrap items-start justify-between gap-3">
    <div className="min-w-0">
     <p className="text-xs font-bold uppercase tracking-[.13em] text-cyan-300">Curriculum and past questions</p>
     <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">Courses offered in {department}</h2>
     <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
      Choose your level and semester, or search any course code directly. Practice buttons appear only where exam sets are published and open for practice.
     </p>
    </div>
    <Link href="/curriculum" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/15 px-3 text-xs font-semibold text-cyan-200 hover:bg-white/5">
     <BookOpen size={15}/> All departments
    </Link>
   </header>
   {!courses.length?<div className="mt-5 rounded-2xl border border-dashed border-cyan-400/25 bg-cyan-400/5 p-5">
      <p className="font-semibold text-white">Course outline under verification</p>
      <p className="mt-2 text-sm leading-6 text-slate-300">This department is listed on TobixFuoye, but we have not yet verified its semester-by-semester course outline from FUOYE. We won't display guessed or copied courses.</p>
      <div className="mt-4 flex flex-wrap gap-3">
       <Link href="/review-support" className="inline-flex min-h-10 items-center rounded-xl bg-cyan-300 px-4 text-xs font-bold text-slate-950">Contribute an official course outline</Link>
       <a href="https://fuoye.edu.ng/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 px-3 text-xs font-semibold text-slate-200">FUOYE website <ExternalLink size={14}/></a>
      </div>
    </div>:<>
      <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-slate-300">
       <span className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2">{courses.length} listed course entries</span>
       <span className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2">{availableCount} courses with active practice</span>
       <span className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-emerald-300"><CheckCircle2 size={13} className="mr-1 inline"/>FUOYE source referenced</span>
      </div>
      <div className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-[#101c2c] p-3 sm:p-4">
       <label className="block text-xs font-semibold text-slate-300">Find course by code or title
        <div className="relative mt-2"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17}/>
         <input type="search" value={query} onChange={e=>setQuery(e.target.value)}
          placeholder="e.g. GST 101, MTH 101, Microbiology..." aria-label="Search courses in this department"
          className="min-h-11 w-full rounded-xl border border-slate-700 bg-[#071322] py-2 pl-10 pr-3 text-base text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none sm:text-sm"/>
        </div>
       </label>
       {!clean&&<>
       <div className="flex flex-wrap gap-2" aria-label="Choose academic level">
        {levels.map(n=><button key={n} type="button" aria-pressed={level===n} onClick={()=>setLevel(n)}
         className={`min-h-10 rounded-xl px-3 text-xs font-bold transition-colors ${level===n?"bg-cyan-300 text-slate-950":"border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400/50"}`}>
         {n} level
        </button>)}
       </div>
       <div className="grid grid-cols-2 gap-2" aria-label="Choose semester">
        {(["first","second"] as const).map(s=><button key={s} type="button" onClick={()=>setSemester(s)} aria-pressed={semester===s}
         className={`min-h-11 rounded-xl px-2 text-xs font-bold transition-colors sm:text-sm ${semester===s?"border border-cyan-400/50 bg-cyan-400/15 text-cyan-200":"border border-slate-700 text-slate-400 hover:border-cyan-400/40"}`}>
         {s==="first"?"First semester":"Second semester"}
        </button>)}
       </div>
       </>}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
       <p className="text-xs text-slate-400">{clean?"Matches across all levels":`${level} level · ${semester} semester`} · {visible.length} listed</p>
       {clean&&<button type="button" onClick={()=>setQuery("")} className="text-xs font-semibold text-cyan-200 underline underline-offset-4">Clear search</button>}
      </div>
      {visible.length?
       <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {visible.map(c=>{
         const open=c.examSets.filter(e=>e.available)
         return <article key={c.id} className="min-w-0 rounded-xl border border-white/10 bg-[#101d2d] p-3.5 transition-colors hover:border-cyan-400/25 sm:p-4">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
           <span className="rounded-lg bg-cyan-400/10 px-2.5 py-1.5 text-xs font-bold text-cyan-200">{c.course_code}</span>
           <span className="text-[11px] text-slate-400">{c.credit_units===null?"Units unconfirmed":`${c.credit_units} unit${c.credit_units===1?"":"s"}`} · {c.level}L · {c.semester}</span>
          </div>
          <Link href={`/curriculum/course/${c.id}`} className="mt-2 block text-sm font-semibold leading-6 text-white hover:text-cyan-200">{c.course_title} <ArrowRight size={14} className="inline"/></Link>
          {c.requirement_status==="elective"&&<p className="mt-1 text-[11px] font-semibold text-amber-300">Listed elective</p>}
          <Link href={`/curriculum/course/${c.id}`} className="mt-3 inline-flex min-h-10 items-center text-xs font-semibold text-cyan-200 hover:underline">Open course details, notes and assignments <ArrowRight size={14} className="ml-1"/></Link>
          <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
           {open.length?
             <Link href={`/exam-practice/${open[0].id}`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-cyan-300 px-3 text-xs font-bold text-slate-950 hover:bg-cyan-200">
               <Clock3 size={14}/> Practice now · {open[0].questionCount} questions <ArrowRight size={14}/>
             </Link>:
             <span className="text-xs text-slate-500">Question bank coming soon</span>}
           {open.some(e=>e.questionCount>=10)&&<Link href={`/exam-practice/quick?course=${encodeURIComponent(c.course_code)}`} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-cyan-400/30 px-3 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/10">Quick 10</Link>}
           {c.examSets.length>1&&<Link href={`/exam-practice?course=${encodeURIComponent(c.course_code)}`} className="inline-flex min-h-10 items-center text-xs font-semibold text-cyan-200 hover:underline">{c.examSets.length} practice sets</Link>}
          </div>
         </article>
        })}
       </div>:
       <p className="mt-3 rounded-xl border border-dashed border-slate-700 p-5 text-sm text-slate-400">No courses matched. Try another level, semester or search term.</p>}
      <p className="mt-5 text-xs leading-6 text-slate-400">
       These are courses listed on FUOYE's departmental page, not a personal registration slip. Electives and programme revisions may vary by academic session; confirm compulsory registrations using your official handbook and portal.
      </p>
      {sources.length>0&&<div className="mt-2 flex flex-wrap gap-3">{sources.map(url=><a key={url} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-cyan-200 hover:underline">Verify on FUOYE <ExternalLink size={14}/></a>)}</div>}
    </>}
  </div>
 </section>
}
