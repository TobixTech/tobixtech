import { UniBixStudyRecommendation } from "@/components/unibix-study-recommendation"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { createServiceClient } from "@/lib/supabase/service"
import ExamAttemptClient from "./exam-attempt-client"
import Link from "next/link"
import { Snowflake } from "lucide-react"
import { publishedExamGuideLinks } from "@/lib/cbt/companion-guide-links"

type PageProps = { params: Promise<{ id: string }> }

export const metadata: Metadata = {
  title: "Take a Practice Exam",
  description: "Complete a timed university practice exam and review your results.",
  robots: { index: false, follow: false },
}

export default async function ExamAttemptPage({ params }: PageProps) {
  const { id } = await params
  // Named Study routes must never fall through to the legacy UUID exam loader.
  // Invalid slugs get a normal 404 instead of crashing on a Postgres uuid cast.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    notFound()
  }
  const db = createServiceClient()
  const [{ data: exam, error: examError }, { data: questions, error: questionsError }] = await Promise.all([
    db.from("practice_exams")
      .select("id, title, description, school, department, level, subject, duration_minutes, total_questions, semester, is_frozen")
      .eq("id", id)
      .eq("published", true)
      .maybeSingle(),
    db.from("practice_questions")
      .select("id, question_text, option_a, option_b, option_c, option_d, topic")
      .eq("exam_id", id)
      .order("created_at", { ascending: true }),
  ])

  if (examError || questionsError) {
    console.error("[exam-practice] failed to load exam", examError ?? questionsError)
    throw new Error("Unable to load this practice exam")
  }
  if (!exam) notFound()
  const studyGuides = (await publishedExamGuideLinks(db, [id]).catch(() => null))?.get(id) ?? []

  if (exam.is_frozen) return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#061522] px-4 py-24 text-white"><div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(34,211,238,.2),transparent_60%)]" /><div className="relative max-w-xl rounded-3xl border border-cyan-300/30 bg-[#0b2436]/90 p-8 text-center shadow-[0_0_90px_rgba(34,211,238,.12)] sm:p-12"><div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl border border-cyan-200/40 bg-cyan-100/10 text-cyan-200 shadow-[0_0_50px_rgba(103,232,249,.2)]"><Snowflake size={55} className="animate-[spin_18s_linear_infinite]" /></div><p className="mt-7 text-xs font-extrabold uppercase tracking-[.25em] text-cyan-200">Semester archive</p><h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">This exam is frozen ❄️</h1><p className="mt-4 text-sm leading-7 text-slate-300">{exam.title} is temporarily closed for new practice sessions. Your previous results and saved history are safe.</p><p className="mt-3 text-xs font-semibold text-cyan-200">{exam.semester === "first" ? "First" : "Second"} semester</p><div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/exam-practice" className="rounded-xl bg-cyan-300 px-5 py-3 text-sm font-bold text-slate-950">Explore available exams</Link><Link href="/exam-practice/attempts" className="rounded-xl border border-cyan-200/30 px-5 py-3 text-sm font-semibold">My exam history</Link>{studyGuides.map(guide=><Link key={guide.id} href={`${guide.path}?exam=${id}`} className="rounded-xl border border-cyan-200/30 px-5 py-3 text-sm font-semibold">{studyGuides.length===1?"Read study guide":guide.title}</Link>)}</div></div></main>

  // A record can still be published after all its questions were removed.
  // Preserve its URL and show a helpful explanation instead of a blank exam.
  if (!questions?.length) {
    return (
      <main className="min-h-screen bg-[#070f1c] px-4 pb-24 pt-24 text-slate-100 sm:px-6">
        <div className="mx-auto max-w-2xl rounded-3xl border border-slate-700 bg-[#102136] p-7 text-center sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">TobixFuoye Study</p>
          <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">This exam has no questions available</h1>
          <p className="mt-4 text-sm leading-7 text-slate-300">
            {exam.title} is listed in our records, but its question set is currently empty.
            We have kept previous attempt records. You can open another exam or return to your history.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a href="/exam-practice" className="inline-flex min-h-12 items-center rounded-xl bg-cyan-300 px-5 text-sm font-bold text-slate-950">
              Browse available exams
            </a>
            <a href="/exam-practice/attempts" className="inline-flex min-h-12 items-center rounded-xl border border-slate-600 px-5 text-sm font-semibold text-white">
              My CBT attempts
            </a>
          </div>
        </div>
      </main>
    )
  }

  // Only reviewed figures from published exams receive short-lived signed URLs.
  // No source scans or answer keys are publicly exposed.
  const {data:figures,error:figureError}=await db.from("practice_question_visuals")
    .select("question_id,storage_path,alt_text,svg_markup")
    .in("question_id",(questions??[]).map(q=>q.id))
    .eq("transcription_status","reviewed")
  if(figureError) throw new Error("Unable to load exam diagrams")
  const figureMap=new Map<string,{url:string;alt:string}[]>()
  for(const figure of figures??[]){
    let figureUrl:string
    if(figure.svg_markup){
      figureUrl="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(figure.svg_markup)
    }else{
      const {data:signed,error:signError}=await db.storage.from("practice-math-figures")
        .createSignedUrl(figure.storage_path,3600)
      if(signError||!signed?.signedUrl) continue
      figureUrl=signed.signedUrl
    }
    const list=figureMap.get(figure.question_id)??[]
    list.push({url:figureUrl,alt:figure.alt_text||"Mathematical figure"})
    figureMap.set(figure.question_id,list)
  }
  const visualQuestions=(questions??[]).map(question=>({
    ...question,figures:figureMap.get(question.id)??[],
  }))
  return (<>
    <ExamAttemptClient
      exam={exam}
      questions={visualQuestions}
      studyGuides={studyGuides.map(({path,title})=>({href:`${path}?exam=${id}`,title}))}
    />
    <div className="px-4"><UniBixStudyRecommendation activity="practice"/></div>
  </>)
}
