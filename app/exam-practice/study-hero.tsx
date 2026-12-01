"use client"

import Link from "next/link"
import { ArrowRight, BookOpenCheck, CheckCircle2, Clock3, Compass, GraduationCap, Layers3, Play, ShieldCheck, Sparkles, Target, Zap } from "lucide-react"
import type { PracticeExam } from "@/lib/exam-practice"
import "./study-motion.css"

type Props = {
  examCount: number
  questionCount: number
  subjectCount: number
  departmentCount: number
  featured: PracticeExam | null
  loading: boolean
}

export function StudyHero({examCount,questionCount,subjectCount,departmentCount,featured,loading}:Props) {
  const number=(n:number)=>loading?"···":n.toLocaleString()
  return <div className="study-stage relative isolate overflow-hidden rounded-[1.6rem] bg-[#061a29] text-white shadow-[0_30px_90px_-45px_rgba(2,23,38,.85)] sm:rounded-[2.3rem]">
    <div aria-hidden="true" className="study-noise pointer-events-none absolute inset-0 opacity-[.12]" />
    <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-56 h-[38rem] w-[38rem] rounded-full bg-cyan-400/[.12] blur-[100px]" />
    <div aria-hidden="true" className="pointer-events-none absolute -bottom-56 left-[25%] h-[30rem] w-[30rem] rounded-full bg-sky-500/[.11] blur-[100px]" />
    <div aria-hidden="true" className="study-orbit pointer-events-none absolute -right-32 top-0 hidden h-[37rem] w-[37rem] rounded-full border border-cyan-200/[.1] lg:block" />
    <div aria-hidden="true" className="study-orbit study-orbit-delay pointer-events-none absolute -right-20 top-14 hidden h-[29rem] w-[29rem] rounded-full border border-cyan-200/[.1] lg:block" />

    <div className="relative grid gap-12 px-6 pb-10 pt-10 sm:px-10 sm:pb-12 sm:pt-14 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,.88fr)] lg:items-center lg:gap-8 lg:px-14 lg:pb-16 lg:pt-16">
      <div className="study-reveal relative z-10 max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/[.09] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[.15em] text-cyan-200">
          <span className="study-live-dot h-2 w-2 rounded-full bg-cyan-300" />
          The TobixFuoye study experience
        </div>
        <h1 className="mt-7 max-w-[14ch] text-[clamp(2.65rem,5vw,4.9rem)] font-semibold leading-[1.07] tracking-[-.055em]">
          Study with <span className="study-gradient-text">purpose.</span><br />
          Walk in <span className="text-white/85">prepared.</span>
        </h1>
        <p className="mt-6 max-w-lg text-[15px] leading-7 text-slate-300 sm:text-[17px]">
          Browse free <strong className="text-white">FUOYE 100 level CBT past questions and answers</strong>.
          Prepare for first- and second-semester exams at Federal University Oye-Ekiti with available timed practice sets and review your answers after submission.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#exam-library" className="study-primary-cta inline-flex min-h-12 items-center gap-2.5 rounded-xl bg-cyan-300 px-5 text-sm font-extrabold text-[#06202d] shadow-[0_14px_30px_-14px_rgba(103,232,249,.6)] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            Explore practice exams <ArrowRight size={17}/>
          </a>
          <Link href="/exam-practice/attempts" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/[.06] px-5 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/[.1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <Play size={16}/> My study progress
          </Link>
        </div>
        <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-medium text-slate-300/85">
          <span className="inline-flex items-center gap-2"><ShieldCheck size={16} className="text-cyan-300"/> Practice at your pace</span>
          <span className="inline-flex items-center gap-2"><Target size={16} className="text-cyan-300"/> Timed test experience</span>
          <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-cyan-300"/> Review and improve</span>
        </div>
      </div>

      <div className="study-reveal study-reveal-late relative mx-auto w-full max-w-[460px]">
        <div aria-hidden="true" className="absolute -inset-3 rounded-[2rem] border border-white/[.07] sm:-inset-5" />
        <div className="study-dashboard relative overflow-hidden rounded-[1.55rem] border border-cyan-200/[.17] bg-[#0c2b3b]/90 p-5 shadow-[0_24px_80px_-24px_rgba(0,0,0,.52)] backdrop-blur-xl sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-300 text-[#04202d]"><GraduationCap size={23}/></div>
              <div>
                <p className="text-sm font-bold">Your study dashboard</p>
                <p className="mt-1 text-[11px] text-slate-300">Built around available questions</p>
              </div>
            </div>
            <span className="rounded-full border border-emerald-300/25 bg-emerald-300/[.1] px-2.5 py-1 text-[10px] font-bold text-emerald-200">AVAILABLE NOW</span>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-2.5">
            {[
              {label:"EXAM SETS",value:number(examCount)},
              {label:"QUESTIONS",value:number(questionCount)},
              {label:"SUBJECTS",value:number(subjectCount)},
            ].map((item,i)=><div key={item.label} className="study-stat rounded-xl border border-white/[.07] bg-white/[.055] px-3 py-4" style={{animationDelay:`${300+i*95}ms`}}>
              <p className="text-xl font-bold tracking-tight tabular-nums text-white sm:text-2xl">{item.value}</p>
              <p className="mt-1.5 text-[9px] font-bold tracking-[.12em] text-cyan-100/60">{item.label}</p>
            </div>)}
          </div>
          <div className="mt-5 rounded-xl border border-white/10 bg-[#082332] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.14em] text-cyan-200"><Zap size={15}/> Ready when you are</p>
              <span className="text-[11px] text-slate-400">{number(departmentCount)} departments</span>
            </div>
            {featured ? <>
              <p className="mt-3 line-clamp-2 text-base font-semibold leading-6">{featured.title}</p>
              <p className="mt-1 truncate text-xs text-slate-300">{featured.subject} · {featured.level}</p>
              <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1.5"><Layers3 size={13} className="text-cyan-300"/>{featured.total_questions} questions</span>
                <span className="inline-flex items-center gap-1.5"><Clock3 size={13} className="text-cyan-300"/>{featured.duration_minutes} min</span>
              </div>
              <Link href={`/exam-practice/${featured.id}`} className="mt-4 flex min-h-11 items-center justify-between rounded-lg bg-white/[.11] px-4 text-xs font-bold text-white transition hover:bg-white/[.18]">
                Preview this exam <ArrowRight size={15}/>
              </Link>
            </> : <>
              <p className="mt-3 text-base font-semibold">Choose the course you want to master.</p>
              <p className="mt-2 text-xs leading-6 text-slate-300">Published exams will appear in your library below.</p>
            </>}
          </div>
          <div className="mt-5 flex items-center justify-between gap-3 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-2"><span className="study-live-dot h-2 w-2 rounded-full bg-emerald-300"/> Browse your real course library</span>
            <Compass size={16} className="text-cyan-300"/>
          </div>
        </div>
        <div aria-hidden="true" className="study-floating-token absolute -right-2 -top-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-100/30 bg-cyan-300 text-[#061a29] shadow-xl sm:-right-5"><BookOpenCheck size={23}/></div>
        <div aria-hidden="true" className="study-floating-token study-floating-token-delayed absolute -bottom-5 -left-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-[#16445a] text-cyan-200 shadow-xl sm:-left-5"><Sparkles size={20}/></div>
      </div>
    </div>
    <div className="relative grid grid-cols-3 gap-px border-t border-white/[.1] bg-white/[.08] sm:grid-cols-3">
      {[{n:"01",title:"Find your course",desc:"Filter by school & level"},{n:"02",title:"Take your test",desc:"Practise at your pace"},{n:"03",title:"Learn what sticks",desc:"Review your answers"}].map(item=>
        <a key={item.n} href="#exam-library" className="group flex min-w-0 items-start gap-3 bg-[#071e2c] px-3 py-4 transition hover:bg-[#103147] sm:px-7 sm:py-5">
          <span className="pt-0.5 text-xs font-extrabold text-cyan-300">{item.n}</span>
          <span className="min-w-0"><strong className="block text-[11px] leading-4 text-white sm:text-sm">{item.title}</strong><span className="mt-1 hidden text-[11px] text-slate-400 sm:block">{item.desc}</span></span>
        </a>
      )}
    </div>
  </div>
}
