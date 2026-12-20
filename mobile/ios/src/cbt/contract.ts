export type ExamOption = { id: string; text: string }
export type ExamQuestion = { id: string; text: string; options: ExamOption[] }
export type AnswerSheet = Record<string, string>
export type ActiveAttempt = { revision?:string; id: string; examId: string; deadlineMs: number; serverNowMs: number; questions: ExamQuestion[]; answers: AnswerSheet }
export type ReviewRow = { questionId: string; selected: string | null; correct: string; explanation: string }
export type ExamResult = { attemptId: string; score: number; total: number; review: ReviewRow[] }

const obj=(x:unknown): x is Record<string,unknown>=>x!==null&&typeof x==="object"&&!Array.isArray(x)
const str=(x:unknown): x is string=>typeof x==="string"&&x.trim().length>0&&x.length<=8000
const id=(x:unknown): x is string=>typeof x==="string"&&/^[a-z0-9][a-z0-9_-]{0,127}$/i.test(x)

export function parseActiveAttempt(x:unknown): ActiveAttempt | null {
  if(!obj(x)||!id(x.id)||!id(x.examId)||typeof x.deadlineMs!=="number"||typeof x.serverNowMs!=="number"||
     !Number.isSafeInteger(x.deadlineMs)||!Number.isSafeInteger(x.serverNowMs)||
     !Array.isArray(x.questions)||!x.questions.length||x.questions.length>200||!obj(x.answers)||
     Object.hasOwn(x,"review")||Object.hasOwn(x,"score"))return null
  const questions:ExamQuestion[]=[]
  const keys=new Map<string,Set<string>>()
  for(const q of x.questions){
    if(!obj(q)||!id(q.id)||!str(q.text)||keys.has(q.id)||!Array.isArray(q.options)||q.options.length<2||q.options.length>8||
       ["correct","correctId","correctOptionId","explanation","answer","answerKey"].some(k=>Object.hasOwn(q,k)))return null
    const options:ExamOption[]=[]
    const ids=new Set<string>()
    for(const o of q.options){
      if(!obj(o)||!id(o.id)||!str(o.text)||ids.has(o.id)||
         ["correct","isCorrect","is_correct","explanation"].some(k=>Object.hasOwn(o,k)))return null
      ids.add(o.id)
      options.push({id:o.id,text:o.text})
    }
    keys.set(q.id,ids);questions.push({id:q.id,text:q.text,options})
  }
  const answers:AnswerSheet=Object.create(null)
  for(const [q,a] of Object.entries(x.answers)){
    if(!id(a)||!keys.get(q)?.has(a))return null
    answers[q]=a
  }
  const revision=typeof x.revision==="string"&&/^[0-9a-f]{64}$/.test(x.revision)?x.revision:undefined
  return {...(revision?{revision}:{}),id:x.id,examId:x.examId,deadlineMs:x.deadlineMs,serverNowMs:x.serverNowMs,questions,answers}
}

/** A compact save can reuse only the paper that the server confirmed. */
export function parseSave(raw:unknown,previous:ActiveAttempt):ActiveAttempt|null {
  if(!obj(raw)||raw.compact!==true)return parseActiveAttempt(raw)
  if(!previous.revision||raw.revision!==previous.revision||raw.id!==previous.id||
    raw.examId!==previous.examId||raw.deadlineMs!==previous.deadlineMs||"questions" in raw)return null
  return parseActiveAttempt({...raw,questions:previous.questions})
}

export function secondsRemaining(deadlineMs:number, serverNowMs:number, elapsedMs:number) {
  return Math.max(0,Math.ceil((deadlineMs-serverNowMs-Math.max(0,elapsedMs))/1000))
}

export type QuestionFilter="all"|"unanswered"|"flagged"
export function questionPositions(attempt:ActiveAttempt,flagged:ReadonlySet<string>,filter:QuestionFilter){
  return attempt.questions.flatMap((q,index)=>filter==="all"||(filter==="unanswered"&&!Object.hasOwn(attempt.answers,q.id))||(filter==="flagged"&&flagged.has(q.id))?[index]:[])
}
export function sameQuestionSet(a:ActiveAttempt,b:ActiveAttempt){
  return a.questions.length===b.questions.length&&a.questions.every((q,i)=>{
    const next=b.questions[i]
    return q.id===next.id&&q.text===next.text&&q.options.length===next.options.length&&q.options.every((o,j)=>o.id===next.options[j].id&&o.text===next.options[j].text)
  })
}
