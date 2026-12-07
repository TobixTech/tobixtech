import { createServiceClient } from "@/lib/supabase/service"
import { officialSchool, uidPattern } from "./identity"

type Db=ReturnType<typeof createServiceClient>
type Row={id:string;exam_id:string;started_at:string;submitted_at:string|null;status:string;total_questions:number|null;correct_answers:number|null;exam:{title:string;course_code:string|null;published:boolean}|null}
export async function cbtHistory(db:Db,profileId:string){
  if(!uidPattern.test(profileId))throw Error("Invalid student")
  const {data,error}=await db.from("exam_attempts")
    .select("id,exam_id,started_at,submitted_at,status,total_questions,correct_answers,exam:practice_exams!inner(title,course_code,published,school)")
    .eq("profile_id",profileId).eq("exam.school",officialSchool).order("started_at",{ascending:false}).limit(40)
  if(error)throw error
  return ((data??[]) as unknown as Row[]).flatMap(x=>{
    if(!uidPattern.test(x.id)||!uidPattern.test(x.exam_id)||!Number.isFinite(Date.parse(x.started_at)))return []
    const active=x.status==="in_progress"
    const finished=x.status==="submitted"||x.status==="failed"
    const score=finished&&x.submitted_at&&Number.isInteger(x.correct_answers)&&Number.isInteger(x.total_questions)
      &&Number(x.correct_answers)>=0&&Number(x.total_questions)>0&&Number(x.correct_answers)<=Number(x.total_questions)
        ?{correct:x.correct_answers,total:x.total_questions}:null
    return [{attemptId:x.id,examId:x.exam_id,title:x.exam?.published?(x.exam.title||"Practice exam").slice(0,220):"Archived practice exam",
      code:x.exam?.published?(x.exam.course_code??"CBT").slice(0,24):"CBT",startedAt:x.started_at,
      status:active?"in-progress":finished?"finished":"closed",score,resumable:active&&x.exam?.published===true}]
  })
}
