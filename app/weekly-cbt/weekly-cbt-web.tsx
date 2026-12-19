"use client"
import { useEffect, useRef, useState } from "react"

type Round={id?:string;title:string;state:string;opens_at:string;closes_at:string;duration_seconds:number}
type Status={round:Round;attempt:{deadline:string;submitted_at:string|null}|null;leaderboardReleased?:boolean;result?:{score:number;total:number}|null}
type Attempt={attemptId:string;deadline:string;questions:{position:number;prompt:string;options:string[]}[]}
type Standing={place:number;label:string;score:number}

async function request(action:string, payload:Record<string,unknown>={}, signal?:AbortSignal) {
  const res=await fetch("/api/unibix/weekly-cbt",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,action}),signal})
  const body=await res.json()
  if(!res.ok)throw new Error(body.error || "Challenge unavailable.")
  return body
}

export function WeeklyCbtWeb({dropsEnabled=false}:{dropsEnabled?:boolean}){
  const [status,setStatus]=useState<Status|null>(null),[attempt,setAttempt]=useState<Attempt|null>(null)
  const [answers,setAnswers]=useState<Record<number,number>>({}),[standings,setStandings]=useState<Standing[]|null>(null)
  const [questionIndex,setQuestionIndex]=useState(0),[refresh,setRefresh]=useState(0)
  const [submitted,setSubmitted]=useState(false),[error,setError]=useState(""),[loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false),[now,setNow]=useState(Date.now()),[offset,setOffset]=useState(0)
  const flight=useRef(false)
  const previousRound=useRef<string|null>(null)
  function sync(v:unknown){if(typeof v==="string"&&Number.isFinite(Date.parse(v)))setOffset(Date.parse(v)-Date.now())}
  useEffect(()=>{
    const c=new AbortController()
    setLoading(true);setError("")
    void request("status",{},c.signal).then(d=>{
      if(c.signal.aborted)return
      if(!d?.round)throw new Error("Could not load the challenge.")
      const identity=d.round.id??d.round.opens_at
      if(previousRound.current&&identity!==previousRound.current){setAttempt(null);setAnswers({});setStandings(null);setQuestionIndex(0)}
      previousRound.current=identity
      sync(d.serverNow);setStatus(d);setSubmitted(Boolean(d.attempt?.submitted_at))
    }).catch(e=>{if(!c.signal.aborted)setError(e instanceof Error?e.message:"Could not load the challenge.")})
      .finally(()=>{if(!c.signal.aborted)setLoading(false)})
    const tick=setInterval(()=>setNow(Date.now()),500)
    return()=>{c.abort();clearInterval(tick)}
  },[refresh])
  async function run(action:"start"|"submit"|"leaderboard"){
    if(flight.current)return
    flight.current=true;setBusy(true);setError("")
    try{
      const v=await request(action,action==="submit"?{attemptId:attempt?.attemptId,answers}:{})
      sync(v.serverNow)
      if(action==="start"){
        if(!v.attemptId||!Array.isArray(v.questions)||!v.questions.length||!Number.isFinite(Date.parse(v.deadline)))throw new Error("Could not load this attempt.")
        const next=v as Attempt
        let restored:Record<number,number>={}
        try{
          const saved=JSON.parse(sessionStorage.getItem("unibix:weekly-cbt:"+next.attemptId)??"null")
          if(saved&&typeof saved==="object")restored=Object.fromEntries(next.questions.flatMap(({position,options})=>{
            const answer=saved[position]
            return Number.isInteger(answer)&&answer>=1&&answer<=options.length?[[position,answer]]:[]
          }))
        }catch{}
        setAttempt(next);setAnswers(restored)
        setQuestionIndex(Math.max(0,next.questions.findIndex(q=>restored[q.position]===undefined)))
      }else if(action==="submit"){
        if(!v.submittedAt)throw new Error("Submission not confirmed. Check your attempt before retrying.")
        setSubmitted(true)
        try{sessionStorage.removeItem("unibix:weekly-cbt:"+attempt?.attemptId)}catch{}
      }
      else if(v.standings===null)setError("The standings have not been released yet.")
      else setStandings(v.standings)
    }catch(e){setError(e instanceof Error?e.message:"Please try again.")}
    finally{flight.current=false;setBusy(false)}
  }
  const deadline=Date.parse(attempt?.deadline??status?.attempt?.deadline??status?.round.closes_at??"")
  const seconds=Math.max(0,Math.ceil((deadline-now-offset)/1000))
  const entryEnd=Date.parse(status?.round.closes_at??"")-(status?.attempt?0:(status?.round.duration_seconds??0)*1000)
  const canEnter=status?.round.state==="open"&&seconds>0&&now+offset>=Date.parse(status.round.opens_at)&&now+offset<=entryEnd
  const expired=!submitted&&Boolean(attempt||status?.attempt)&&seconds===0
  const canViewBoard=status?.leaderboardReleased??status?.round.state==="closed"
  const question=attempt?.questions[questionIndex]
  const total=attempt?.questions.length??0
  const answered=attempt?.questions.filter(q=>answers[q.position]!==undefined).length??0
  function choose(position:number,value:number){
    if(!attempt||flight.current||!seconds)return
    const next={...answers,[position]:value}
    setAnswers(next)
    try{sessionStorage.setItem("unibix:weekly-cbt:"+attempt.attemptId,JSON.stringify(next))}catch{}
  }
  const button="min-h-11 rounded-xl border px-4 py-2 font-medium hover:bg-muted focus-visible:outline focus-visible:outline-offset-2 disabled:opacity-50"
  return <>
    <header className="rounded-2xl border border-cyan-500/25 bg-cyan-500/5 p-5">
      <h1 className="text-3xl font-bold">{status?.round.title??"Weekly CBT challenge"}</h1>
      {status&&<p className="mt-2 text-sm text-muted-foreground">{Math.ceil(status.round.duration_seconds/60)} minutes · One attempt</p>}
    </header>
    {loading&&<p role="status">Loading challenge…</p>}
    {error&&<div className="space-y-2 rounded-xl border p-4">
      <p role="alert">{error}</p>
      {!status&&<button type="button" className={button} disabled={loading} onClick={()=>setRefresh(n=>n+1)}>Check again</button>}
    </div>}
    {submitted&&<section className="rounded-2xl border bg-card p-5" role="status">
      <h2 className="font-bold">{status?.result?"Your challenge result":"Attempt submitted"}</h2>
      <p className="mt-1 text-muted-foreground">{status?.result?"Your score is "+status.result.score+" of "+status.result.total+".":"Your answers were received. Check here after staff release the standings."}</p>
    </section>}
    {expired&&<section className="rounded-2xl border bg-card p-5">
      <h2 className="font-bold">Time expired</h2><p>No submission has been recorded. Refresh status if you pressed Submit before the deadline.</p>
    </section>}
    {status&&!submitted&&!expired&&!attempt&&<section className="space-y-3 rounded-2xl border bg-card p-5">
      <p>The timer keeps running if you leave. Resume in this tab to recover answers saved here.</p>
      {!canEnter&&<p className="text-muted-foreground">Entry is not open right now.</p>}
      <button className={button} disabled={busy||!canEnter} onClick={()=>void run("start")}>{busy?"Opening attempt…":status.attempt?"Resume challenge":"Start challenge"}</button>
    </section>}
    {attempt&&!submitted&&!expired&&<section className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2 tabular-nums">
        <p>{answered} of {total} answered</p>
        <p>{seconds?"Time left: "+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0"):"Time is up."}</p>
      </div>
      <progress className="block w-full accent-cyan-600" aria-label="Questions answered" value={answered} max={total||1}/>
      {question&&<fieldset key={question.position} className="space-y-2 rounded-2xl border bg-card p-4" disabled={busy||!seconds}>
        <legend className="px-1 font-semibold">Question {questionIndex+1} of {total}</legend>
        <p className="mb-3 font-semibold">{question.prompt}</p>
        {question.options.map((text,j)=><label key={j} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 has-[:checked]:border-cyan-600 has-[:checked]:bg-cyan-500/10">
          <input type="radio" name={"q"+question.position} checked={answers[question.position]===j+1} onChange={()=>choose(question.position,j+1)}/>{text}
        </label>)}
      </fieldset>}
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={busy||questionIndex===0} onClick={()=>setQuestionIndex(i=>i-1)}>Previous</button>
        <button className={button} disabled={busy||questionIndex>=total-1} onClick={()=>setQuestionIndex(i=>i+1)}>Next question</button>
        {answered<total&&<button className={button} disabled={busy} onClick={()=>setQuestionIndex(attempt.questions.findIndex(q=>answers[q.position]===undefined))}>First unanswered</button>}
      </div>
      <button className={button+" bg-cyan-700 text-white hover:bg-cyan-800"} disabled={busy||!seconds} onClick={()=>{
        if(seconds&&window.confirm(`${answered} of ${total} answered. Submit your attempt? You cannot change answers after submitting.`))void run("submit")
      }}>{busy?"Submitting…":"Submit answers"}</button>
    </section>}
    {status&&<div className="flex flex-wrap gap-2">
      <button className={button} disabled={busy||loading} onClick={()=>setRefresh(n=>n+1)}>Refresh challenge status</button>
      {canViewBoard&&<button className={button} disabled={busy} onClick={()=>void run("leaderboard")}>View weekly standings</button>}
      {submitted&&canViewBoard&&dropsEnabled&&<a href="/drops" className={button}>My Drops</a>}
    </div>}
    {canViewBoard&&standings&&<section className="rounded-2xl border bg-card p-5">
      <h2 className="text-xl font-bold">Weekly standings</h2>
      {standings.length?<ol className="mt-3 divide-y">{standings.map((x,i)=><li key={i} className="flex justify-between gap-3 py-3"><span>#{x.place} · {x.label}</span><span className="font-semibold tabular-nums">{x.score}</span></li>)}</ol>:<p>No ranked submissions.</p>}
    </section>}
  </>
}
