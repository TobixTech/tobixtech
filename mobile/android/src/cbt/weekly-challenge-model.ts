export type Answers = Record<number,number>
export type Question={position:number;prompt:string;options:string[]}
export type Track={id:string;title:string;kind:"mixed"|"subject";prizeEligible:boolean;questionCount:number;duration_seconds:number;attempt:{deadline:string;submitted_at:string|null}|null;result:{score:number;total:number}|null}
export type Round={id?:string;title:string;state:string;opens_at:string;closes_at:string;duration_seconds:number;questionCount?:number}
export type Status={round:Round;attempt:{deadline:string;submitted_at:string|null}|null;serverNow:string;leaderboardReleased?:boolean;result?:{score:number;total:number}|null;tracks?:Track[]}
export type Attempt={attemptId:string;deadline:string;questions:Question[];serverNow:string;trackId?:string;answers?:Answers}
export type Receipt={submittedAt:string}
export const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const object=(x:unknown):x is Record<string,unknown>=>typeof x==="object"&&x!==null&&!Array.isArray(x)
const datetime=(value:unknown):value is string=>typeof value==="string"&&Number.isFinite(Date.parse(value))
const numberBetween=(v:unknown,min:number,max:number):v is number=>typeof v==="number"&&Number.isInteger(v)&&v>=min&&v<=max
const attemptMeta=(x:unknown):x is Track["attempt"]=>x===null||(object(x)&&datetime(x.deadline)&&(x.submitted_at===null||datetime(x.submitted_at)))
const resultMeta=(x:unknown):x is Track["result"]=>x===null||(object(x)&&numberBetween(x.total,1,100)&&numberBetween(x.score,0,x.total))
export function readStatus(raw:unknown):Status|null{
  if(!object(raw)||!object(raw.round)||typeof raw.round.title!=="string"||typeof raw.round.state!=="string"||
     !datetime(raw.serverNow)||!datetime(raw.round.opens_at)||!datetime(raw.round.closes_at)||
     !numberBetween(raw.round.duration_seconds,1,86400)||!attemptMeta(raw.attempt)||
     (raw.result!==undefined&&!resultMeta(raw.result)))return null
  if(raw.tracks!==undefined){
    if(!Array.isArray(raw.tracks)||raw.tracks.length>100)return null
    const ids=new Set<string>()
    for(const t of raw.tracks){
      if(!object(t)||typeof t.id!=="string"||!uuid.test(t.id)||ids.has(t.id)||typeof t.title!=="string"||!t.title.trim()||
         (t.kind!=="mixed"&&t.kind!=="subject")||typeof t.prizeEligible!=="boolean"||
         (t.kind==="subject"&&t.prizeEligible)||!numberBetween(t.questionCount,1,100)||
         !numberBetween(t.duration_seconds,1,86400)||!attemptMeta(t.attempt)||
         !resultMeta(t.result)||(t.result!==null&&t.result.total!==t.questionCount))return null
      ids.add(t.id)
    }
  }
  return raw as unknown as Status
}
export function readAttempt(raw:unknown,trackId?:string):Attempt|null{
  if(!object(raw)||typeof raw.attemptId!=="string"||!uuid.test(raw.attemptId)||!datetime(raw.deadline)||
     !datetime(raw.serverNow)||!Array.isArray(raw.questions)||raw.questions.length<1||raw.questions.length>100)return null
  if(trackId&&(raw.trackId!==trackId||!object(raw.answers)))return null
  if(raw.trackId!==undefined&&(typeof raw.trackId!=="string"||!uuid.test(raw.trackId)))return null
  if(raw.trackId!==undefined&&!object(raw.answers))return null
  const positions=new Set<number>()
  for(const q of raw.questions){
    if(!object(q)||!numberBetween(q.position,1,100)||positions.has(q.position)||typeof q.prompt!=="string"||!q.prompt.trim()||
       !Array.isArray(q.options)||q.options.length!==4||!q.options.every(x=>typeof x==="string"&&x.trim()))return null
    positions.add(q.position)
  }
  return raw as unknown as Attempt
}
export function safeAnswers(questions:readonly Question[],raw:unknown):Answers{
  if(!object(raw))return {}
  return Object.fromEntries(questions.flatMap(q=>{const a=raw[String(q.position)];return numberBetween(a,1,q.options.length)?[[q.position,a]]:[]}))
}
export function trackFor(status:Status|null, id:string|undefined):Track|undefined {
  return status?.tracks?.find(t=>t.id===id)??(!id?status?.tracks?.find(t=>t.kind==="mixed"&&t.prizeEligible)??status?.tracks?.find(t=>t.kind==="mixed")??status?.tracks?.[0]:undefined)
}
export function trackArgs(id?:string):{trackId?:string}{return id?{trackId:id}:{}}
export function activeChallenge(visible:boolean,attempt:Attempt|null,submitted:boolean,expired:boolean){return visible&&!!attempt&&!submitted&&!expired}
