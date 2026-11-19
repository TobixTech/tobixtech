import {NextRequest,NextResponse} from "next/server"
import {createHmac,randomInt,timingSafeEqual} from "node:crypto"
import {createServiceClient} from "@/lib/supabase/service"
export const dynamic="force-dynamic"
const noStore={"Cache-Control":"no-store"}
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
type Choice="a"|"b"|"c"|"d"
const choices=new Set(["a","b","c","d"])
function normalized(code:string){return code.toUpperCase().replace(/[^A-Z0-9]/g,"")}
function key(){return process.env.MEDIA_TOKEN_SECRET}
function sign(data:string,secret:string){return createHmac("sha256",secret).update(data).digest("base64url")}
type QuizToken={examId:string;questionIds:string[];expires:number}
function encode(payload:QuizToken,secret:string){
 const content=Buffer.from(JSON.stringify(payload)).toString("base64url")
 return `${content}.${sign(content,secret)}`
}
function decode(raw:string,secret:string):QuizToken|null{
 const parts=raw.split(".");if(parts.length!==2||parts[0].length>4096)return null
 const expected=Buffer.from(sign(parts[0],secret));const received=Buffer.from(parts[1])
 if(expected.length!==received.length||!timingSafeEqual(expected,received))return null
 try{
  const t=JSON.parse(Buffer.from(parts[0],"base64url").toString("utf8")) as QuizToken
  if(!UUID.test(t.examId)||!Number.isFinite(t.expires)||t.expires<Date.now()||t.expires>Date.now()+31*60_000||
   !Array.isArray(t.questionIds)||t.questionIds.length!==10||
   t.questionIds.some(x=>typeof x!=="string"||!UUID.test(x))||new Set(t.questionIds).size!==10)return null
  return t
 }catch{return null}
}
export async function GET(req:NextRequest){
 const course=(req.nextUrl.searchParams.get("course")||"").trim().slice(0,40)
 if(!course||!/^[A-Za-z0-9 -]{3,40}$/.test(course))return NextResponse.json({error:"Select a valid course code"},{status:400})
 const secret=key();if(!secret)return NextResponse.json({error:"Quick practice is temporarily unavailable"},{status:503})
 const db=createServiceClient()
 const {data:exams,error}=await db.from("practice_exams")
   .select("id,title,course_code,department,semester,total_questions")
   .eq("published",true).eq("is_frozen",false).gt("total_questions",0).limit(250)
 if(error)return NextResponse.json({error:"Could not load practice banks"},{status:503})
 const matching=(exams||[]).filter(e=>normalized(e.course_code||"")===normalized(course))
 if(!matching.length)return NextResponse.json({error:"No open question bank for this course yet"},{status:404})
 // Prefer fuller published sets, but do not fabricate content from a curriculum listing.
 matching.sort((a,b)=>Number(b.total_questions)-Number(a.total_questions))
 let picked:{id:string;question_text:string;option_a:string;option_b:string;option_c:string;option_d:string;topic:string|null}[]=[]
 let title=""
 let examId=""
 for(const exam of matching){
  const {data:rows,error:questionError}=await db.from("practice_questions")
   .select("id,question_text,option_a,option_b,option_c,option_d,topic")
   .eq("exam_id",exam.id).limit(300)
  if(questionError)continue
  const valid=(rows||[]).filter(q=>q.question_text&&q.option_a&&q.option_b&&q.option_c&&q.option_d)
  if(valid.length>=10){picked=valid;title=exam.title;examId=exam.id;break}
 }
 if(!examId)return NextResponse.json({error:"This course needs at least 10 complete questions for a sprint"},{status:404})
 const questions=picked.slice()
 for(let i=questions.length-1;i>0;i--){const j=randomInt(i+1);[questions[i],questions[j]]=[questions[j],questions[i]]}
 const ten=questions.slice(0,10)
 return NextResponse.json({
  course:course.toUpperCase().replace(/\s+/g," "),examTitle:title,
  questions:ten,token:encode({examId,questionIds:ten.map(q=>q.id),expires:Date.now()+30*60_000},secret),
  durationMinutes:10,
 },{headers:noStore})
}
export async function POST(req:NextRequest){
 const origin=req.headers.get("origin")
 if(origin&&origin!==req.nextUrl.origin)return NextResponse.json({error:"Forbidden"},{status:403})
 const length=Number(req.headers.get("content-length")||0)
 if(length>16000)return NextResponse.json({error:"Payload too large"},{status:413})
 let body:Record<string,unknown>
 try{body=await req.json()}catch{return NextResponse.json({error:"Invalid JSON"},{status:400})}
 const secret=key();if(!secret)return NextResponse.json({error:"Quiz service unavailable"},{status:503})
 const t=typeof body.token==="string"?decode(body.token,secret):null
 if(!t)return NextResponse.json({error:"Quiz expired or invalid. Start a new sprint."},{status:400})
 const answers=body.answers&&typeof body.answers==="object"&&!Array.isArray(body.answers)
   ?body.answers as Record<string,unknown>:{}
 if(Object.keys(answers).length>10||Object.entries(answers).some(([id,v])=>
   !t.questionIds.includes(id)||typeof v!=="string"||!choices.has(v)))
   return NextResponse.json({error:"Invalid answers"},{status:400})
 const db=createServiceClient()
 const {data:exam}=await db.from("practice_exams").select("id")
   .eq("id",t.examId).eq("published",true).eq("is_frozen",false).maybeSingle()
 if(!exam)return NextResponse.json({error:"Question bank is no longer open"},{status:404})
 const {data:correct,error}=await db.from("practice_questions")
  .select("id,correct_option,explanation,topic")
  .eq("exam_id",t.examId).in("id",t.questionIds)
 if(error||!correct||correct.length!==10)
  return NextResponse.json({error:"Quiz questions changed; start a new sprint"},{status:409})
 const lookup=new Map(correct.map(q=>[q.id,q]))
 const result=t.questionIds.map(id=>{
  const row=lookup.get(id)!
  const selected=answers[id] as Choice|undefined
  return {id,selected:selected||null,correct:row.correct_option,
   isCorrect:selected===row.correct_option,explanation:row.explanation,topic:row.topic}
 })
 const score=result.filter(r=>r.isCorrect).length
 return NextResponse.json({correct:score,total:10,percentage:score*10,results:result},{headers:noStore})
}
