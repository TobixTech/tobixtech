import Link from "next/link"
import { ArrowRight, LockKeyhole, Snowflake } from "lucide-react"

const semesterLabels:Record<string,string>={
  first:"First semester",second:"Second semester",
  both:"Both semesters",unspecified:"Semester break",
}

/** Decorative frost that never blocks a card's accessible action links. */
export function FrozenExamOverlay(){
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] overflow-hidden rounded-[inherit]">
    <div className="freeze-glass absolute inset-0"/>
    <div className="freeze-sheen absolute inset-0"/>
    <div className="freeze-crystal absolute -right-12 -top-16 h-48 w-48 rounded-full"/>
    {[0,1,2,3,4,5,6].map(i=><Snowflake key={i} className="freeze-flake absolute h-4 w-4 text-sky-300/50"
      style={{left:`${9+i*13}%`,top:`${12+(i%3)*25}%`,animationDelay:`${i*-.72}s`}}/>)}
  </div>
}

export function FrozenExamBadge({semester}:{semester?:string}){
  return <span className="relative z-[2] inline-flex items-center gap-2 rounded-full border border-cyan-300/40 bg-[#07334a]/90 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[.07em] text-cyan-100 shadow-[0_0_20px_rgba(56,189,248,.18)]">
    <Snowflake size={15} className="freeze-spin text-sky-200"/>
    Frozen · {semesterLabels[semester||""]||"Semester break"}
  </span>
}

export function FrozenExamNotice({semester,detailsHref}:{semester?:string;detailsHref?:string}){
  return <section className="freeze-panel relative overflow-hidden rounded-[2rem] border border-cyan-200/30 bg-gradient-to-br from-[#071c32] via-[#0c2b44] to-[#052031] p-7 text-center text-white shadow-[0_24px_70px_-32px_rgba(14,116,144,.6)] sm:p-12">
    <FrozenExamOverlay/>
    <div className="relative z-[2] mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-sky-200/30 bg-sky-400/10 text-sky-200 shadow-[0_0_38px_rgba(103,232,249,.15)]">
      <Snowflake size={34} className="freeze-spin"/>
    </div>
    <p className="relative z-[2] mt-5 text-xs font-bold uppercase tracking-[.19em] text-cyan-200">Semester archive</p>
    <h2 className="relative z-[2] mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">This exam is frozen</h2>
    <p className="relative z-[2] mx-auto mt-4 max-w-xl text-sm leading-7 text-sky-100/80">
      {semesterLabels[semester||""]||"This semester"} practice is temporarily closed. The exam remains visible, but new attempts are locked until the administrator unfreezes it. Previous results stay available.
    </p>
    <div className="relative z-[2] mt-6 flex flex-wrap items-center justify-center gap-3">
      <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-300/20 bg-sky-400/10 px-4 text-xs font-bold text-sky-100"><LockKeyhole size={16}/> New attempts locked</span>
      <Link href="/exam-practice" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-5 text-xs font-extrabold text-[#053047] transition hover:bg-white">Browse available exams <ArrowRight size={16}/></Link>
      {detailsHref&&<Link href={detailsHref} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-200/30 px-4 text-xs font-semibold text-white hover:bg-white/10">Exam information</Link>}
    </div>
  </section>
}
