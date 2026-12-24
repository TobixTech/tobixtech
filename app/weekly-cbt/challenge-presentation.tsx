"use client"
import { useState } from "react"
import { ArrowUpRight, CheckCircle2, Clock3, Download, GraduationCap, ListChecks, Share2, ShieldCheck, Trophy, Users, CalendarDays } from "lucide-react"
import { challengePhase, challengeUrl, phaseLabel, shareCopy, verifiedResult, wat, whatsAppUrl, type PublicRound } from "./challenge-model"
import styles from "./weekly-cbt.module.css"

type Result = {score:number;total:number}
export function ChallengeHero({round, now, paused=false}:{round:PublicRound|null;now:number;paused?:boolean}) {
  const phase=paused?"unavailable":challengePhase(round,now)
  const showRound=phase!=="unavailable" && round
  const title=showRound?round.title:"The Weekly CBT Challenge"
  return <header className={styles.hero}>
    <div className={styles.heroGrid}>
      <div className={styles.heroCopy}>
        <div className={styles.brand}><span>UniBix</span><i>×</i><span>TobixFuoye</span></div>
        <div className={styles.kicker}><span className={styles.dot}/>{phaseLabel[phase]}</div>
        <h1>{title}</h1>
        <p>Challenge your coursemates. Test your knowledge, make your attempt count and climb the leaderboard.</p>
        <div className={styles.heroBadges}>
          <span><ListChecks size={16}/>{showRound&&round.questionCount?round.questionCount+" questions":"Timed CBT"}</span>
          <span><Clock3 size={16}/>{showRound?Math.ceil(round.duration_seconds/60)+" min":"Time-limited"}</span>
          <span><ShieldCheck size={16}/> One attempt</span><span>Free entry</span>
        </div>
      </div>
      <div className={styles.heroArt} aria-hidden="true"><div className={styles.orbit}/><div className={styles.trophy}><Trophy size={72} strokeWidth={1.5}/></div><span className={styles.artLabel}>CHALLENGE SERIES</span></div>
    </div>
    <div className={styles.heroFooter}>
      <CalendarDays size={19} aria-hidden="true"/>
      <div><strong>{showRound?(phase==="paused"?"Challenge paused":phase==="upcoming"?"Opens":phase==="ended"?"Round closed":phase==="entry-closed"?"New entry closed":"Closes"):"Ready for the next challenge?"}</strong><span>{showRound?(phase==="paused"?"Timers frozen until staff resumes.":wat(phase==="upcoming"?round.opens_at:phase==="ended"&&round.ended_at?round.ended_at:round.closes_at)):"Practice now. Come back when a new round is announced."}</span></div>
      {showRound&&phase==="open"?<span className={styles.liveTag}>LIVE</span>:null}
    </div>
  </header>
}
export function ShareControls({title,result}:{title:string;result?:Result}) {
  const [notice,setNotice]=useState("")
  const data=shareCopy(title,result)
  async function share(){
    setNotice("")
    if(typeof navigator.share==="function"){
      try{await navigator.share(data);return}catch(e){if(e instanceof DOMException&&e.name==="AbortError")return}
    }
    try{await navigator.clipboard.writeText(data.text+"\n"+data.url);setNotice("Link and caption copied. Paste into WhatsApp or your group.")}catch{setNotice("Use the WhatsApp link below, or copy the challenge address.")}
  }
  function download(){
    if(!result||!verifiedResult(result))return
    const c=document.createElement("canvas");c.width=1080;c.height=1350
    const ctx=c.getContext("2d");if(!ctx){setNotice("Scorecard couldn't be created on this device.");return}
    const g=ctx.createLinearGradient(0,0,1080,1350);g.addColorStop(0,"#081b2b");g.addColorStop(1,"#062d43")
    ctx.fillStyle=g;ctx.fillRect(0,0,1080,1350)
    ctx.strokeStyle="#166079";ctx.lineWidth=5;ctx.strokeRect(40,40,1000,1270)
    ctx.textAlign="center";ctx.fillStyle="#55e1ed";ctx.font="bold 49px system-ui, sans-serif";ctx.fillText("UniBix × TobixFuoye",540,155)
    ctx.fillStyle="#d4eaf0";ctx.font="bold 32px system-ui, sans-serif";ctx.fillText("WEEKLY CBT CHALLENGE",540,245)
    // Wrap the actual server-provided round title. Score and destination are fixed, no user identifiers.
    function wrap(text:string,max:number,y:number,line:number){const words=text.split(/\s+/);const rows:string[]=[];let row="";for(const w of words){const candidate=row?row+" "+w:w;if(ctx!.measureText(candidate).width>max&&row){rows.push(row);row=w}else row=candidate}if(row)rows.push(row);const visible=rows.slice(0,3);visible.forEach((value,i)=>{let v=value;if(i===2&&rows.length>3)v+="…";while(ctx!.measureText(v).width>max&&v.length>2)v=v.slice(0,-2)+"…";ctx!.fillText(v,540,y+i*line)})}
    ctx.fillStyle="#ffffff";ctx.font="bold 34px system-ui, sans-serif";wrap(title,880,315,44)
    ctx.fillStyle="#0e4055";ctx.beginPath();ctx.arc(540,650,224,0,Math.PI*2);ctx.fill()
    ctx.strokeStyle="#55e1ed";ctx.lineWidth=14;ctx.beginPath();ctx.arc(540,650,224,-Math.PI/2,Math.PI*2*(result.score/result.total)-Math.PI/2);ctx.stroke()
    ctx.fillStyle="#ffffff";ctx.font="bold 118px system-ui, sans-serif";ctx.fillText(result.score+"/"+result.total,540,680)
    ctx.fillStyle="#a7dbe8";ctx.font="bold 33px system-ui, sans-serif";ctx.fillText("MY SCORE",540,743)
    ctx.fillStyle="#ffffff";ctx.font="bold 60px system-ui, sans-serif";ctx.fillText("Can you beat me?",540,1010)
    ctx.fillStyle="#55e1ed";ctx.font="bold 35px system-ui, sans-serif";ctx.fillText("app.unibix.com.ng/weekly-cbt",540,1115)
    ctx.fillStyle="#c0dbe3";ctx.font="30px system-ui, sans-serif";ctx.fillText("Free challenge • FUOYE students",540,1190)
    const a=document.createElement("a");a.download="unibix-challenge-scorecard.png";a.href=c.toDataURL("image/png");a.click();setNotice("Scorecard generated. Share the downloaded image on your status.")
  }
  return <div className={styles.shareWrap}>
    <div className={styles.actions}>
      <button type="button" className={styles.primary} onClick={()=>void share()}><Share2 size={17}/>{result?"Share my score":"Invite a coursemate"}</button>
      <a className={styles.secondary} href={whatsAppUrl(data.text,data.url)} target="_blank" rel="noopener noreferrer">Share to WhatsApp <ArrowUpRight size={16}/></a>
      {result&&<button type="button" className={styles.secondary} onClick={download}><Download size={17}/> Download scorecard</button>}
    </div>
    {!!notice&&<p role="status" className={styles.notice}>{notice}</p>}
  </div>
}
export function ChallengeSteps(){
  return <section className={styles.steps} aria-labelledby="challenge-rules">
    <h2 id="challenge-rules">How it works</h2>
    <div className={styles.stepGrid}>
      <div><GraduationCap/><strong>01 · Get ready</strong><p>Sign in with your verified FUOYE student account. No paid entry.</p></div>
      <div><Clock3/><strong>02 · Make your attempt</strong><p>One timed sitting. Keep your answers in this tab and submit before the deadline.</p></div>
      <div><Users/><strong>03 · Beat the board</strong><p>Standings and verified scores appear after staff review. Share the challenge with your friends.</p></div>
    </div>
  </section>
}
export function ResultCard({title,result}:{title:string;result:Result}){
  const pct=Math.round(result.score/result.total*100)
  return <section className={styles.resultCard} aria-label="Your verified challenge result">
    <div className={styles.resultBadge}><CheckCircle2 size={16}/> Verified result</div>
    <div className={styles.scoreRow}><div><p>YOUR SCORE</p><strong>{result.score}<span>/{result.total}</span></strong></div><div className={styles.percent}>{pct}%</div></div>
    <h2>Can your coursemates beat you?</h2>
    <p className={styles.resultHint}>Your scorecard contains only your score, the round title and the challenge link. No personal details.</p>
    <ShareControls title={title} result={result}/>
  </section>
}
