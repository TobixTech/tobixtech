"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { ArrowRight, BookOpen, Search, SlidersHorizontal } from "lucide-react"
import type { Catalog } from "@/lib/cbt/catalog"

export default function StudyCatalog({catalog}:{catalog:Catalog}) {
  const [query,setQuery]=useState("")
  const [school,setSchool]=useState("")
  const [department,setDepartment]=useState("")
  const [level,setLevel]=useState("")
  const schools=useMemo(()=>[...new Set(catalog.courses.map(c=>c.school))].sort(),[catalog])
  const departments=useMemo(()=>[...new Set(catalog.courses.filter(c=>!school||c.school===school).map(c=>c.department))].sort(),[catalog,school])
  const levels=useMemo(()=>[...new Set(catalog.courses.filter(c=>(!school||c.school===school)&&(!department||c.department===department)).map(c=>c.level))].sort(),[catalog,school,department])
  const courses=useMemo(()=>catalog.courses.filter(c=>
    (!school||c.school===school)&&(!department||c.department===department)&&(!level||c.level===level)&&
    [c.title,c.code,c.school,c.department,...c.sets.map(s=>s.title)].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ),[catalog,school,department,level,query])
  const sets=courses.reduce((sum,c)=>sum+c.sets.length,0)
  const clear=()=>{setQuery("");setSchool("");setDepartment("");setLevel("")}

  return <main className="min-h-screen bg-slate-50 px-4 pb-28 pt-8 text-slate-900 lg:pt-28 sm:px-6">
    <div className="mx-auto max-w-6xl">
      <header className="rounded-2xl border border-slate-200 bg-white px-6 py-8 sm:px-9 sm:py-10">
        <div className="flex items-center gap-2 text-sm font-semibold text-cyan-800"><BookOpen size={19}/> TobixFuoye Study</div>
        <h1 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Study smarter, one course at a time.</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
          Find your school, department, level and course. Choose an available question set to practise or take a timed CBT.
        </p>
        <a href="#courses" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 font-semibold text-white">
          Explore courses <ArrowRight size={17}/>
        </a>
      </header>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link href="/exam-practice/attempts" className="flex min-h-14 items-center justify-between rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-cyan-900">
          My CBT attempts <ArrowRight size={17}/>
        </Link>
        <Link href="/exam-practice/bookmarks" className="flex min-h-14 items-center justify-between rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-cyan-900">
          Saved questions <ArrowRight size={17}/>
        </Link>
      </div>

      <section id="courses" className="scroll-mt-28 pt-9">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Course library</h2>
            <p className="mt-1 text-sm text-slate-600">Only published question sets appear here.</p>
          </div>
          <span className="text-sm text-slate-600" aria-live="polite">{courses.length} courses · {sets} sets</span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><SlidersHorizontal size={17}/> Find your course</div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-sm font-medium">Search
              <div className="relative mt-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Code, subject, topic"
                  className="min-h-12 w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm outline-offset-2 focus:border-cyan-700"/>
              </div>
            </label>
            <label className="block text-sm font-medium">School
              <select value={school} onChange={e=>{setSchool(e.target.value);setDepartment("");setLevel("")}}
                className="mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
                <option value="">All schools</option>{schools.map(s=><option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">Department
              <select value={department} onChange={e=>{setDepartment(e.target.value);setLevel("")}}
                className="mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
                <option value="">All departments</option>{departments.map(d=><option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">Level
              <select value={level} onChange={e=>setLevel(e.target.value)}
                className="mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
                <option value="">All levels</option>{levels.map(l=><option key={l} value={l}>{l}</option>)}
              </select>
            </label>
          </div>
          {(query||school||department||level) && <button className="mt-3 min-h-11 text-sm font-semibold text-cyan-800 underline" onClick={clear}>Clear filters</button>}
        </div>

        {!courses.length && <div className="mt-5 rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="font-semibold">No matching courses yet</p>
          <p className="mt-2 text-sm text-slate-600">Try another department or clear your filters. New question sets will appear when published.</p>
          <button onClick={clear} className="mt-4 min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-medium">Show all courses</button>
        </div>}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map(course=>{
            const count=course.sets.reduce((total,s)=>total+s.question_count,0)
            return <article key={course.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-cyan-800">{course.level} · {course.code}</p>
              <h3 className="mt-2 text-lg font-bold">{course.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{course.department}</p>
              <p className="mt-1 text-xs text-slate-500">{course.school}</p>
              <p className="mt-5 text-sm text-slate-600">{course.sets.length} {course.sets.length===1?"set":"sets"} · {count} questions</p>
              <Link href={course.sets.some(s=>s.legacy)?`/exam-practice/course/${course.id}?source=legacy`:`/exam-practice/course/${course.id}`}
                className="mt-auto flex min-h-12 items-center justify-between rounded-lg bg-cyan-800 px-4 font-semibold text-white">
                View question sets <ArrowRight size={17}/>
              </Link>
            </article>
          })}
        </div>
      </section>
      <aside className="mt-8 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
        Looking for notes or PDFs? <Link href="/study-resources" className="font-semibold text-cyan-800 underline">Browse study resources</Link>.
      </aside>
    </div>
  </main>
}
