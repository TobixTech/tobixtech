"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight, BookOpen, Clock3, GraduationCap, Search, ShieldCheck, Snowflake } from "lucide-react"
import type { AcademicOffering } from "@/lib/academic-journey"

export function DepartmentAcademicJourney({
  offerings,configured,
}: { offerings:AcademicOffering[];configured:boolean }) {
  const levels = useMemo(()=>[...new Set(offerings.map(course=>course.level))].sort((a,b)=>a-b),[offerings])
  const [level,setLevel] = useState<number | null>(null)
  const [semester,setSemester] = useState<"first"|"second">("first")
  const [query,setQuery] = useState("")
  const selectedLevel = level !== null && levels.includes(level) ? level : (levels[0]??100)
  const displayed = useMemo(()=>offerings.filter(item =>
    item.level===selectedLevel && item.semester===semester &&
    (item.code+" "+item.title).toLowerCase().includes(query.trim().toLowerCase())
  ),[offerings,selectedLevel,semester,query])
  const available = displayed.filter(item=>item.sets.some(set=>!set.isFrozen)).length

  return (
    <section id="department-curriculum" className="scroll-mt-24 border-y border-white/5 bg-[#0b1422] px-4 py-12 md:px-12 lg:px-24" aria-labelledby="curriculum-heading">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.17em] text-cyan-300">Your academic journey</p>
            <h2 id="curriculum-heading" className="mt-2 text-2xl font-bold sm:text-3xl">Courses & exam practice</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">Select a level and semester to explore listed courses. Open a practice set directly where questions are available.</p>
          </div>
          <Link href="/exam-practice" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-cyan-300 transition hover:border-cyan-300/50">Full exam library <ArrowRight size={16}/></Link>
        </div>
        {!configured ? (
          <div role="status" className="mt-7 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-6 text-sm leading-7 text-amber-100">
            The academic curriculum is being connected. Existing admission information and the exam library are still available. No unverified courses are being presented as official.
          </div>
        ) : !offerings.length ? (
          <div className="mt-7 rounded-2xl border border-white/10 bg-white/5 p-6 text-sm leading-7 text-slate-300">
            This department's course list is awaiting verification and publication. Browse currently available tests in the <Link href="/exam-practice" className="font-bold text-cyan-300 underline">practice library</Link>.
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-[1fr_1fr_1.4fr]">
              <label className="text-xs font-bold uppercase tracking-wide text-slate-400">Level
                <select value={selectedLevel} onChange={e=>setLevel(Number(e.target.value))}
                  className="mt-2 h-12 w-full rounded-xl border border-white/15 bg-[#101d2d] px-4 text-sm text-white focus-visible:outline-2 focus-visible:outline-cyan-400">
                  {levels.map(value=><option key={value} value={value}>{value} Level</option>)}
                </select>
              </label>
              <label className="text-xs font-bold uppercase tracking-wide text-slate-400">Semester
                <select value={semester} onChange={e=>setSemester(e.target.value as "first"|"second")}
                  className="mt-2 h-12 w-full rounded-xl border border-white/15 bg-[#101d2d] px-4 text-sm text-white focus-visible:outline-2 focus-visible:outline-cyan-400">
                  <option value="first">First semester</option><option value="second">Second semester</option>
                </select>
              </label>
              <label className="text-xs font-bold uppercase tracking-wide text-slate-400">Find course
                <span className="relative mt-2 block"><Search size={17} className="pointer-events-none absolute left-4 top-4 text-slate-500"/>
                  <input type="search" value={query} onChange={e=>setQuery(e.target.value)}
                    placeholder="Course code or title"
                    className="h-12 w-full rounded-xl border border-white/15 bg-[#101d2d] pl-11 pr-4 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-cyan-400"/>
                </span>
              </label>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
              <span>{displayed.length} course{displayed.length===1?"":"s"} in this selection</span>
              <span>{available} with open practice sets</span>
            </div>
            <div className="mt-5 grid gap-4">
              {displayed.map(course=>(
                <article key={course.id} className="rounded-2xl border border-white/10 bg-[#101d2d] p-5 transition hover:border-cyan-400/30 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-300"><BookOpen size={21}/></span>
                      <div><p className="text-xs font-bold uppercase tracking-widest text-cyan-300">{course.code}</p><h3 className="mt-1 text-lg font-bold text-white">{course.title}</h3>
                        <p className="mt-1 text-xs text-slate-400">{course.units===null?"Units not verified":course.units+" units"} · {course.courseType}</p>
                      </div>
                    </div>
                    <span className={course.verificationStatus==="verified"?"rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300":"rounded-full bg-amber-400/10 px-3 py-1 text-xs text-amber-200"}>
                      {course.verificationStatus==="verified"?"Curriculum verified":"Curriculum unverified"}
                    </span>
                  </div>
                  {Boolean(course.topics?.length) && (
                    <details className="mt-4 rounded-xl border border-white/10 bg-white/[.025] p-3">
                      <summary className="cursor-pointer text-sm font-semibold text-cyan-200">Explore {course.topics!.length} practice topic{course.topics!.length===1?"":"s"}</summary>
                      <ul className="mt-3 grid gap-2 text-xs text-slate-300 sm:grid-cols-2">
                        {course.topics!.map((topic,index)=><li key={index} className="rounded-lg bg-white/5 px-3 py-2">{topic}</li>)}
                      </ul>
                      <p className="mt-3 text-xs text-amber-200/80">Topics extracted from existing practice questions, not a verified university course outline.</p>
                    </details>
                  )}
                  {course.sets.length>0 ? (
                    <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{course.sets.length} practice set{course.sets.length===1?"":"s"}</p>
                      {course.sets.map(set=>(
                        <div key={set.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/[.045] p-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white">{set.title}</p>
                            <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400"><span className="inline-flex items-center gap-1"><GraduationCap size={13}/>{set.questionCount} questions</span><span className="inline-flex items-center gap-1"><Clock3 size={13}/>{set.durationMinutes} min</span></p>
                          </div>
                          {set.isFrozen?<span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-200"><Snowflake size={14}/> Frozen</span>:
                            <Link href={set.legacy ? `/exam-practice/${set.id}` : `/exam-practice/start/${set.id}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-cyan-300 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-200">Start practice <ArrowRight size={14}/></Link>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 border-t border-white/10 pt-4 text-sm text-slate-400">Practice questions have not been published for this course yet.</p>
                  )}
                  {course.sourceUrl && <a href={course.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-cyan-300 underline-offset-4 hover:underline"><ShieldCheck size={14}/> View curriculum source</a>}
                </article>
              ))}
              {!displayed.length && <div className="rounded-xl border border-dashed border-white/20 p-8 text-center text-sm text-slate-400">No courses match this level, semester and search. Try another selection.</div>}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
