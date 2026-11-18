import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, BookOpenCheck, Clock3, GraduationCap, Layers3, LockKeyhole, Snowflake } from "lucide-react"
import { listPublishedExams } from "@/lib/exam-practice"
import { FrozenExamNotice } from "@/components/study/frozen-exam"
import "../../study-motion.css"

const SITE="https://tobixfuoye.com.ng"
type Props={params:Promise<{id:string}>}
export const dynamic="force-dynamic"
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
async function load(id:string){
  if(!uuid.test(id))return null
  const exams=await listPublishedExams()
  return exams.find(exam=>exam.id===id)??null
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {id}=await params
  const exam=await load(id)
  if(!exam)return {title:"Exam unavailable | TobixFuoye",robots:{index:false,follow:false}}
  const title=`${exam.title} | ${exam.subject} CBT Practice | TobixFuoye`
  const description=`Prepare for ${exam.subject} at ${exam.school}. ${exam.total_questions} CBT practice questions, ${exam.duration_minutes}-minute session. ${exam.is_frozen?"This semester exam is currently frozen.":"Start a live practice test."}`
  const url=`${SITE}/exam-practice/exams/${id}`
  return {title,description,alternates:{canonical:url},
    openGraph:{title,description,url,type:"website"},twitter:{card:"summary",title,description},
    robots:{index:true,follow:true}}
}
export default async function ClassicExamInformationPage({params}:Props){
  const {id}=await params
  const exam=await load(id)
  if(!exam)notFound()
  const url=`${SITE}/exam-practice/exams/${id}`
  const schema={
    "@context":"https://schema.org","@type":"WebPage",
    name:`${exam.title} CBT practice information`,
    description:exam.description||`${exam.subject} practice for ${exam.department}`,
    url,
    about:{"@type":"LearningResource",name:exam.subject,
      educationalLevel:exam.level,learningResourceType:"Practice test",
      provider:{"@type":"Organization",name:"TobixFuoye Hub",url:SITE}},
    breadcrumb:{"@type":"BreadcrumbList",itemListElement:[
      {"@type":"ListItem",position:1,name:"TobixFuoye Study",item:`${SITE}/exam-practice`},
      {"@type":"ListItem",position:2,name:exam.title,item:url},
    ]},
  }
  return <main className="min-h-screen bg-[#f5f8fb] px-4 pb-28 pt-28 text-slate-950 dark:bg-[#07101d] dark:text-white sm:px-6 lg:pt-36">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
    <div className="mx-auto max-w-4xl">
      <Link href="/exam-practice" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-cyan-800 dark:text-cyan-300"><ArrowLeft size={16}/> All practice exams</Link>
      <header className="relative mt-4 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#06182b] to-[#06334b] p-7 text-white sm:p-11">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl"/>
        <div className="relative">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.15em] text-cyan-200"><GraduationCap size={17}/>{exam.school}</p>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">{exam.title}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300">{exam.description||`${exam.subject} CBT revision and practice for ${exam.department} students.`}</p>
          <p className="mt-4 text-sm font-semibold text-cyan-200">{exam.department} · {exam.level}</p>
        </div>
      </header>
      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Exam details">
        {[{label:"Subject",value:exam.subject,icon:BookOpenCheck},
          {label:"Questions",value:String(exam.total_questions),icon:Layers3},
          {label:"Duration",value:`${exam.duration_minutes} minutes`,icon:Clock3}]
          .map(info=>{const Icon=info.icon;return <div key={info.label} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <Icon size={21} className="text-cyan-700 dark:text-cyan-300"/>
            <p className="mt-3 text-sm font-bold">{info.value}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{info.label}</p>
          </div>})}
      </section>
      {exam.is_frozen?<div className="mt-7"><FrozenExamNotice semester={exam.semester}/></div>
        :<section className="mt-7 rounded-2xl border border-cyan-200 bg-cyan-50 p-7 dark:border-cyan-400/20 dark:bg-[#11283c]">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-cyan-800 dark:text-cyan-200"><BookOpenCheck size={16}/> Available to practise</p>
          <h2 className="mt-3 text-xl font-extrabold">Ready to test your knowledge?</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">Your practice attempt uses a timer and records your answers. Results are displayed after submission. Answer keys aren't published on this information page.</p>
          <Link href={`/exam-practice/${exam.id}`} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white hover:bg-cyan-700">
            Start practice <ArrowRight size={17}/>
          </Link>
        </section>}
      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 text-sm leading-7 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <p className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">{exam.is_frozen?<Snowflake size={17}/>:<LockKeyhole size={17}/>} How semester availability works</p>
        <p className="mt-2">Published question sets remain listed for discovery. The administrator may temporarily freeze first- or second-semester exams; frozen sets cannot start new attempts, but existing completed results remain accessible from student history.</p>
      </div>
    </div>
  </main>
}
