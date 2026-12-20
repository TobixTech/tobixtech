import {createServiceClient} from "@/lib/supabase/service"
import {loadPracticePaper} from "@/lib/cbt/load-practice-paper"
import ExamAttemptClient from "@/app/exam-practice/[id]/exam-attempt-client"

export const dynamic="force-dynamic"
export const metadata={title:{absolute:"UniBix · CBT practice"},robots:{index:false,follow:false}}

export default async function UniBixExam({params}:{params:Promise<{id:string}>}){
  const {id}=await params
  const paper=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)
    ?await loadPracticePaper(createServiceClient(),id):null
  if(!paper?.visualQuestions.length)return <section className="mx-auto max-w-lg p-6">
    <h1 className="text-xl font-bold">This CBT is currently unavailable</h1>
    <a className="mt-4 inline-block underline" href="/uni#cbt">Choose another exam</a>
  </section>
  return <ExamAttemptClient unibix exam={paper.exam} questions={paper.visualQuestions}
    studyGuides={paper.studyGuides.map(({path,title})=>({title,href:"/uni#read/"+encodeURIComponent(path.split("/").pop()!)}))}/>
}
