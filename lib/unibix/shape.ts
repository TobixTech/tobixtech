import { uidPattern } from "./identity"
type Question={id:string;question_text:string;option_a:string;option_b:string;option_c:string;option_d:string}
const letters=["a","b","c","d"] as const
const choice=(x:unknown)=>typeof x==="string"&&/^[abcd]$/.test(x)
type ClassicAttempt={attempt:{id:string;started_at:string;status:string};duration_minutes:number;server_now:string;answers?:Record<string,string>}
type ClassicResult={correct_answers:number;total_questions:number;answers:{question_id:string;selected_option:string|null;correct_option:string;explanation:string|null}[]}
export const publicQuestions=(questions:Question[])=>questions.map(q=>({
  id:q.id,text:q.question_text,options:letters.map(id=>({id,text:q[`option_${id}`]}))
}))
export function toActiveAttempt(examId:string,v:ClassicAttempt,questions:Question[]){
  const start=Date.parse(v?.attempt?.started_at),serverNowMs=Date.parse(v?.server_now)
  const duration=Number(v?.duration_minutes)
  if(!uidPattern.test(examId)||!uidPattern.test(v?.attempt?.id??"")||v.attempt.status!=="in_progress"||
     !Number.isFinite(start)||!Number.isFinite(serverNowMs)||!Number.isInteger(duration)||duration<1||duration>720)throw new Error("Invalid exam state")
  const answers=Object.create(null) as Record<string,string>
  for(const q of questions){
    const stored=v.answers?.[q.id]
    if(stored&&choice(stored))answers[q.id]=stored
  }
  return {id:v.attempt.id,examId,deadlineMs:start+duration*60_000,serverNowMs,questions:publicQuestions(questions),answers}
}
export function toResult(attemptId:string,v:ClassicResult){
  if(!uidPattern.test(attemptId)||!Number.isInteger(v?.correct_answers)||v.correct_answers<0||!Number.isInteger(v?.total_questions)||
    v.total_questions<v.correct_answers||v.total_questions<1||v.total_questions>200||v?.answers?.length!==v.total_questions)throw new Error("Invalid submitted result")
  const review=v.answers.map(q=>{
    if(!uidPattern.test(q.question_id)||!choice(q.correct_option)||(q.selected_option!==null&&!choice(q.selected_option)))throw new Error("Invalid review")
    return {questionId:q.question_id,selected:q.selected_option,correct:q.correct_option,explanation:q.explanation?.slice(0,8000)||"No explanation is available."}
  })
  return {attemptId,score:v.correct_answers,total:v.total_questions,review}
}
