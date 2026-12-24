"use client"
import { useEffect, useState } from "react"
import { RefreshCw, Trophy } from "lucide-react"
import { verifiedResult } from "./challenge-model"
import type { ReleasedStanding } from "@/lib/unibix/weekly-cbt-released"
import styles from "./weekly-cbt.module.css"

type PublicResult={roundTitle:string;standings:ReleasedStanding[];rewards:{aiAwardedCount:number;airtimeAssignedCount:number}}
type State={kind:"loading"|"hidden"|"error"}|{kind:"released";value:PublicResult}
const whole=(x:unknown,min:number,max:number):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=min&&x<=max
const safeMask=(label:unknown)=>typeof label==="string"&&/^[A-Z][a-z]•••$/.test(label)?label:"•••••"
function decode(value:any):PublicResult|null {
  if(value?.released===false)return null
  if(value?.released!==true||typeof value.roundTitle!=="string"||!value.roundTitle.trim()||value.roundTitle.length>160||
    !Array.isArray(value.standings)||value.standings.length>100||
    !whole(value.rewards?.aiAwardedCount,0,1000000)||!whole(value.rewards?.airtimeAssignedCount,0,30))throw new Error("Results unavailable")
  const standings=value.standings.map((row:any):ReleasedStanding=>{
    if(!row||typeof row!=="object"||!verifiedResult({score:row.score,total:row.total})||!whole(row.place,1,10)||
      (row.aiCreditsAwarded!==null&&(!whole(row.aiCreditsAwarded,1,20)||row.place!==1||row.score===0)))throw new Error("Results unavailable")
    return {place:row.place,label:safeMask(row.label),score:row.score,total:row.total,aiCreditsAwarded:row.aiCreditsAwarded}
  })
  if(standings.filter((row:ReleasedStanding)=>row.aiCreditsAwarded!==null).length>value.rewards.aiAwardedCount)throw new Error("Results unavailable")
  return {roundTitle:value.roundTitle,standings,rewards:{aiAwardedCount:value.rewards.aiAwardedCount,airtimeAssignedCount:value.rewards.airtimeAssignedCount}}
}

export function StandingsRows({standings}:{standings:ReleasedStanding[]}){
  // Only an explicitly masked label is ever rendered, even if a stale endpoint returns other data.
  const valid=standings.filter(row=>verifiedResult(row)&&whole(row.place,1,10))
  return valid.length?<ol className={styles.leaderboard} aria-label="Released standings">
    {valid.map((row,i)=><li key={i} data-first={row.place===1?"true":undefined}>
      <span className={styles.rank} aria-label={"Rank "+row.place}>#{row.place}</span>
      <div className={styles.standingName}>
        <span aria-label={safeMask(row.label)==="•••••"?"Anonymous student":undefined}>{safeMask(row.label)}</span>
        {row.place===1&&row.score>0&&whole(row.aiCreditsAwarded,1,20)&&<small className={styles.rewardBadge}><Trophy size={13} aria-hidden="true"/> {row.aiCreditsAwarded} AI credits awarded</small>}
      </div>
      <strong className={styles.standingScore} aria-label={row.score+" out of "+row.total}>{row.score}<small>/{row.total}</small></strong>
    </li>)}
  </ol>:<p>No ranked submissions were released.</p>
}

export function PublicStandings(){
  const [state,setState]=useState<State>({kind:"loading"}),[refresh,setRefresh]=useState(0)
  useEffect(()=>{
    let disposed=false
    let active:AbortController|null=null
    const check=async()=>{
      if(document.hidden||active)return
      const controller=new AbortController()
      active=controller
      const timeout=window.setTimeout(()=>controller.abort(),10000)
      try{
        const response=await fetch("/api/unibix/weekly-cbt/public-results",{method:"GET",cache:"no-store",credentials:"omit",signal:controller.signal})
        if(!response.ok)throw new Error("Results unavailable")
        const result=decode(await response.json())
        if(!disposed)setState(result?{kind:"released",value:result}:{kind:"hidden"})
      }catch{if(!disposed)setState({kind:"error"})}
      finally{window.clearTimeout(timeout);active=null}
    }
    void check()
    // Refresh modestly while the page is visible so withdrawal, publication and real awards update.
    const timer=window.setInterval(()=>void check(),60000)
    const visible=()=>{if(!document.hidden)void check()}
    document.addEventListener("visibilitychange",visible)
    return()=>{disposed=true;active?.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",visible)}
  },[refresh])
  const result=state.kind==="released"?state.value:null
  return <section id="public-standings" className={styles.card} aria-labelledby="public-standings-title">
    <div className={styles.standingsHeader}>
      <div><p className={styles.standingsEyebrow}><Trophy size={15} aria-hidden="true"/> OFFICIAL CHALLENGE</p>
        <h2 id="public-standings-title">Public leaderboard</h2></div>
      <button type="button" className={styles.secondary} disabled={state.kind==="loading"} onClick={()=>{setState({kind:"loading"});setRefresh(n=>n+1)}}><RefreshCw size={16} aria-hidden="true"/> Refresh results</button>
    </div>
    {state.kind==="loading"&&<p role="status">Checking whether staff have released the standings…</p>}
    {state.kind==="hidden"&&<p role="status">The official standings have not been released yet. Staff review the results before publishing them here.</p>}
    {state.kind==="error"&&<p role="alert">Could not verify the released standings. Try refreshing.</p>}
    {result&&<>
      <p>{result.roundTitle} · Staff-released results. Students’ names are partially hidden for privacy. Tied scores share a rank.</p>
      <StandingsRows standings={result.standings}/>
      <div className={styles.rewardSummary}>
        <h3>Reward status</h3>
        {result.rewards.aiAwardedCount>0&&<p>{result.rewards.aiAwardedCount} verified AI credit {result.rewards.aiAwardedCount===1?"award":"awards"} recorded.</p>}
        {result.rewards.airtimeAssignedCount>0&&<p>Airtime assigned to {result.rewards.airtimeAssignedCount} {result.rewards.airtimeAssignedCount===1?"recipient":"recipients"}. Delivery is not confirmed here.</p>}
        {result.rewards.aiAwardedCount===0&&result.rewards.airtimeAssignedCount===0&&<p>No reward assignment has been confirmed yet.</p>}
      </div>
      <p className={styles.notice}>Sign in for your own verified scorecard. Subject tracks are separate revision standings, not the official competition.</p>
    </>}
  </section>
}
