import type {Metadata} from "next"
import Link from "next/link"
import {notFound} from "next/navigation"
import {createServiceClient} from "@/lib/supabase/service"
import {BookOpen,FileText,ClipboardList,CheckCircle2} from "lucide-react"

export const dynamic="force-dynamic"
type Route={params:Promise<{id:string}>}
const uuid=(s:string)=>/^[a-f\d]{8}-[a-f\d]{4}-[1-8][a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(s)
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/-+$/,"")
const key=(s:string|null)=>String(s||"").replace(/[^a-z0-9]/gi,"").toUpperCase()
async function courseById(id:string){
 if(!uuid(id))return null
 const db=createServiceClient()
 const {data}=await db.from("academic_course_catalog").select("id,department,course_code,course_title,level,semester,credit_units,source_url,verification_status,requirement_status").eq("id",id).eq("verification_status","verified").maybeSingle()
 return data
}
export async function generateMetadata({params}:Route):Promise<Metadata>{
 const c=await courseById((await params).id)
 return c?{title:`${c.course_code} | ${c.course_title} | TobixFuoye`,description:`Explore ${c.course_code} in ${c.department}: level, semester, units, study materials and available tests on TobixFuoye.`}:{title:"Course not found | TobixFuoye"}
}
export default async function CoursePage({params}:Route){
 const c=await courseById((await params).id)
 if(!c)notFound()
 const db=createServiceClient()
 const [topicResult,resourceResult,examResult]=await Promise.all([
  db.from("academic_course_topics").select("id,title,summary,content,position,content_type").eq("course_id",c.id).order("position").limit(150),
  db.from("student_resources").select("id,title,description,category,course_code,department,level,resource_url,file_type").eq("is_published",true).eq("course_code",c.course_code).limit(100),
  db.from("practice_exams").select("id,title,course_code,department,semester,total_questions,is_frozen").eq("published",true).eq("semester",c.semester).gt("total_questions",0).limit(300),
 ])
 const topics=topicResult.data||[]
 const resources=(resourceResult.data||[]).filter(r=>key(r.course_code)===key(c.course_code)&&(r.department===c.department||/general studies|all departments|^general$/i.test(r.department||""))&&(!r.level||/all/i.test(r.level)||r.level.includes(String(c.level))))
 const assignments=resources.filter(r=>/assignment|test|quiz/i.test(r.category+" "+r.title))
 const notes=resources.filter(r=>!assignments.some(a=>a.id===r.id))
 const exams=(examResult.data||[]).filter(e=>key(e.course_code)===key(c.course_code)&&(e.department===c.department||/general studies|all departments|^general$/i.test(e.department||""))&&!e.is_frozen)
 const officialLink=c.source_url&&/^https:\/\/([a-z0-9.-]+\.)?fuoye\.edu\.ng\//i.test(c.source_url)?c.source_url:null
 return <main className="min-h-screen bg-[#08131f] px-4 pb-24 pt-28 text-slate-100 sm:px-6">
  <div className="mx-auto max-w-5xl">
   <nav className="mb-5 flex flex-wrap gap-2 text-xs text-slate-400"><Link href="/curriculum" className="hover:text-cyan-300">All departments</Link><span>/</span><Link href={`/admission/department/${slug(c.department)}#department-courses`} className="hover:text-cyan-300">{c.department}</Link><span>/</span><span className="text-cyan-200">{c.course_code}</span></nav>
   <header className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#13293b] to-[#0b1828] p-5 sm:p-8">
    <div className="flex flex-wrap gap-2 text-xs font-bold"><span className="rounded-lg bg-cyan-300 px-3 py-1.5 text-slate-950">{c.course_code}</span><span className="rounded-lg border border-white/20 px-3 py-1.5">{c.level} Level</span><span className="rounded-lg border border-white/20 px-3 py-1.5 capitalize">{c.semester} Semester</span><span className="rounded-lg border border-white/20 px-3 py-1.5">{c.credit_units===null?"Units pending verification":`${c.credit_units} units`}</span></div>
    <h1 className="mt-5 text-2xl font-extrabold tracking-tight sm:text-4xl">{c.course_title}</h1><p className="mt-3 text-sm text-slate-300">{c.department} · Federal University Oye-Ekiti</p>
    <p className="mt-4 flex items-center gap-2 text-xs text-emerald-300"><CheckCircle2 size={16}/> Source-verified curriculum metadata</p>
    <div className="mt-6 flex flex-wrap gap-2">{[["#topics","Course outline"],["#notes","Study resources"],["#assignments","Assignments"],["#practice","CBT tests"]].map(([href,label])=><a key={href} href={href} className="rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3 py-2.5 text-xs font-semibold text-cyan-100 hover:bg-cyan-400/20">{label}</a>)}</div>
   </header>
   <div className="mt-5 grid gap-3 sm:grid-cols-3">{[{label:"Published topics",n:topics.length,Icon:BookOpen},{label:"Learning resources",n:notes.length,Icon:FileText},{label:"Practice sets",n:exams.length,Icon:ClipboardList}].map(x=><div key={x.label} className="rounded-2xl border border-white/10 bg-[#102031] p-4"><x.Icon size={19} className="text-cyan-300"/><p className="mt-2 text-2xl font-extrabold">{x.n}</p><p className="text-xs text-slate-400">{x.label}</p></div>)}</div>
   <section id="topics" className="mt-6 scroll-mt-28 rounded-2xl border border-white/10 bg-[#101c2b] p-5 sm:p-7"><h2 className="flex items-center gap-2 text-xl font-bold"><BookOpen className="text-cyan-300"/> Course outline and topics</h2><p className="mt-2 text-sm text-slate-400">Read published topics here. Official and TobixFuoye-authored materials are clearly distinguished.</p>
    {topics.length?<ol className="mt-5 space-y-3">{topics.map(t=><li key={t.id} className="rounded-xl border border-white/10 bg-[#081421] p-4"><p className="font-semibold">{t.position}. {t.title}</p><p className="mt-1 text-xs text-cyan-300">{t.content_type==="official_outline"?"Official outline":"TobixFuoye study guide"}</p>{t.summary&&<p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-300">{t.summary}</p>}{t.content&&<p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-200">{t.content}</p>}</li>)}</ol>:<p className="mt-5 rounded-xl border border-dashed border-slate-700 p-4 text-sm text-slate-300">The course name, code, level and units are available here. Detailed topics have not been verified yet, so none are invented.</p>}
   </section>
   <section id="notes" className="mt-6 scroll-mt-28 rounded-2xl border border-white/10 bg-[#101c2b] p-5 sm:p-7"><h2 className="text-xl font-bold">Study resources and notes</h2>
    {notes.length?<div className="mt-4 grid gap-3 sm:grid-cols-2">{notes.map(r=><a key={r.id} href={r.resource_url} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-white/10 bg-[#081421] p-4 hover:border-cyan-300/50"><p className="font-semibold">{r.title}</p><p className="mt-2 text-xs text-slate-400">{r.description||r.category}</p></a>)}</div>:<p className="mt-4 text-sm text-slate-400">No verified lecture notes or study resources have been added for this course yet.</p>}
   </section>
   <section id="assignments" className="mt-6 scroll-mt-28 rounded-2xl border border-white/10 bg-[#101c2b] p-5 sm:p-7"><h2 className="text-xl font-bold">Assignments and assessments</h2>
    {assignments.length?<div className="mt-4 space-y-2">{assignments.map(r=><a key={r.id} href={r.resource_url} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-white/10 p-4 hover:border-cyan-300/50"><p className="font-semibold">{r.title}</p><p className="mt-1 text-xs text-slate-400">{r.description||r.category}</p></a>)}</div>:<p className="mt-4 text-sm text-slate-400">No official assignments have been published for this course in our library. Assignment availability varies by lecturer and session.</p>}
   </section>
   <section id="practice" className="mt-6 scroll-mt-28 rounded-2xl border border-white/10 bg-[#101c2b] p-5 sm:p-7"><h2 className="text-xl font-bold">Exam practice and self-tests</h2>{exams.length?<div className="mt-4 grid gap-3 sm:grid-cols-2">{exams.map(e=><Link key={e.id} href={`/exam-practice/${e.id}`} className="rounded-xl border border-cyan-400/25 bg-cyan-400/5 p-4 hover:bg-cyan-400/10"><p className="font-semibold">{e.title}</p><p className="mt-2 text-xs text-cyan-200">{e.total_questions} questions · Practice on TobixFuoye</p></Link>)}</div>:<p className="mt-4 text-sm text-slate-400">No reviewed exam sets are available yet. When published, they will appear here for students to practise.</p>}</section>
   {officialLink&&<footer className="mt-7 rounded-xl border border-slate-700 p-4 text-xs text-slate-400">Source: Federal University Oye-Ekiti. <a href={officialLink} target="_blank" rel="noopener noreferrer" className="font-semibold text-cyan-200 underline">Verify the official curriculum</a>. Your TobixFuoye course information is available above; this link is optional.</footer>}
  </div>
 </main>
}
