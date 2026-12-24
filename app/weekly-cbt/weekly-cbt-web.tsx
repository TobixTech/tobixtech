"use client"
import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Clock3, RefreshCw, Trophy } from "lucide-react"
import { ChallengeHero, ChallengeSteps, ResultCard, ShareControls } from "./challenge-presentation"
import { challengeEntryWindow, challengePhase, verifiedResult, type PublicRound } from "./challenge-model"
import { PublicStandings, StandingsRows } from "./public-standings"
import type { ReleasedStanding } from "@/lib/unibix/weekly-cbt-released"
import styles from "./weekly-cbt.module.css"

type Round=PublicRound
type Track={id:string;title:string;kind:"mixed"|"subject";prizeEligible:boolean;questionCount:number;duration_seconds:number;attempt:{deadline:string;submitted_at:string|null}|null}
type Status={round:Round;tracks?:Track[];trackId?:string;attempt:{deadline:string;submitted_at:string|null}|null;leaderboardReleased?:boolean;result?:{score:number;total:number}|null}
type Attempt={attemptId:string;deadline:string;trackId?:string;answers?:Record<number,number>;questions:{position:number;prompt:string;options:string[]}[]}
type Standing=ReleasedStanding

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
  const [selectedTrack,setSelectedTrack]=useState<string|null>(null)
  const [saveNotice,setSaveNotice]=useState(""),[submissionNote,setSubmissionNote]=useState("")
  const flight=useRef(false),saveQueue=useRef<Promise<void>>(Promise.resolve())
  const answerRef=useRef<Record<number,number>>({})
  const sessionId=useRef<string|null>(null),saveGeneration=useRef(0)
  const expiredCheck=useRef<string|null>(null)
  useEffect(()=>{if(typeof crypto.randomUUID==="function")sessionId.current=crypto.randomUUID()},[])
  const context=()=>({...(selected?.id?{trackId:selected.id}:{}),...(sessionId.current?{sessionId:sessionId.current}:{})})
  const isBuilder=!!status?.tracks?.length
  const selected=status?.tracks?.find(t=>t.id===(selectedTrack??status?.trackId))??status?.tracks?.find(t=>t.kind==="mixed")
  const previousRound=useRef<string|null>(null)
  function sync(v:unknown){if(typeof v==="string"&&Number.isFinite(Date.parse(v)))setOffset(Date.parse(v)-Date.now())}
  useEffect(()=>{
    const c=new AbortController()
    setLoading(true);setError("");setSignedOut(false)
    void request("status",selectedTrack?{trackId:selectedTrack}:{},c.signal).then(d=>{
      if(c.signal.aborted)return
      if(!d?.round)throw new Error("Could not load the challenge.")
      const identity=d.round.id??d.round.opens_at
      if(previousRound.current&&identity!==previousRound.current){setAttempt(null);setAnswers({});answerRef.current={};setStandings(null);setQuestionIndex(0);expiredCheck.current=null}
      previousRound.current=identity
      sync(d.serverNow);setStatus(d);if(d.round.state==="paused"){saveGeneration.current++;setAttempt(null)}setSubmitted(Boolean(d.attempt?.submitted_at));setSignedOut(false)
    }).catch(e=>{if(!c.signal.aborted){if(e instanceof ChallengeRequestError&&selectedTrack&&(e.status===400||e.status===404)){setSelectedTrack(null);setAttempt(null);setAnswers({});answerRef.current={};setStandings(null);setSubmitted(false)}else if(e instanceof ChallengeRequestError&&e.status===401){setStatus(null);setAttempt(null);setAnswers({});setStandings(null);setSubmitted(false);setSignedOut(true)}else setError(e instanceof Error?e.message:"Could not load the challenge.")}})
      .finally(()=>{if(!c.signal.aborted)setLoading(false)})
    const tick=setInterval(()=>setNow(Date.now()),500)
    return()=>{c.abort();clearInterval(tick)}
  },[refresh,selectedTrack])
  async function run(action:"start"|"submit"|"leaderboard"){
    if(flight.current)return
    flight.current=true;setBusy(true);setError("")
    try{
      const v=await request(action,{...context(),...(action==="submit"?{attemptId:attempt?.attemptId,answers:answerRef.current,...(attempt?.trackId?{trackId:attempt.trackId}:{})}:{})})
      sync(v.serverNow)
      if(action==="start"){
        if(v.submittedAt){setSubmitted(true);setAttempt(null);setRefresh(n=>n+1);return}
        if(!v.attemptId||!Array.isArray(v.questions)||!v.questions.length||!Number.isFinite(Date.parse(v.deadline)))throw new Error("Could not load this attempt.")
        const next=v as Attempt
        let restored:Record<number,number>={}
        if(next.trackId&&next.answers&&typeof next.answers==="object"){
          restored=Object.fromEntries(next.questions.flatMap(({position,options})=>{
            const answer=next.answers?.[position]
            return typeof answer==="number"&&Number.isInteger(answer)&&answer>=1&&answer<=options.length?[[position,answer]]:[]
          }))
        } else try{
          const saved=JSON.parse(sessionStorage.getItem("unibix:weekly-cbt:"+next.attemptId)??"null")
          if(saved&&typeof saved==="object")restored=Object.fromEntries(next.questions.flatMap(({position,options})=>{
            const answer=saved[position]
            return Number.isInteger(answer)&&answer>=1&&answer<=options.length?[[position,answer]]:[]
          }))
        }catch{}
        if(next.trackId)setSelectedTrack(next.trackId)
        setAttempt(next);setAnswers(restored);answerRef.current=restored;setSaveNotice("")
        setQuestionIndex(Math.max(0,next.questions.findIndex(q=>restored[q.position]===undefined)))
      }else if(action==="submit"){
        if(!v.submittedAt)throw new Error("Submission not confirmed. Check your attempt before retrying.")
        if(attempt?.trackId&&Object.entries(answerRef.current).some(([k,answer])=>v.answers?.[k]!==answer))setSubmissionNote("Some changes did not reach the server before the deadline. Only previously saved answers count.")
        saveGeneration.current++;setSubmitted(true);setAttempt(null);setRefresh(n=>n+1)
        try{sessionStorage.removeItem("unibix:weekly-cbt:"+attempt?.attemptId)}catch{}
      }
      else if(v.standings===null)setError("The standings have not been released yet.")
      else setStandings(v.standings)
    }catch(e){setError(e instanceof Error?e.message:"Please try again.");if(e instanceof ChallengeRequestError&&e.status===409&&/paused/i.test(e.message))setRefresh(n=>n+1)}
    finally{flight.current=false;setBusy(false)}
  }
  const deadline=Date.parse(attempt?.deadline??status?.attempt?.deadline??status?.round.closes_at??"")
  const seconds=Math.max(0,Math.ceil((deadline-now-offset)/1000))
  const entryEnd=Date.parse(status?.round.closes_at??"")-(status?.attempt?0:(selected?.duration_seconds??status?.round.duration_seconds??0)*1000)
  const canEnter=status?.round.state==="open"&&seconds>0&&now+offset>=Date.parse(status.round.opens_at)&&now+offset<=entryEnd
  const paused=status?.round.state==="paused"
  const expired=!paused&&!submitted&&Boolean(attempt||status?.attempt)&&seconds===0
  const canViewBoard=status?.leaderboardReleased===true
  const question=attempt?.questions[questionIndex]
  const total=attempt?.questions.length??0
  const answered=attempt?.questions.filter(q=>answers[q.position]!==undefined).length??0
  function choose(position:number,value:number){
    if(!attempt||flight.current||!seconds)return
    const next={...answerRef.current,[position]:value}
    answerRef.current=next;setAnswers(next)
    if(attempt.trackId){
      const payload={...context(),trackId:attempt.trackId,attemptId:attempt.attemptId,answers:next}
      setSaveNotice("Saving…")
      const generation=++saveGeneration.current
      saveQueue.current=saveQueue.current.then(async()=>{
        // Coalesce edits queued behind a slow connection. The newest snapshot contains every answer.
        if(generation!==saveGeneration.current)return
        try{const v=await request("save",payload,AbortSignal.timeout(8000));sync(v.serverNow);if(v.submittedAt){if(Object.entries(answerRef.current).some(([k,answer])=>v.answers?.[k]!==answer))setSubmissionNote("Some changes did not reach the server before the deadline. Only previously saved answers count.");setAttempt(null);setSubmitted(true);setRefresh(n=>n+1)}if(generation===saveGeneration.current)setSaveNotice("Saved")}
        catch{if(generation===saveGeneration.current)setSaveNotice("Not yet saved. Your connection may be weak; submit before time runs out.")}
      })
    }else try{sessionStorage.setItem("unibix:weekly-cbt:"+attempt.attemptId,JSON.stringify(next))}catch{}
  }
  const heroRound=status?.round?{...status.round,duration_seconds:selected?.duration_seconds??status.round.duration_seconds,questionCount:selected?.questionCount??status.round.questionCount??(status.round.id===publicRound?.id?publicRound?.questionCount:undefined)}:publicRound
  const phase=challengePhase(heroRound,now+offset)
  const windowTimes=challengeEntryWindow(heroRound)
  const title=(heroRound?.title??"Weekly CBT Challenge")+(selected?" · "+selected.title:"")
  const result=status?.leaderboardReleased&&submitted&&verifiedResult(status.result)?status.result:null
  const inAttempt=!!attempt&&!submitted&&!expired&&!paused&&status?.round.state!=="closed"
  const button=styles.secondary
  function signal(kind:"background"|"foreground"|"copy"){
    if(!attempt?.trackId||!inAttempt)return
    void request("signal",{...context(),trackId:attempt.trackId,attemptId:attempt.attemptId,kind}).catch(()=>{})
  }
  useEffect(()=>{
    if(!attempt?.trackId||!inAttempt)return
    const onVisibility=()=>signal(document.hidden?"background":"foreground")
    document.addEventListener("visibilitychange",onVisibility)
    return()=>document.removeEventListener("visibilitychange",onVisibility)
  },[attempt?.attemptId,inAttempt])
  useEffect(()=>{
    if(!inAttempt&&!paused)return
    let disposed=false
    const check=async()=>{
      if(flight.current||document.hidden)return
      try{
        const v=await request("status",attempt?.trackId?{trackId:attempt.trackId}:selectedTrack?{trackId:selectedTrack}:{},AbortSignal.timeout(8000))
        if(disposed)return
        sync(v.serverNow)
        if(v.round?.state==="paused"){
          saveGeneration.current++;setStatus(v);setAttempt(null);setError("")
        }else if(paused){setStatus(v);setSubmitted(Boolean(v.attempt?.submitted_at));setError("")}
        else if(v.round?.state==="closed"||v.attempt?.submitted_at){
          saveGeneration.current++
          setStatus(v);setSubmitted(Boolean(v.attempt?.submitted_at));setAttempt(null)
          setSubmissionNote("This challenge has ended. Only answers already received by the server count.")
        }
      }catch{/* A temporary network failure never cancels an active attempt. */}
    }
    const timer=window.setInterval(()=>void check(),30_000)
    const onVisibility=()=>{if(!document.hidden)void check()}
    document.addEventListener("visibilitychange",onVisibility)
    return()=>{disposed=true;window.clearInterval(timer);document.removeEventListener("visibilitychange",onVisibility)}
  },[attempt?.attemptId,inAttempt,paused,selectedTrack])
  useEffect(()=>{
    if(!isBuilder||!expired)return
    const key=(attempt?.attemptId??status?.attempt?.deadline??"")
    if(!key||expiredCheck.current===key)return
    expiredCheck.current=key
    // Status seals expired attempts from the last server-saved answers, even after reload.
    setRefresh(n=>n+1)
  },[expired,isBuilder,attempt?.attemptId,status?.attempt?.deadline])
  return <>
    {!inAttempt&&<ChallengeHero round={heroRound??null} now={now+offset}/>}
    {loading&&!inAttempt&&<section className={styles.card}><p role="status">Checking your challenge access…</p></section>}
    {error&&<div className={styles.card}><p role="alert">{error}</p>
      <div className={styles.actions}><button type="button" className={button} disabled={loading||busy} onClick={()=>setRefresh(n=>n+1)}>Check again</button>
        {!status&&<a className={button} href="/uni/account?from=weekly-cbt">Open your student account</a>}</div>
    </div>}
    {signedOut&&!loading&&<section className={styles.card}>
      <h2>{phase==="open"?"Ready to compete?":phase==="ended"?"Check your challenge results":"Get ready for the next round"}</h2>
      <p>{phase==="ended"?"Sign in to see your own verified scorecard. Official released standings can be viewed below without signing in.":"Sign in or verify your student email to join. Existing TobixFuoye accounts work here; new students can create a free account."}</p>
      <div className={styles.actions}><a className={styles.primary} href="/uni/account?from=weekly-cbt">Sign in or join UniBix <ChevronRight size={17}/></a></div>
    </section>}
    {isBuilder&&!inAttempt&&<section className={styles.card}><h2>Choose your challenge track</h2><p>The mixed track is the official competition lane. Subject tracks are separate revision challenges.</p>
      <div className={styles.actions}>{status?.tracks?.map(t=><button key={t.id} type="button" aria-pressed={t.id===selected?.id} className={t.id===selected?.id?styles.primary:styles.secondary} disabled={busy||loading} onClick={()=>{
        if(t.id===selected?.id)return
        setLoading(true);saveGeneration.current++;setSelectedTrack(t.id);setAttempt(null);setAnswers({});answerRef.current={};setSubmitted(false);setStandings(null);setError("");setSaveNotice("");setSubmissionNote("");setQuestionIndex(0)
      }}>{t.title} · {t.questionCount} questions · {Math.ceil(t.duration_seconds/60)} min{t.prizeEligible?" · Official":""}</button>)}</div></section>}
    {submitted&&(result?<ResultCard title={title} result={result}/>:<section className={styles.card} role="status">
      <h2>Attempt submitted</h2><p>{isBuilder?"Your attempt is sealed. Only answers saved to the server before the deadline count.":"Your attempt is recorded. Only answers received before the challenge ended count."} Your verified score and shareable scorecard appear after staff release the standings.</p>{submissionNote&&<p role="alert">{submissionNote}</p>}
    </section>)}
    {expired&&<section className={styles.card}>
      <h2>Time expired</h2><p>{isBuilder?"Your time is up. We’re checking the last answers saved to the server.":"No submission has been recorded. Refresh status if you pressed Submit before the deadline."}</p>
    </section>}
    {status&&!submitted&&!expired&&!attempt&&<section className={styles.card}>
      <h2>{canEnter?(status.attempt?"Resume your attempt":"Ready to start?"):phase==="ended"?"This round has ended":phase==="upcoming"?"Entries open soon":phase==="paused"?"Challenge paused":phase==="entry-closed"?"New entries have closed":"Entry is not open right now"}</h2>
      <p>{canEnter?(isBuilder?"The timer keeps running if you leave. Answers saved to the server will be restored.":"The timer keeps running if you leave. Resume in this tab to recover answers saved here."):phase==="paused"?"Student timers are frozen. New entries and submissions are temporarily paused. Return when staff resumes; saved answers and remaining time are preserved.":phase==="entry-closed"&&windowTimes?("New attempts had to start by "+windowTimes.latestStart+" so each student could receive the full time limit. The round closes at "+windowTimes.closes+". Existing attempts may still finish within their deadlines."):"Practice while you wait for the next open round."}</p>
      {canEnter&&!status.attempt&&windowTimes&&<p className={styles.notice}>Latest start: {windowTimes.latestStart}. Round closes: {windowTimes.closes}.</p>}
      <div className={styles.actions}>
        {paused?<button type="button" className={button} disabled={busy||loading} onClick={()=>setRefresh(n=>n+1)}>Check resume status</button>:canEnter?<button type="button" className={styles.primary} disabled={busy||loading} onClick={()=>void run("start")}>{busy?"Opening attempt…":status.attempt?"Resume challenge":"Start challenge"} <ChevronRight size={17}/></button>:<a href="/exam-practice" className={button}>Practise a CBT</a>}
      </div>
    </section>}
    {inAttempt&&attempt&&<section className={styles.quiz}>
      <div className={styles.quizBar}><span>{answered} of {total} answered</span><strong><Clock3 size={16} style={{display:"inline",verticalAlign:"middle"}}/> {seconds?Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0"):"Time is up"}</strong></div>
      <progress className={styles.progress} aria-label="Questions answered" value={answered} max={total||1}/>
      {attempt.trackId&&<p role="status" aria-live="polite">{saveNotice||"Answers are saved as you go. Switching apps or tabs may be recorded for staff review."}</p>}
      {question&&<fieldset key={question.position} className={styles.card} disabled={busy||!seconds} style={attempt.trackId?{userSelect:"none"}:undefined} onCopy={attempt.trackId?e=>{e.preventDefault();signal("copy")}:undefined}>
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
        {canViewBoard&&(selected?.kind==="subject"?<button className={styles.primary} disabled={busy} onClick={()=>void run("leaderboard")}><Trophy size={17}/> View this track’s standings</button>:<a className={styles.primary} href="#public-standings"><Trophy size={17}/> View weekly standings</a>)}
        {submitted&&canViewBoard&&dropsEnabled&&(!isBuilder||selected?.prizeEligible)&&<a href="/drops" className={button}>My Drops</a>}
      </div>}
      {phase==="ended"&&<PublicStandings key={heroRound?.id??heroRound?.opens_at??"ended"}/>}
      {canViewBoard&&selected?.kind==="subject"&&standings&&<section className={styles.card}><h2>{selected.title} standings</h2><p>Separate revision track. No official competition prizes are assigned here.</p><StandingsRows standings={standings}/></section>}
      {!result&&<section className={styles.card}><h2>Bring your coursemates</h2><p>A little competition makes revision better. Send the challenge link to your department group or post it on your WhatsApp status.</p><ShareControls title={title}/></section>}
      <ChallengeSteps/>
    </>}
  </>
}
