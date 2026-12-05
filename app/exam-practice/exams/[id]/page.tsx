import type { Metadata } from "next"
import Link from "next/link"
import { ExamShareButton } from "@/components/exam-share-button"
import { examReading } from "@/lib/cbt/exam-reading"
import { loadManagedExamGuide } from "@/lib/cbt/published-study-pairs"
import { notFound } from "next/navigation"
import { createServiceClient } from "@/lib/supabase/service"
import { Snowflake, BookOpen, Clock3, ArrowRight } from "lucide-react"

export const dynamic = "force-dynamic"

type Props = { params: Promise<{ id: string }> }
const BASE = "https://tobixfuoye.com.ng"
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

async function getExam(id: string) {
  if (!UUID.test(id)) return null
  const db = createServiceClient()
  const { data } = await db.from("practice_exams")
    .select("id,title,description,subject,course_code,school,department,level,semester,duration_minutes,total_questions,published,is_frozen")
    .eq("id",id).eq("published",true).maybeSingle()
  if (data) return { ...data, cbt: false }
  const { data: set } = await db.from("cbt_exam_sets")
    .select("id,title,description,duration_minutes,semester,is_frozen,publish_status,cbt_courses(code,title,level,cbt_departments(name,cbt_schools(name)))")
    .eq("id",id).eq("publish_status","published").maybeSingle()
  if (!set) return null
  // The new CBT catalog is optional during migration; never expose questions or answer keys.
  const course = Array.isArray(set.cbt_courses) ? set.cbt_courses[0] : set.cbt_courses
  const department = course && (Array.isArray(course.cbt_departments) ? course.cbt_departments[0] : course.cbt_departments)
  const school = department && (Array.isArray(department.cbt_schools) ? department.cbt_schools[0] : department.cbt_schools)
  return { id:set.id,title:set.title,description:set.description,subject:course?.title??"CBT",
    course_code:course?.code??"",school:school?.name??"TobixFuoye",department:department?.name??"Students",
    level:course?.level??"University",semester:set.semester,duration_minutes:set.duration_minutes,
    total_questions:null,published:true,is_frozen:set.is_frozen,cbt:true }
}

export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {id}=await params
  const exam=await getExam(id)
  if(!exam) return {title:"Exam unavailable",robots:{index:false,follow:false}}
  const title=`${exam.course_code ? exam.course_code+" " : ""}${exam.title} CBT Practice | TobixFuoye`
  const description=(exam.description || `Practice ${exam.subject} for ${exam.school}. Timed CBT preparation for ${exam.level} ${exam.department} students.`).slice(0,160)
  const url=`${BASE}/exam-practice/exams/${id}`
  return { title,description,alternates:{canonical:url},openGraph:{title,description,url,type:"website",siteName:"TobixFuoye"},
    twitter:{card:"summary",title,description},robots:{index:true,follow:true} }
}

export default async function PublicExamPage({params}:Props) {
  const {id}=await params
  const exam=await getExam(id)
  if(!exam)notFound()
  const managedGuide = await loadManagedExamGuide(id)
  const guideLinks = [...new Set(managedGuide.registered ? (managedGuide.path ? [managedGuide.path] : []) : examReading[id] ?? [])].filter((path) => /^\/study-resources\/guides\/[a-z0-9-]+$/.test(path))
  const availability=exam.is_frozen ? "Temporarily frozen" : "Available to practise"
  const href=exam.cbt ? `/exam-practice/start/${id}` : `/exam-practice/${id}`
  const jsonLd={
    "@context":"https://schema.org","@type":"LearningResource",name:exam.title,
    description:exam.description||`CBT revision for ${exam.subject}`,
    url:`${BASE}/exam-practice/exams/${id}`,inLanguage:"en",
    learningResourceType:"Practice test",educationalLevel:exam.level,
    provider:{"@type":"Organization",name:"TobixFuoye",url:BASE},
  }
  return <main className="min-h-screen bg-[#071321] px-4 pb-24 pt-28 text-white">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g,"\\u003c")}}/>
    <div className="mx-auto max-w-3xl">
      <nav className="text-sm text-cyan-200"><Link href="/exam-practice" className="hover:underline">All practice exams</Link> / {exam.subject}</nav>
      <article className="relative mt-6 overflow-hidden rounded-3xl border border-cyan-300/20 bg-[#0b2436] p-7 shadow-2xl sm:p-11">
        <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl"/>
        <div className="relative">
          <div className="flex flex-wrap gap-2 text-xs font-bold text-cyan-200"><span className="rounded-full bg-cyan-300/10 px-3 py-2">{exam.semester==="second"?"Second":"First"} semester</span><span className="rounded-full bg-cyan-300/10 px-3 py-2">{exam.level}</span></div>
          <h1 className="mt-6 text-3xl font-extrabold tracking-tight sm:text-4xl">{exam.title}</h1>
          <p className="mt-4 text-sm leading-7 text-slate-300">{exam.description||`Prepare for ${exam.subject} CBT with a focused practice session, score tracking and answer review.`}</p>
          <p className="mt-5 text-sm text-slate-300">{exam.school} · {exam.department} · {exam.course_code||exam.subject}</p>
          <div className="mt-7 flex flex-wrap gap-3"><span className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm"><Clock3 size={16}/>{exam.duration_minutes} minutes</span>{exam.total_questions!==null&&<span className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm"><BookOpen size={16}/>{exam.total_questions} questions</span>}</div>
          {guideLinks.length > 0 && <section className="mt-7 rounded-2xl border border-cyan-300/25 bg-cyan-400/10 p-4 sm:p-5" aria-labelledby="exam-study-guide">
            <h2 id="exam-study-guide" className="flex items-center gap-2 font-semibold text-cyan-100"><BookOpen size={18} aria-hidden="true"/> Study before you practise</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {guideLinks.map((path) => <li key={path}>
                <Link href={`${path}?exam=${id}`} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-cyan-200/40 px-3 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-300/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200">
                  {guideLinks.length === 1 ? "Read study guide" : path.split("/").pop()!.replace(/-/g, " ")}
                </Link>
              </li>)}
            </ul>
          </section>}
          {exam.is_frozen ? <div className="mt-8 rounded-2xl border border-cyan-300/25 bg-cyan-400/10 p-6 text-center"><Snowflake size={46} className="mx-auto animate-[spin_18s_linear_infinite] text-cyan-200"/><h2 className="mt-4 text-xl font-bold">This exam is frozen ❄️</h2><p className="mt-2 text-sm text-slate-300">New sessions are closed for now. Your past attempts and results stay safe.</p></div> : <Link href={href} className="mt-8 inline-flex min-h-12 items-center gap-3 rounded-xl bg-cyan-300 px-6 text-sm font-bold text-slate-950 hover:bg-cyan-200">Start CBT practice <ArrowRight size={18}/></Link>}
          <div className="mt-6 flex items-center gap-3"><ExamShareButton examId={id} title={exam.title}/><span className="text-xs text-slate-400">Help classmates discover this practice exam.</span></div>
          <p className="mt-6 text-xs text-slate-400">Status: {availability}. Practice sets may be updated by administrators.</p>
        </div>
      </article>
      <p className="mt-8 text-sm leading-7 text-slate-300">Explore more university CBT practice questions, study materials and semester revision sets through <Link className="font-semibold text-cyan-200 underline" href="/exam-practice">TobixFuoye Exam Practice</Link>.</p>
    </div>
  </main>
}
