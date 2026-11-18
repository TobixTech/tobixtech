import Link from "next/link"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, BookOpenCheck, CheckCircle2, Clock3, GraduationCap, Layers3, ShieldCheck, Sparkles, Target } from "lucide-react"
import { loadCbtCatalog } from "@/lib/cbt/catalog"
import { FrozenExamBadge, FrozenExamOverlay } from "@/components/study/frozen-exam"
import "../../study-motion.css"

type Props={params:Promise<{courseId:string}>}
export const dynamic="force-dynamic"
const SITE="https://tobixfuoye.com.ng"
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {courseId}=await params
  const {courses}=await loadCbtCatalog()
  const course=courses.find(c=>c.id===courseId)
  if(!course)return {robots:{index:false,follow:false}}
  const title=`${course.code}: ${course.title} CBT Practice Sets | TobixFuoye`
  const description=`Prepare for ${course.code} ${course.title} at ${course.school}. Browse published practice sets and check which semester exams are currently available.`
  const url=`${SITE}/exam-practice/course/${course.id}`
  return {title,description,alternates:{canonical:url},openGraph:{title,description,url,type:"website"},
    robots:{index:true,follow:true}}
}
export default async function CourseSetsPage({params}:Props){
  const {courseId}=await params
  const {courses}=await loadCbtCatalog()
  const course=courses.find(item=>item.id===courseId)
  if(!course)notFound()
  const questionCount=course.sets.reduce((sum,set)=>sum+set.question_count,0)
  const schema={
    "@context":"https://schema.org","@type":"CollectionPage",
    name:`${course.code}: ${course.title} CBT practice`,
    url:`${SITE}/exam-practice/course/${course.id}`,
    description:`Published ${course.code} CBT practice sets for ${course.school} students`,
    mainEntity:{"@type":"ItemList",itemListElement:course.sets.map((set,i)=>({
      "@type":"ListItem",position:i+1,name:set.title,
      url:`${SITE}/exam-practice/${set.legacy?"exams":"sets"}/${set.id}`,
    }))},
  }
  return <main className="relative min-h-screen overflow-hidden bg-[#f5f7f9] px-4 pb-32 pt-8 text-slate-950 dark:bg-[#080e16] dark:text-white lg:pt-28 sm:px-6">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
    <div aria-hidden="true" className="pointer-events-none absolute left-[-10%] top-0 h-[35rem] w-[35rem] rounded-full bg-cyan-400/[.07] blur-[100px]"/>
    <div className="relative mx-auto max-w-5xl">
      <Link href="/exam-practice#cbt-pathways" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-800 hover:underline dark:text-cyan-300"><ArrowLeft size={17}/> All study courses</Link>
      <header className="study-stage relative mt-4 overflow-hidden rounded-[2rem] bg-[#061a29] px-6 py-9 text-white sm:px-10 sm:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-36 h-96 w-96 rounded-full border border-cyan-300/15"/>
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-cyan-400/[.12] blur-3xl"/>
        <div className="study-reveal relative z-10 max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/[.1] px-3 py-1.5 text-xs font-bold text-cyan-200"><GraduationCap size={16}/> {course.level} · {course.code}</p>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">{course.title}</h1>
          <p className="mt-3 text-sm leading-7 text-slate-300">{course.department} · {course.school}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <span className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[.06] px-3 py-2 text-xs font-semibold"><Layers3 size={16} className="text-cyan-300"/>{course.sets.length} published {course.sets.length===1?"set":"sets"}</span>
            <span className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[.06] px-3 py-2 text-xs font-semibold"><BookOpenCheck size={16} className="text-cyan-300"/>{questionCount} questions</span>
          </div>
        </div>
      </header>

      <section className="mt-10" aria-labelledby="sets-heading">
        <div className="mb-5">
          <p className="text-xs font-extrabold uppercase tracking-[.15em] text-cyan-700 dark:text-cyan-300">Choose your session</p>
          <h2 id="sets-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Published question sets</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Pick a set, choose your mode, then focus on the questions. Your new CBT attempts are linked to your account.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {course.sets.map((set,index)=><article key={set.id} className={`study-course-card study-entrance group relative flex min-h-[275px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_14px_40px_-30px_rgba(8,42,57,.4)] dark:border-slate-800 dark:bg-slate-900 ${set.is_frozen?"freeze-card":""}`} style={{animationDelay:`${index*80}ms`}}>
            {set.is_frozen && <FrozenExamOverlay/>}
            <div className="relative z-[2] flex items-start justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300"><Target size={22}/></span>
              <span className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-[11px] font-bold capitalize text-cyan-800 dark:border-cyan-400/20 dark:bg-cyan-400/10 dark:text-cyan-300">{set.legacy?"Classic exam":set.exam_type.replace("_"," ")}</span>
            </div>
            {set.is_frozen&&<div className="relative z-[2] mt-3"><FrozenExamBadge semester={set.semester}/></div>}
            <h3 className="relative z-[2] mt-5 text-lg font-bold">{set.title}</h3>
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{set.description||"Build your exam confidence with this published question set."}</p>
            <div className="relative z-[2] mt-auto">
              <div className="my-5 h-px bg-slate-100 dark:bg-slate-800"/>
              <div className="mb-4 flex flex-wrap gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={15} className="text-cyan-600"/>{set.question_count} questions</span>
                <span className="inline-flex items-center gap-1.5"><Clock3 size={15} className="text-cyan-600"/>{set.duration_minutes} min timed session</span>
              </div>
              <Link href={set.is_frozen?`/exam-practice/${set.legacy?"exams":"sets"}/${set.id}`:(set.legacy?`/exam-practice/${set.id}`:`/exam-practice/start/${set.id}`)}
                className={`flex min-h-12 items-center justify-between rounded-xl px-4 text-sm font-bold transition ${set.is_frozen?"border border-sky-300/30 bg-[#0c3851] text-sky-100 hover:bg-[#164c65]":"bg-[#082b3e] text-white hover:bg-cyan-800 dark:bg-cyan-400 dark:text-slate-950"}`}>
                {set.is_frozen?"Frozen · Exam details":set.legacy?"Open classic exam":"Choose your practice mode"}<ArrowRight size={18} className="transition-transform group-hover:translate-x-1"/>
              </Link>
              <Link href={`/exam-practice/${set.legacy?"exams":"sets"}/${set.id}`}
                className="mt-3 inline-block text-xs font-semibold text-cyan-700 underline underline-offset-4 dark:text-cyan-300">Exam information and availability</Link>
            </div>
          </article>)}
        </div>
      </section>
      <div className="mt-8 grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300"><ShieldCheck size={23}/></div>
        <div><p className="text-sm font-bold">A focused environment, built for learning.</p><p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-400">In the new CBT experience, answers stay private during timed exams. Review becomes available after submission.</p></div>
      </div>
    </div>
  </main>
}
