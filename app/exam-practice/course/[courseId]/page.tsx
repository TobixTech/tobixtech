import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, BookOpen, Clock3, ListChecks } from "lucide-react"
import { loadCbtCatalog } from "@/lib/cbt/catalog"

type Props={params:Promise<{courseId:string}>}
export const dynamic="force-dynamic"
export default async function CourseSetsPage({params}:Props){
  const {courseId}=await params
  const {courses}=await loadCbtCatalog()
  const course=courses.find(item=>item.id===courseId)
  if(!course)notFound()
  return <main className="min-h-screen bg-slate-50 px-4 pb-28 pt-8 text-slate-900 lg:pt-28 sm:px-6">
    <div className="mx-auto max-w-4xl">
      <Link href="/exam-practice" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-800">
        <ArrowLeft size={17}/> Study library
      </Link>
      <header className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2 text-sm font-semibold text-cyan-800"><BookOpen size={18}/>{course.code} · {course.level}</div>
        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{course.title}</h1>
        <p className="mt-2 text-sm text-slate-600">{course.department} · {course.school}</p>
        <p className="mt-4 text-sm text-slate-600">Choose a published question set below. Each attempt is saved to your account in the new CBT system.</p>
      </header>
      <section className="mt-7">
        <h2 className="text-xl font-bold">Available question sets</h2>
        <div className="mt-4 space-y-3">
          {course.sets.map(set=><article key={set.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-cyan-800">{set.legacy?"Current practice exam":set.exam_type.replace("_"," ")}</p>
                <h3 className="mt-2 text-lg font-bold">{set.title}</h3>
                {set.description && <p className="mt-2 text-sm leading-6 text-slate-600">{set.description}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1"><ListChecks size={15}/>{set.question_count} questions</span>
                  <span className="inline-flex items-center gap-1"><Clock3 size={15}/>{set.duration_minutes} min exam</span>
                </div>
              </div>
              <Link href={set.legacy?`/exam-practice/${set.id}`:`/exam-practice/start/${set.id}`}
                className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-cyan-800 px-4 font-semibold text-white">
                {set.legacy?"Open exam":"Choose mode"} <ArrowRight size={16}/>
              </Link>
            </div>
          </article>)}
        </div>
      </section>
    </div>
  </main>
}
