"use client"
import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Clock3, RefreshCw, Trophy } from "lucide-react"
import { ChallengeHero, ChallengeSteps, ResultCard, ShareControls } from "./challenge-presentation"
import { challengePhase, verifiedResult, type PublicRound } from "./challenge-model"
import styles from "./weekly-cbt.module.css"

type Round=PublicRound
type Status={round:Round;attempt:{deadline:string;submitted_at:string|null}|null;leaderboardReleased?:boolean;result?:{score:number;total:number}|null}
type Attempt={attemptId:string;deadline:string;questions:{position:number;prompt:string;options:string[]}[]}
type Standing={place:number;label:string;score:number}

class ChallengeRequestError extends Error { constructor(message:string, readonly status:number){super(message)} }
async function request(action:string, payload:Record<string,unknown>={}, signal?:AbortSignal) {
  const res=await fetch("/api/unibix/weekly-cbt",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,action}),signal})
  const body=await res.json()
  if(!res.ok)throw new ChallengeRequestError(body.error || "Challenge unavailable.",res.status)
  return body
}

export function WeeklyCbtWeb({dropsEnabled=false,publicRound=null,initialNow=Date.now()}:{dropsEnabled?:boolean;publicRound?:PublicRound|null;initialNow?:number}){
  const [status,setStatus]=useState<Status|null>(null),[attempt,setAttempt]=useState<Attempt|null>(null)
  const [answers,setAnswers]=useState<Record<number,number>>({}),[standings,setStandings]=useState<Standing[]|null>(null)
  const [questionIndex,setQuestionIndex]=useState(0),[refresh,setRefresh]=useState(0)
  const [submitted,setSubmitted]=useState(false),[error,setError]=useState(""),[loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false),[now,setNow]=useState(initialNow),[offset,setOffset]=useState(0)
  const [signedOut,setSignedOut]=useState(false)
  const flight=useRef(false)
  const previousRound=useRef<string|null>(null)
  function sync(v:unknown){if(typeof v==="string"&&Number.isFinite(Date.parse(v)))setOffset(Date.parse(v)-Date.now())}
  useEffect(()=>{
    const c=new AbortController()
    setLoading(true);setError("");setSignedOut(false)
    void request("status",{},c.signal).then(d=>{
      if(c.signal.aborted)return
      if(!d?.round)throw new Error("Could not load the challenge.")
      const identity=d.round.id??d.round.opens_at
      if(previousRound.current&&identity!==previousRound.current){setAttempt(null);setAnswers({});setStandings(null);setQuestionIndex(0)}
      previousRound.current=identity
      sync(d.serverNow);setStatus(d);setSubmitted(Boolean(d.attempt?.submitted_at));setSignedOut(false)
    }).catch(e=>{if(!c.signal.aborted){if(e instanceof ChallengeRequestError&&e.status===401){setStatus(null);setAttempt(null);setAnswers({});setStandings(null);setSubmitted(false);setSignedOut(true)}else setError(e instanceof Error?e.message:"Could not load the challenge.")}})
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
        setSubmitted(true);setAttempt(null);setRefresh(n=>n+1)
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
  const heroRound=status?.round?{...status.round,questionCount:status.round.id===publicRound?.id?publicRound?.questionCount:undefined}:publicRound
  const phase=challengePhase(heroRound,now+offset)
  const title=heroRound?.title??"Weekly CBT Challenge"
  const result=status?.leaderboardReleased&&submitted&&verifiedResult(status.result)?status.result:null
  const inAttempt=!!attempt&&!submitted&&!expired
  const button=styles.secondary
  return <>
    {!inAttempt&&<ChallengeHero round={heroRound??null} now={now+offset}/>}
    {loading&&!inAttempt&&<section className={styles.card}><p role="status">Checking your challenge access…</p></section>}
    {error&&<div className={styles.card}><p role="alert">{error}</p>
      <div className={styles.actions}><button type="button" className={button} disabled={loading||busy} onClick={()=>setRefresh(n=>n+1)}>Check again</button>
        {!status&&<a className={button} href="/uni/account?from=weekly-cbt">Open your student account</a>}</div>
    </div>}
    {signedOut&&!loading&&<section className={styles.card}>
      <h2>{phase==="open"?"Ready to compete?":phase==="ended"?"Check your challenge results":"Get ready for the next round"}</h2>
      <p>Sign in or verify your student email to join. Existing TobixFuoye accounts work here; new students can create a free account.</p>
      <div className={styles.actions}><a className={styles.primary} href="/uni/account?from=weekly-cbt">Sign in or join UniBix <ChevronRight size={17}/></a></div>
    </section>}
    {submitted&&(result?<ResultCard title={title} result={result}/>:<section className={styles.card} role="status">
      <h2>Attempt submitted</h2><p>Your answers were received. Your verified score and shareable scorecard appear after staff release the standings.</p>
    </section>)}
    {expired&&<section className={styles.card}>
      <h2>Time expired</h2><p>No submission has been recorded. Refresh status if you pressed Submit before the deadline.</p>
    </section>}
    {status&&!submitted&&!expired&&!attempt&&<section className={styles.card}>
      <h2>{canEnter?(status.attempt?"Resume your attempt":"Ready to start?"):phase==="ended"?"This round has ended":phase==="upcoming"?"Entries open soon":"Entry is not open right now"}</h2>
      <p>{canEnter?"The timer keeps running if you leave. Resume in this tab to recover answers saved here.":"Practice while you wait for the next open round."}</p>
      <div className={styles.actions}>
        {canEnter?<button type="button" className={styles.primary} disabled={busy} onClick={()=>void run("start")}>{busy?"Opening attempt…":status.attempt?"Resume challenge":"Start challenge"} <ChevronRight size={17}/></button>:<a href="/exam-practice" className={button}>Practise a CBT</a>}
      </div>
    </section>}
    {inAttempt&&attempt&&<section className={styles.quiz}>
      <div className={styles.quizBar}><span>{answered} of {total} answered</span><strong><Clock3 size={16} style={{display:"inline",verticalAlign:"middle"}}/> {seconds?Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0"):"Time is up"}</strong></div>
      <progress className={styles.progress} aria-label="Questions answered" value={answered} max={total||1}/>
      {question&&<fieldset key={question.position} className={styles.card} disabled={busy||!seconds}>
        <legend className="px-2 text-sm font-semibold">Question {questionIndex+1} of {total}</legend>
        <p className={styles.question}>{question.prompt}</p>
        <div className={styles.options}>
          {question.options.map((text,j)=><label key={j} className={styles.option}>
            <input type="radio" name={"q"+question.position} checked={answers[question.position]===j+1} onChange={()=>choose(question.position,j+1)}/><strong>{"ABCD"[j]}</strong><span>{text}</span>
          </label>)}
        </div>
      </fieldset>}
      <div className={styles.actions}>
        <button type="button" className={button} disabled={busy||questionIndex===0} onClick={()=>setQuestionIndex(i=>i-1)}><ChevronLeft size={16}/> Previous</button>
        <button type="button" className={button} disabled={busy||questionIndex>=total-1} onClick={()=>setQuestionIndex(i=>i+1)}>Next question <ChevronRight size={16}/></button>
        {answered<total&&<button type="button" className={button} disabled={busy} onClick={()=>setQuestionIndex(attempt.questions.findIndex(q=>answers[q.position]===undefined))}>First unanswered</button>}
      </div>
      <button type="button" className={styles.primary} disabled={busy||!seconds} onClick={()=>{
        if(seconds&&window.confirm(`${answered} of ${total} answered. Submit your attempt? You cannot change answers after submitting.`))void run("submit")
      }}>{busy?"Submitting…":"Submit answers"}</button>
    </section>}
    {!inAttempt&&<>
      {status&&<div className={styles.actions}>
        <button type="button" className={button} disabled={busy||loading} onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={16}/> Refresh challenge status</button>
        {canViewBoard&&<button className={styles.primary} disabled={busy} onClick={()=>void run("leaderboard")}><Trophy size={17}/> View weekly standings</button>}
        {submitted&&canViewBoard&&dropsEnabled&&<a href="/drops" className={button}>My Drops</a>}
      </div>}
      {canViewBoard&&standings&&<section className={styles.card}><h2>Weekly standings</h2>
        {standings.length?<ol className={styles.leaderboard}>{standings.map((x,i)=><li key={i}><span className={styles.rank}>#{x.place}</span><span>{x.label}</span><strong>{x.score}</strong></li>)}</ol>:<p>No ranked submissions.</p>}
      </section>}
      {!result&&<section className={styles.card}><h2>Bring your coursemates</h2><p>A little competition makes revision better. Send the challenge link to your department group or post it on your WhatsApp status.</p><ShareControls title={title}/></section>}
      <ChallengeSteps/>
    </>}
  </>
}
