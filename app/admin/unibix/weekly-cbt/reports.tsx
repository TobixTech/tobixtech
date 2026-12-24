"use client"
import {useEffect,useRef,useState} from "react"

type AiAward={units:number;awardedAt:string}
type Participant={attemptId:string;label:string;track:string;trackKind?:string;prizeEligible?:boolean;startedAt:string;deadline:string;submittedAt:string|null;score:number|null;total:number;status:string;rank:number|null;elapsedSeconds:number|null;signalCount:number;aiAward?:AiAward|null;answersAvailable?:boolean}
type Detail=Participant&{signals:{kind:string;count:number}[];questions:{position:number;prompt:string;options:string[];selectedOption:number|null;correctOption:number|null;isCorrect:boolean|null}[]}
type Report={round:{id:string;title:string;state:string;ended_at:string|null};summary:{attempts:number;submitted:number;ongoing:number;expired:number};rows:Participant[];total:number;pageSize:number;leaderboardPublished:boolean;rewardCount:number}
const button="min-h-11 rounded-lg border border-cyan-500/50 px-4 font-semibold text-cyan-100 disabled:opacity-50"
const label=(s:string)=>s==="submitted"?"Submitted":s==="ongoing"?"In progress":s==="expired"?"Expired":s
const elapsed=(n:number|null)=>typeof n==="number"&&n>=0?Math.floor(n/60)+"m "+n%60+"s":"—"
const time=(v:string|null)=>v&&Number.isFinite(Date.parse(v))?new Intl.DateTimeFormat("en-NG",{dateStyle:"short",timeStyle:"short",timeZone:"Africa/Lagos"}).format(new Date(v))+" WAT":"—"
const choice=(q:Detail["questions"][number],v:number|null)=>Number.isInteger(v)&&v!>=1&&v!<=q.options.length?String.fromCharCode(64+v!)+". "+q.options[v!-1]:"Not recorded"

async function request(body:object,signal:AbortSignal){
  const res=await fetch("/api/admin/unibix/weekly-cbt-reports",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal})
  const json=await res.json()
  if(!res.ok)throw new Error(json.error||"Report unavailable.")
  return json
}
export function ChallengeReports({roundId,title,onClose}:{roundId:string;title:string;onClose:()=>void}){
  const [offset,setOffset]=useState(0),[reload,setReload]=useState(0)
  const [data,setData]=useState<Report|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("")
  const [units,setUnits]=useState("5"),[awarding,setAwarding]=useState(false),[awardMessage,setAwardMessage]=useState("")
  const awardFlight=useRef(false)
  const [attemptId,setAttemptId]=useState<string|null>(null),[detail,setDetail]=useState<Detail|null>(null),[detailError,setDetailError]=useState("")
  useEffect(()=>{
    const c=new AbortController();setLoading(true);setError("");setData(null);setAttemptId(null);setDetail(null)
    void request({action:"list",roundId,offset},c.signal).then(v=>{if(!c.signal.aborted)setData(v)}).catch(e=>{if(!c.signal.aborted)setError(e.message)}).finally(()=>{if(!c.signal.aborted)setLoading(false)})
    return()=>c.abort()
  },[roundId,offset,reload])
  useEffect(()=>{
    if(!attemptId)return
    const c=new AbortController();setDetail(null);setDetailError("");setUnits("5");setAwardMessage("")
    void request({action:"detail",roundId,attemptId},c.signal).then(v=>{if(!c.signal.aborted)setDetail(v)}).catch(e=>{if(!c.signal.aborted)setDetailError(e.message)})
    return()=>c.abort()
  },[roundId,attemptId,reload])
  async function awardAI(){
    if(!detail||!data||awardFlight.current||detail.aiAward||data.round.state!=="closed"||detail.rank!==1||!detail.prizeEligible||!detail.submittedAt||!detail.score)return
    const amount=Number(units)
    if(!Number.isInteger(amount)||amount<1||amount>20){setAwardMessage("Enter 1–20 whole AI credits.");return}
    if(!window.confirm("Award "+amount+" durable AI credits to "+detail.label+"? Confirm this reviewed official-lane leader. Other tied leaders must be reviewed and awarded individually. This award cannot be reversed here."))return
    awardFlight.current=true;setAwarding(true);setAwardMessage("")
    try{
      const v=await request({action:"award-ai",roundId,attemptId:detail.attemptId,units:amount,confirm:true},AbortSignal.timeout(15000))
      setDetail(old=>old&&old.attemptId===detail.attemptId?{...old,aiAward:v.aiAward}:old)
      setData(old=>old?{...old,rows:old.rows.map(row=>row.attemptId===detail.attemptId?{...row,aiAward:v.aiAward}:row)}:old)
      setAwardMessage(v.alreadyAwarded?"Award already recorded. No duplicate credits added.":"AI credits awarded successfully.")
    }catch(e){setAwardMessage(e instanceof Error?e.message:"Award status unavailable. Refresh before retrying.")}
    finally{awardFlight.current=false;setAwarding(false)}
  }
  return <section className="space-y-4 rounded-xl border border-slate-600 bg-slate-950 p-4" aria-label="Challenge submissions">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-lg font-bold">Student submissions</h3><p className="text-sm text-slate-300">{title}</p></div>
      <div className="flex gap-2"><button type="button" className={button} disabled={loading||awarding} onClick={()=>setReload(n=>n+1)}>Refresh report</button><button type="button" className={button} onClick={onClose}>Close report</button></div></div>
    <p className="text-xs text-slate-400">Staff-only report. Correct answers and question-level marks are visible after the challenge closes. Past manual attempts may have a score but no retained answer choices.</p>
    {loading&&<p role="status">Loading submissions…</p>}
    {error&&<p role="alert">{error}</p>}
    {data&&<>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{([["Total attempts",data.summary.attempts],["Submitted",data.summary.submitted],["In progress",data.summary.ongoing],["Expired",data.summary.expired]] as [string,number][]).map(([t,v])=><div key={t} className="rounded-lg border border-slate-700 p-3"><p className="text-xs text-slate-300">{t}</p><strong className="text-xl">{v}</strong></div>)}</div>
      <div className="rounded-lg border border-slate-700 p-3 text-sm text-slate-300">
        <p><strong>{data.leaderboardPublished?"Standings published":"Provisional ranks · review required"}</strong>. Equal scores share a rank; ranks are separate by track. Only official-lane scores are eligible for prize review, not automatic winners.</p>
        <p>{data.rewardCount>0?data.rewardCount+" reward(s) assigned to the round. Review the rewards ledger for recipients.":"No rewards assigned to this round."}</p>
      </div>
      {data.rows.length===0?<p className="text-sm text-slate-300">No attempts on this page.</p>:<ul className="divide-y divide-slate-700">{data.rows.map(row=><li key={row.attemptId} className="space-y-2 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><strong>{row.label}</strong><p className="text-sm text-slate-300">{row.track} · {label(row.status)} · {time(row.startedAt)}</p>
        <p className="text-sm text-slate-400">Submitted: {time(row.submittedAt)} · Elapsed: {elapsed(row.elapsedSeconds)}</p><p className="text-sm text-slate-400">{row.signalCount>0?row.signalCount+" integrity signal(s) · review only":"No recorded integrity signals"}</p></div><div className="text-right"><strong>{row.score===null?"Not scored":row.score+" / "+row.total}</strong><p className="text-sm text-cyan-200">{row.rank?("Rank #"+row.rank):"Not ranked"}{row.rank===1&&row.prizeEligible?" · Official lane leader":""}</p><p className="text-sm text-slate-400">{row.aiAward?row.aiAward.units+" AI credits awarded":row.prizeEligible&&row.rank===1?"AI award not yet granted":""}</p><p className="text-sm text-slate-400">{row.prizeEligible?"Official track":row.trackKind==="subject"?"Subject track":""}</p></div></div>
        <button type="button" className={button} disabled={awarding} onClick={()=>setAttemptId(v=>v===row.attemptId?null:row.attemptId)} aria-expanded={attemptId===row.attemptId}>{attemptId===row.attemptId?"Hide answers":"View answers and feedback"}</button>
        {attemptId===row.attemptId&&<div className="space-y-2">
          {detailError?<p role="alert">{detailError}</p>:!detail?<p role="status">Loading attempt details…</p>:<>
            <p className="text-sm font-semibold">Score: {detail.score===null?"Not scored":detail.score+" / "+detail.total} · Elapsed: {elapsed(detail.elapsedSeconds)}</p>
            {detail.answersAvailable&&<p className="text-sm text-slate-300">Breakdown: {detail.questions.filter(q=>q.selectedOption!==null).length} answered · {detail.questions.filter(q=>q.selectedOption===null).length} unanswered{detail.questions.some(q=>q.isCorrect!==null)?" · "+detail.questions.filter(q=>q.isCorrect===true).length+" correct · "+detail.questions.filter(q=>q.isCorrect===false&&q.selectedOption!==null).length+" incorrect":""}</p>}
            {detail.signals?.length>0&&<div className="rounded-lg border border-amber-500/40 p-3 text-sm"><strong>Integrity review (not proof of cheating)</strong><ul>{detail.signals.map(s=><li key={s.kind}>{s.kind.replaceAll("_"," ")}: {s.count}</li>)}</ul></div>}
            {detail.answersAvailable===false&&<p className="text-sm text-amber-200">Individual answer choices were not retained for this older attempt. The recorded score is preserved; the original choices cannot be reconstructed.</p>}
            {detail.aiAward?<p className="rounded-lg border border-emerald-500/40 p-3 text-sm text-emerald-200">{detail.aiAward.units} AI credits awarded · {time(detail.aiAward.awardedAt)}</p>:
              data.round.state==="closed"&&detail.prizeEligible&&detail.rank===1&&detail.submittedAt&&Number(detail.score)>0&&<section className="space-y-2 rounded-lg border border-cyan-500/50 p-3">
                <h4 className="font-semibold">Manual AI credit award</h4><p className="text-sm text-slate-300">After reviewing this student’s attempt, choose an amount. Credits are additive and do not expire at midnight. Each tied leader must be confirmed separately. Existing plan and daily limits are unchanged.</p>
                <label className="block text-sm">AI credit amount<input aria-label="AI credit amount" type="number" min="1" max="20" step="1" value={units} onChange={e=>setUnits(e.target.value)} disabled={awarding} className="ml-2 w-24 rounded-md border border-slate-600 bg-slate-900 p-2"/></label>
                <button type="button" disabled={awarding} className={button} onClick={()=>void awardAI()}>{awarding?"Confirming award…":"Award AI credits"}</button>
              </section>}
            {awardMessage&&<p role="status" className="text-sm text-cyan-100">{awardMessage}</p>}
            <ol className="space-y-3">{detail.questions.map(q=><li key={q.position} className="rounded-lg border border-slate-700 p-3">
              <p className="font-semibold break-words">{q.position}. {q.prompt}</p><p className="mt-2 text-sm text-slate-300">Selected: {choice(q,q.selectedOption)}</p>
              <p className="text-sm text-slate-300">Correct: {q.correctOption===null?"Available after closing":choice(q,q.correctOption)}</p>
              <p className={"mt-2 text-sm font-semibold "+(q.isCorrect===true?"text-emerald-300":q.isCorrect===false?"text-rose-300":"text-slate-400")}>{q.isCorrect===true?"Correct · 1 mark":q.isCorrect===false?"Incorrect or unanswered · 0 marks":"Not assessed here"}</p>
            </li>)}</ol></>}
        </div>}
      </li>)}</ul>}
      <div className="flex flex-wrap items-center gap-3"><button type="button" className={button} disabled={offset===0||loading||awarding} onClick={()=>setOffset(n=>Math.max(0,n-data.pageSize))}>Previous page</button>
        <span className="text-sm text-slate-300">{data.total?offset+1:0}–{Math.min(offset+data.pageSize,data.total)} of {data.total}</span>
        <button type="button" className={button} disabled={offset+data.pageSize>=data.total||loading||awarding} onClick={()=>setOffset(n=>n+data.pageSize)}>Next page</button></div>
    </>}
  </section>
}
