import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, BookOpenCheck, Clock3, GraduationCap, Layers3 } from "lucide-react"
import { loadCbtCatalog } from "@/lib/cbt/catalog"
import { FrozenExamNotice } from "@/components/study/frozen-exam"
import "../../study-motion.css"

const SITE="https://tobixfuoye.com.ng"
type Props={params:Promise<{id:string}>}
export const dynamic="force-dynamic"
async function load(id:string){
  const {courses}=await loadCbtCatalog()
  for(const course of courses){
    const set=course.sets.find(s=>s.id===id && !s.legacy && s.question_count>0)
    if(set)return {course,set}
  }
  return null
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {id}=await params
  const found=await load(id)
  if(!found)return {title:"Practice set not available",robots:{index:false,follow:false}}
  const {course,set}=found
  const title=`${course.code}: ${set.title} CBT | TobixFuoye`
  const description=`${set.question_count} ${course.code} CBT practice questions for ${course.school}. ${set.duration_minutes} minutes. ${set.is_frozen?"Frozen during this semester.":"Available to start."}`
  const url=`${SITE}/exam-practice/sets/${id}`
  return {title,description,alternates:{canonical:url},openGraph:{title,description,url,type:"website"},
    twitter:{card:"summary",title,description},robots:{index:true,follow:true}}
}
export default async function CbtSetInformationPage({params}:Props){
  const {id}=await params
  const found=await load(id)
  if(!found)notFound()
  const {course,set}=found
  const url=`${SITE}/exam-practice/sets/${id}`
  const schema={"@context":"https://schema.org","@type":"WebPage",
    name:`${course.code}: ${set.title}`,url,
    description:set.description||`${course.title} CBT practice questions`,
    about:{"@type":"LearningResource",name:course.title,educationalLevel:course.level,
      learningResourceType:"Practice test",provider:{"@type":"Organization",name:"TobixFuoye Hub",url:SITE}},
    breadcrumb:{"@type":"BreadcrumbList",itemListElement:[
      {"@type":"ListItem",position:1,name:"Study",item:`${SITE}/exam-practice`},
      {"@type":"ListItem",position:2,name:course.title,item:`${SITE}/exam-practice/course/${course.id}`},
      {"@type":"ListItem",position:3,name:set.title,item:url},
    ]},
  }
  return <main className="min-h-screen bg-[#f5f8fb] px-4 pb-28 pt-28 text-slate-950 dark:bg-[#07101d] dark:text-white sm:px-6 lg:pt-36">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
    <div className="mx-auto max-w-4xl">
      <Link href={`/exam-practice/course/${course.id}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-cyan-800 dark:text-cyan-300"><ArrowLeft size={16}/> Back to {course.code}</Link>
      <header className="relative mt-4 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#06182b] to-[#06334b] p-7 text-white sm:p-11">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl"/>
        <div className="relative">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-cyan-200"><GraduationCap size={17}/>{course.school} · {course.level}</p>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">{set.title}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300">{set.description||`${course.title} CBT revision and practice.`}</p>
          <p className="mt-4 text-sm font-semibold text-cyan-200">{course.department} · {course.code}</p>
        </div>
      </header>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[{label:"Course",value:course.code,icon:BookOpenCheck},
          {label:"Questions",value:String(set.question_count),icon:Layers3},
          {label:"Duration",value:`${set.duration_minutes} minutes`,icon:Clock3}].map(info=>{
          const Icon=info.icon;return <div key={info.label} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <Icon size={21} className="text-cyan-700 dark:text-cyan-300"/>
            <p className="mt-3 text-sm font-bold">{info.value}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{info.label}</p>
          </div>})}
      </div>
      {set.is_frozen?<div className="mt-7"><FrozenExamNotice semester={set.semester}/></div>
        :<section className="mt-7 rounded-2xl border border-cyan-200 bg-cyan-50 p-7 dark:border-cyan-400/20 dark:bg-[#11283c]">
          <h2 className="text-xl font-bold">This set is open for practice</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">Choose exam or practice mode and build your skills. The actual questions and answer keys are not exposed for search engines.</p>
          <Link href={`/exam-practice/start/${set.id}`} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white hover:bg-cyan-700">Choose your practice mode <ArrowRight size={17}/></Link>
        </section>}
    </div>
  </main>
}
