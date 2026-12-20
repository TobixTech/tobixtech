import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import { publishedExamGuideLinks } from "@/lib/cbt/companion-guide-links"

// Web and UniBix use the same published questions. Scoring stays on the server.
export async function loadPracticePaper(db:ReturnType<typeof createServiceClient>,id:string){
  const [{ data: exam, error: examError }, { data: questions, error: questionsError }] = await Promise.all([
    db.from("practice_exams")
      .select("id, title, description, school, department, level, subject, course_code, duration_minutes, total_questions, semester, is_frozen")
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
  if (!exam) return null
  const studyGuides = (await publishedExamGuideLinks(db, [id]).catch(() => null))?.get(id) ?? []

  if(exam.is_frozen||!questions?.length)return {exam,studyGuides,visualQuestions:[]}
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
  return {exam,studyGuides,visualQuestions}
}
