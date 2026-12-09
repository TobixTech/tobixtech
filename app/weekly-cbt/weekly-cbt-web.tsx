"use client"
import { useEffect, useRef, useState } from "react"

type Round={title:string;state:string;opens_at:string;closes_at:string;duration_seconds:number}
type Status={round:Round;attempt:{deadline:string;submitted_at:string|null}|null}
type Attempt={attemptId:string;deadline:string;questions:{position:number;prompt:string;options:string[]}[]}
type Standing={place:number;label:string;score:number}

async function request(action:string, payload:Record<string,unknown>={}, signal?:AbortSignal) {
  const res=await fetch("/api/unibix/weekly-cbt",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,action}),signal})
  const body=await res.json()
  if(!res.ok)throw new Error(body.error || "Challenge unavailable.")
  return body
}

export function WeeklyCbtWeb(){
  const [status,setStatus]=useState<Status|null>(null),[attempt,setAttempt]=useState<Attempt|null>(null)
  const [answers,setAnswers]=useState<Record<number,number>>({}),[standings,setStandings]=useState<Standing[]|null>(null)
  const [submitted,setSubmitted]=useState(false),[error,setError]=useState(""),[loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false),[now,setNow]=useState(Date.now()),[offset,setOffset]=useState(0)
  const flight=useRef(false)
  function sync(v:unknown){if(typeof v==="string"&&Number.isFinite(Date.parse(v)))setOffset(Date.parse(v)-Date.now())}
  useEffect(()=>{
    const c=new AbortController()
    void request("status",{},c.signal).then(d=>{if(!c.signal.aborted){sync(d.serverNow);setStatus(d);setSubmitted(Boolean(d.attempt?.submitted_at))}},e=>{if(!c.signal.aborted)setError(e.message)})
      .finally(()=>{if(!c.signal.aborted)setLoading(false)})
    const tick=setInterval(()=>setNow(Date.now()),500)
    return()=>{c.abort();clearInterval(tick)}
  },[])
  async function run(action:"start"|"submit"|"leaderboard"){
    if(flight.current)return
    flight.current=true;setBusy(true);setError("")
    try{
      const v=await request(action,action==="submit"?{attemptId:attempt?.attemptId,answers}:{})
      sync(v.serverNow)
      if(action==="start")setAttempt(v)
      else if(action==="submit")setSubmitted(Boolean(v.submittedAt))
      else if(v.standings===null)setError("The standings have not been released yet.")
      else setStandings(v.standings)
    }catch(e){setError(e instanceof Error?e.message:"Please try again.")}
    finally{flight.current=false;setBusy(false)}
  }
  const deadline=Date.parse(attempt?.deadline??status?.attempt?.deadline??status?.round.closes_at??"")
  const seconds=Math.max(0,Math.ceil((deadline-now-offset)/1000))
  const entryEnd=Date.parse(status?.round.closes_at??"")-(status?.attempt?0:(status?.round.duration_seconds??0)*1000)
  const canEnter=status?.round.state==="open"&&seconds>0&&now+offset>=Date.parse(status.round.opens_at)&&now+offset<=entryEnd
  const button="rounded-lg border border-current px-4 py-2 font-medium disabled:opacity-50"
  return <>
    <h1 className="text-3xl font-bold">{status?.round.title??"Weekly CBT challenge"}</h1>
    {loading&&<p>Loading challenge…</p>}
    {error&&<p role="alert">{error}</p>}
    {submitted&&<p role="status">Submitted. Results will be reviewed after the round.</p>}
    {status&&!submitted&&!attempt&&<section className="space-y-3">
      <p>One online attempt. The timer keeps running if you leave and unsent answers won’t survive a refresh.</p>
      {!canEnter&&<p>Entry is not open right now.</p>}
      <button className={button} disabled={busy||!canEnter} onClick={()=>void run("start")}>{status.attempt?"Resume challenge":"Start challenge"}</button>
    </section>}
    {attempt&&!submitted&&<section className="space-y-5">
      <p>{seconds?"Time left: "+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0"):"Time is up."}</p>
      {attempt.questions.map((q,i)=><fieldset key={q.position} className="space-y-2 rounded-xl border p-4" disabled={busy||!seconds}>
        <legend className="px-1 font-semibold">{i+1}. {q.prompt}</legend>
        {q.options.map((text,j)=><label key={j} className="flex gap-3"><input type="radio" name={"q"+q.position} checked={answers[q.position]===j+1} onChange={()=>setAnswers(a=>({...a,[q.position]:j+1}))}/>{text}</label>)}
      </fieldset>)}
      <button className={button} disabled={busy} onClick={()=>{if(!seconds||window.confirm("Submit your answers? You cannot change them afterwards."))void run("submit")}}>{seconds?"Submit answers":"Check submission"}</button>
    </section>}
    {status&&<button className={button} disabled={busy} onClick={()=>void run("leaderboard")}>View weekly standings</button>}
    {standings&&<section><h2 className="text-xl font-bold">Weekly standings</h2>{standings.length?<ol className="mt-3 space-y-2">{standings.map(x=><li key={x.label}>{x.place}. {x.label}: {x.score}</li>)}</ol>:<p>No ranked submissions.</p>}</section>}
  </>
}
