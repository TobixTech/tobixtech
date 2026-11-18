"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight, BookOpen, ChevronRight, Clock3, GraduationCap, Layers3, Search, Zap } from "lucide-react"
import type { CatalogCourse } from "@/lib/cbt/catalog"
import "./study-motion.css"

export function CoursePathways({courses}:{courses:CatalogCourse[]}) {
  const [query,setQuery]=useState("")
  const [department,setDepartment]=useState("")
  const departments=useMemo(()=>[...new Set(courses.map(c=>c.department))].sort(),[courses])
  const matching=useMemo(()=>courses.filter(course=>
    (!department || course.department===department) &&
    [course.code,course.title,course.level,course.school,course.department,...course.sets.map(s=>s.title)]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ),[courses,department,query])
  if(!courses.length)return null
  return <section id="cbt-pathways" className="relative mt-14 scroll-mt-28 sm:mt-20" aria-labelledby="cbt-heading">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.17em] text-cyan-700 dark:text-cyan-300"><Zap size={15}/> Course pathways</p>
        <h2 id="cbt-heading" className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Your course. Your next milestone.</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
          Explore published course sets in the new CBT experience, with practice mode, timed exams and results after submission.
        </p>
      </div>
      <span className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-bold text-cyan-800 dark:border-cyan-400/20 dark:bg-cyan-400/10 dark:text-cyan-200">{courses.length} available courses</span>
    </div>
    <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-[minmax(0,1fr)_220px] sm:p-5">
      <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Search courses
        <span className="relative mt-2 block">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="E.g. BIO 101, Computing..."
            className="min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm font-normal normal-case text-slate-950 outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white"/>
        </span>
      </label>
      <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Department
        <select value={department} onChange={e=>setDepartment(e.target.value)}
          className="mt-2 min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal normal-case text-slate-950 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white">
          <option value="">All departments</option>
          {departments.map(name=><option key={name} value={name}>{name}</option>)}
        </select>
      </label>
    </div>
    {matching.length===0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-9 text-center dark:border-slate-700 dark:bg-slate-900/50">
      <p className="font-semibold">No course matches your search.</p><button onClick={()=>{setQuery("");setDepartment("")}} className="mt-3 min-h-11 rounded-lg border border-cyan-300 px-5 text-sm font-semibold text-cyan-800 dark:text-cyan-300">Clear filters</button>
    </div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {matching.map((course,index)=>{
        const total=course.sets.reduce((sum,set)=>sum+set.question_count,0)
        return <article key={course.id} className="study-course-card study-entrance group relative flex min-h-[290px] flex-col overflow-hidden rounded-[1.35rem] border border-slate-200 bg-white p-5 shadow-[0_14px_40px_-30px_rgba(8,42,57,.4)] dark:border-slate-800 dark:bg-slate-900 sm:p-6" style={{animationDelay:`${Math.min(index,6)*70}ms`}}>
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-500 via-sky-400 to-transparent"/>
          <div className="flex items-start justify-between gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-800 dark:bg-cyan-400/10 dark:text-cyan-300"><GraduationCap size={23}/></span>
            <span className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">{course.level}</span>
          </div>
          <p className="mt-5 text-xs font-extrabold uppercase tracking-[.12em] text-cyan-700 dark:text-cyan-300">{course.code}</p>
          <h3 className="mt-2 line-clamp-2 text-lg font-bold leading-snug tracking-tight text-slate-950 dark:text-white">{course.title}</h3>
          <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{course.department} · {course.school}</p>
          <div className="mt-auto">
            <div className="my-5 h-px bg-slate-100 dark:bg-slate-800"/>
            <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5"><Layers3 size={15} className="text-cyan-600"/>{course.sets.length} {course.sets.length===1?"set":"sets"}</span>
              <span className="inline-flex items-center gap-1.5"><BookOpen size={15} className="text-cyan-600"/>{total} questions</span>
              <span className="inline-flex items-center gap-1.5"><Clock3 size={15} className="text-cyan-600"/>Timed & practice</span>
            </div>
            <Link href={`/exam-practice/course/${course.id}`} className="flex min-h-12 items-center justify-between rounded-xl bg-[#082b3e] px-4 text-sm font-bold text-white transition hover:bg-cyan-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 dark:bg-cyan-400 dark:text-slate-950">
              Explore course sets <ChevronRight size={18} className="transition-transform group-hover:translate-x-1"/>
            </Link>
          </div>
        </article>
      })}
    </div>}
    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyan-200 bg-cyan-50/70 px-5 py-4 dark:border-cyan-500/20 dark:bg-cyan-500/5">
      <p className="text-xs font-medium text-cyan-900 dark:text-cyan-200">Prefer the classic exam view? All existing published practice sets are still listed below.</p>
      <a href="#exam-library" className="inline-flex min-h-10 items-center gap-1.5 text-xs font-bold text-cyan-800 hover:underline dark:text-cyan-300">Classic exam library <ArrowRight size={15}/></a>
    </div>
  </section>
}
