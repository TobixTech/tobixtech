"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  ArrowLeft, ArrowRight, Award, BookOpen, CalendarDays, CheckCircle2, Clock3,
  Flame, GraduationCap, Layers3, RefreshCw, ShieldCheck, Sparkles,
  Target, TrendingUp, UserRound, Zap,
} from "lucide-react"
import { EmailGateModal } from "@/components/email-gate-modal"
import { ensureProfile, getDeviceId, getLocalEmail } from "@/lib/user-profile"

type RecordItem = {
  id:string; examId:string; title:string; subject:string; published:boolean
  startedAt:string; submittedAt:string|null; status:string
  percentage:number|null; totalQuestions:number
}
type TopicItem = {topic:string;correct:number;answered:number;accuracy:number}
type StudyData = {
  profile:{name:string|null;level:string|null;faculty:string|null}
  scope:{analyzed:number;totalSavedAttempts:number;recentTopicAttempts:number}
  stats:{completed:number;inProgress:number;answered:number;average:number|null;best:number|null;studyMinutes:number}
  subjects:Array<{subject:string;attempts:number;average:number|null;best:number}>
  recent:RecordItem[]
  topicInsights:{available:boolean;topics:TopicItem[];sampleSize:number}
}
type LoadStatus = "loading"|"ready"|"profile_missing"|"unavailable"

function localDayKey(raw:string|Date) {
  const date = new Date(raw)
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`
}
function dateLabel(raw:string){
  const date=new Date(raw)
  return Number.isNaN(date.getTime())?"Unknown date":date.toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})
}
function pct(raw:number|null){return raw===null?"—":`${raw.toFixed(1)}%`}

export default function StudyProgressPage(){
  const [data,setData] = useState<StudyData|null>(null)
  const [status,setStatus] = useState<LoadStatus>("loading")
  const [error,setError] = useState("")
  const [modal,setModal] = useState(false)
  const [refresh,setRefresh] = useState(0)

  const load=useCallback(async()=>{
    const email=getLocalEmail()
    if(!email){setStatus("profile_missing");return}
    setStatus("loading");setError("")
    try{
      const response=await fetch("/api/exam-practice/progress",{
        method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
        body:JSON.stringify({deviceId:getDeviceId(),email}),
      })
      const body=await response.json()
      if(!response.ok){
        setStatus(response.status===401||response.status===404?"profile_missing":"unavailable")
        setError(body.error||"Unable to load your progress")
        return
      }
      setData(body as StudyData);setStatus("ready")
    }catch{
      setStatus("unavailable")
      setError("Your progress could not load. Check your connection and try again.")
    }
  },[])
  useEffect(()=>{void load()},[load,refresh])

  const completed=useMemo(()=>data?.recent.filter(r=>r.status==="submitted")??[],[data])
  const last7=useMemo(()=>{
    const counts=new Map<string,number>()
    for(const a of completed){
      const key=localDayKey(a.submittedAt||a.startedAt)
      counts.set(key,(counts.get(key)||0)+1)
    }
    const today=new Date()
    return Array.from({length:7},(_,index)=>{
      const day=new Date(today.getFullYear(),today.getMonth(),today.getDate()-(6-index))
      return {key:localDayKey(day),label:day.toLocaleDateString(undefined,{weekday:"short"}),
        count:counts.get(localDayKey(day))||0}
    })
  },[completed])
  const activeDays=last7.filter(day=>day.count>0).length
  const completedThisWeek=last7.reduce((sum,day)=>sum+day.count,0)
  const goal=3
  const recentScores=completed.filter(r=>r.percentage!==null).slice(0,8).reverse()
  const weakTopics=(data?.topicInsights.topics??[]).filter(t=>t.answered>=3 && t.accuracy<70).slice(0,5)
  const strongTopics=(data?.topicInsights.topics??[]).filter(t=>t.answered>=3 && t.accuracy>=70).slice(-3).reverse()
  const latestUnfinished=data?.recent.find(r=>r.status==="in_progress"&&r.published&&r.totalQuestions>0)
  const achievements=[
    {name:"First steps",description:"Complete your first CBT",earned:(data?.stats.completed??0)>=1,icon:GraduationCap},
    {name:"Consistency",description:"Complete 5 practice exams",earned:(data?.stats.completed??0)>=5,icon:Flame},
    {name:"Strong result",description:"Score 80% or higher",earned:(data?.stats.best??0)>=80,icon:Award},
    {name:"Study habit",description:"Practice on 3 days this week",earned:activeDays>=3,icon:CalendarDays},
  ]

  return <main className="min-h-screen bg-[#f4f7f9] px-4 pb-32 pt-28 text-slate-950 dark:bg-[#070e18] dark:text-slate-100 lg:pt-36 sm:px-6">
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/exam-practice" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-800 hover:text-cyan-600 dark:text-cyan-300">
          <ArrowLeft size={17}/> Study home
        </Link>
        <button type="button" onClick={()=>setRefresh(v=>v+1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold dark:border-slate-800 dark:bg-slate-900">
          <RefreshCw size={16}/> Refresh records
        </button>
      </div>

      <header className="relative mt-4 overflow-hidden rounded-[2rem] bg-[#061c2d] px-6 py-10 text-white sm:px-10 sm:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-40 h-[25rem] w-[25rem] rounded-full bg-cyan-400/20 blur-3xl"/>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-44 left-10 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl"/>
        <div className="relative z-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold tracking-wide text-cyan-200"><Sparkles size={15}/> Your personal study dashboard</p>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">{data?.profile.name ? `Keep going, ${data.profile.name.split(" ")[0]}.` : "Your progress, in focus."}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Every completed practice exam adds to your record. Track your scores, see what needs revision and choose what to study next.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-cyan-100/80">
            <span className="inline-flex items-center gap-2"><ShieldCheck size={15}/> Linked to your existing student profile</span>
            <span className="inline-flex items-center gap-2"><UserRound size={15}/> {data?.profile.level||"Student study record"}</span>
          </div>
        </div>
      </header>

      {status==="loading"&&<div className="mt-7 grid gap-4 sm:grid-cols-4" role="status" aria-label="Loading your progress">
        {[1,2,3,4].map(i=><div key={i} className="h-32 animate-pulse rounded-2xl bg-white dark:bg-slate-900"/>)}
      </div>}
      {(status==="profile_missing"||status==="unavailable")&&<section className="mt-7 rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-bold">{status==="profile_missing"?"Connect your student profile":"Progress is temporarily unavailable"}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {error||"Use your existing TobixFuoye student registration or recovery modal to connect the device profile you use for classic CBT."}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={()=>setModal(true)} className="min-h-12 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white">
            Register or reconnect
          </button>
          <button type="button" onClick={()=>setRefresh(x=>x+1)} className="min-h-12 rounded-xl border border-slate-300 px-5 text-sm font-semibold dark:border-slate-700">Try again</button>
        </div>
      </section>}
      {status==="ready"&&data&&<>
        <section className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Your CBT statistics">
          {[
            {name:"Completed tests",value:data.stats.completed.toLocaleString(),icon:CheckCircle2,foot:"Recent saved records"},
            {name:"Average score",value:pct(data.stats.average),icon:Target,foot:"Completed tests"},
            {name:"Personal best",value:pct(data.stats.best),icon:Trophy,foot:"Highest recorded score"},
            {name:"Questions answered",value:data.stats.answered.toLocaleString(),icon:BookOpen,foot:"Completed sessions"},
          ].map((metric,i)=>{
            const Icon=metric.icon
            return <div key={metric.name} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_16px_42px_-33px_rgba(2,32,47,.4)] dark:border-slate-800 dark:bg-[#0e1b2c] sm:p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-800 dark:bg-cyan-400/10 dark:text-cyan-200"><Icon size={19}/></span>
              <p className="mt-4 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">{metric.value}</p>
              <p className="mt-1 text-sm font-semibold">{metric.name}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{metric.foot}</p>
            </div>
          })}
        </section>
        {data.scope.totalSavedAttempts>data.scope.analyzed&&<p className="mt-3 text-xs text-slate-500">Showing performance for your latest {data.scope.analyzed} of {data.scope.totalSavedAttempts} saved attempts.</p>}
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,.85fr)]">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0e1b2c] sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-bold"><TrendingUp size={20} className="text-cyan-700 dark:text-cyan-300"/> Score journey</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">Last {recentScores.length} finished tests</span>
            </div>
            {recentScores.length? <div className="mt-6 flex h-48 items-end gap-2 border-b border-slate-200 pb-2 dark:border-slate-700" role="img" aria-label={`Scores from recent tests, oldest to newest: ${recentScores.map(s=>pct(s.percentage)).join(", ")}`}>
              {recentScores.map((item,i)=><div key={item.id} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" title={`${item.title}: ${pct(item.percentage)}`}>
                <span className="text-[10px] font-semibold tabular-nums text-slate-500 dark:text-slate-300">{Math.round(item.percentage??0)}%</span>
                <div className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-cyan-700 to-cyan-300 transition-[height] duration-500" style={{height:`${Math.max(3,item.percentage??0)}%`}}/>
              </div>)}
            </div>:<p className="mt-8 text-sm text-slate-500">Complete a CBT to see your score trend here.</p>}
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
              <span><strong className="text-slate-950 dark:text-white">{data.stats.studyMinutes}</strong> minutes in completed tests</span>
              <span><strong className="text-slate-950 dark:text-white">{data.stats.inProgress}</strong> unfinished</span>
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0e1b2c] sm:p-7">
            <h2 className="flex items-center gap-2 text-lg font-bold"><CalendarDays size={20} className="text-cyan-700 dark:text-cyan-300"/> This week's rhythm</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">A goal of {goal} completed exams over seven days. Counted from your recent saved activity.</p>
            <div className="mt-6 flex items-center justify-between gap-3">
              <div><strong className="text-3xl font-bold tabular-nums">{Math.min(completedThisWeek,goal)} / {goal}</strong><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Weekly goal</p></div>
              <span className="rounded-full bg-cyan-50 px-3 py-2 text-xs font-bold text-cyan-900 dark:bg-cyan-400/10 dark:text-cyan-200">{activeDays} active days</span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700"><div className="h-full rounded-full bg-cyan-600 transition-[width]" style={{width:`${Math.min(100,completedThisWeek/goal*100)}%`}}/></div>
            <div className="mt-5 grid grid-cols-7 gap-2">
              {last7.map(day=><div key={day.key} className="text-center">
                <div title={`${day.count} tests on ${day.key}`} className={`mx-auto flex h-9 w-full max-w-12 items-center justify-center rounded-lg text-xs font-bold ${day.count?"bg-cyan-700 text-white dark:bg-cyan-500 dark:text-slate-950":"bg-slate-100 text-slate-400 dark:bg-slate-800"}`}>{day.count||"·"}</div>
                <span className="mt-1 block text-[10px] text-slate-500 dark:text-slate-400">{day.label}</span>
              </div>)}
            </div>
          </section>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0e1b2c] sm:p-7">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Target size={20} className="text-cyan-700 dark:text-cyan-300"/> Topics to revisit</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">Based on answered questions from up to {data.topicInsights.sampleSize} recent completed tests. Topics with at least 3 answers are included.</p>
            {!data.topicInsights.available&&<p className="mt-5 text-sm text-amber-700 dark:text-amber-300">Topic analysis is unavailable right now. Your overall scores are still saved.</p>}
            {data.topicInsights.available && (weakTopics.length? <div className="mt-5 space-y-4">{weakTopics.map(topic=><div key={topic.topic}>
              <div className="flex items-center justify-between gap-3 text-sm"><span className="font-semibold">{topic.topic}</span><span className="text-xs font-bold tabular-nums text-amber-700 dark:text-amber-300">{topic.accuracy}% · {topic.correct}/{topic.answered}</span></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-amber-400" style={{width:`${topic.accuracy}%`}}/></div>
            </div>)}</div> : <p className="mt-5 text-sm leading-6 text-slate-600 dark:text-slate-300">{data.stats.completed?"No weak topics identified with enough recent answers yet. Keep practising to refine your results.":"No completed practice exams yet. Your topic insights will appear after you submit tests."}</p>)}
            <Link href="/exam-practice/bookmarks" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-cyan-800 dark:text-cyan-300">Review saved questions <ArrowRight size={16}/></Link>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0e1b2c] sm:p-7">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Layers3 size={20} className="text-cyan-700 dark:text-cyan-300"/> Subject performance</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Average and best scores by subject, from your completed exams.</p>
            {data.subjects.length?<div className="mt-5 space-y-4">{data.subjects.slice(0,6).map(subject=><div key={subject.subject} className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
              <p className="truncate text-sm font-bold">{subject.subject}</p>
              <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{subject.attempts} tests</span><span>Average <strong className="text-slate-900 dark:text-white">{pct(subject.average)}</strong></span><span>Best <strong className="text-slate-900 dark:text-white">{pct(subject.best)}</strong></span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-cyan-600" style={{width:`${Math.max(0,Math.min(100,subject.average??0))}%`}}/></div>
            </div>)}</div>:<p className="mt-5 text-sm text-slate-500">Your subject stats will grow as you complete exams.</p>}
          </section>
        </div>

        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0e1b2c] sm:p-7">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Award size={20} className="text-cyan-700 dark:text-cyan-300"/> Learning milestones</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Small wins, calculated from your actual saved performance.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {achievements.map(a=>{const Icon=a.icon;return <div key={a.name} className={`rounded-xl border p-4 ${a.earned?"border-cyan-200 bg-cyan-50 dark:border-cyan-500/30 dark:bg-cyan-500/10":"border-slate-200 bg-slate-50 opacity-65 dark:border-slate-700 dark:bg-slate-800"}`}>
              <Icon size={21} className={a.earned?"text-cyan-800 dark:text-cyan-300":"text-slate-400"}/>
              <p className="mt-3 text-sm font-bold">{a.name}</p>
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{a.description}</p>
              <p className="mt-2 text-xs font-bold">{a.earned?"Unlocked":"Not yet"}</p>
            </div>})}
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0e1b2c] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="flex items-center gap-2 text-lg font-bold"><Clock3 size={20} className="text-cyan-700 dark:text-cyan-300"/> Recent sessions</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">All results are connected to this student profile.</p></div>
            <Link href="/exam-practice/attempts" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-800 dark:text-cyan-300">Full history <ArrowRight size={16}/></Link>
          </div>
          {latestUnfinished&&<Link href={`/exam-practice/${latestUnfinished.examId}?attempt=${latestUnfinished.id}`} className="mt-5 flex min-h-16 items-center justify-between gap-4 rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-cyan-950 dark:border-cyan-500/30 dark:bg-cyan-400/10 dark:text-cyan-100">
            <span><span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide"><Zap size={15}/> Continue where you stopped</span><span className="mt-1 block text-sm font-semibold">{latestUnfinished.title}</span></span>
            <ArrowRight size={18}/>
          </Link>}
          {data.recent.length?<div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
            {data.recent.slice(0,6).map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="min-w-0"><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{dateLabel(item.startedAt)} · {item.status==="submitted"?"Completed":"In progress"}</p></div>
              <div className="flex items-center gap-3">
                {item.percentage!==null&&<span className="text-sm font-extrabold tabular-nums">{pct(item.percentage)}</span>}
                {item.published&&item.totalQuestions>0
                  ? <Link href={`/exam-practice/${item.examId}?attempt=${item.id}`} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-bold text-cyan-800 dark:border-slate-700 dark:text-cyan-300">{item.status==="submitted"?"Review":"Resume"} <ArrowRight size={14}/></Link>
                  : <span className="text-xs text-slate-500">Exam unavailable</span>}
              </div>
            </div>)}
          </div>:<p className="mt-5 text-sm text-slate-500">No previous exam records yet. Your first completed test will appear here.</p>}
        </section>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/exam-practice" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white hover:bg-cyan-700">Explore practice exams <ArrowRight size={17}/></Link>
          <Link href="/exam-practice/bookmarks" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-300 px-5 text-sm font-semibold dark:border-slate-700">Saved questions</Link>
        </div>
        <p className="mt-6 text-xs leading-6 text-slate-500 dark:text-slate-400">This dashboard uses the existing device-linked student profile, not a separate Supabase Auth login. It is not verified cross-device syncing. Topic analysis covers recent attempts; the other summaries cover up to {data.scope.analyzed} records. No official university grades are shown.</p>
      </>}
    </div>
    {modal && <EmailGateModal context="exam" onComplete={()=>{
      setModal(false)
      // Reconnect the recovered student record before requesting its statistics.
      void ensureProfile().finally(()=>setRefresh(x=>x+1))
    }}/>}
  </main>
}
