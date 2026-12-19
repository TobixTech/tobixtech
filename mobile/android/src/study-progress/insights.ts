import {daysUntil,studyStreak} from "./model.ts"

export type Day={day:string;total:number}
export type Summary={exams:number;answered:number;average:number|null;perfect:number;chapters:number;seconds:number}
export type Completion={id:string;exam:string;title:string;answered:number;score:number;total:number}
export const completionSql=`INSERT INTO learning_results
(account,id,exam,title,answered,score,total,day,created) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(account,id) DO NOTHING`
export const summarySql=`SELECT COUNT(*) exams, COALESCE(SUM(answered),0) answered,
 ROUND(AVG(score*100.0/total)) average, COUNT(CASE WHEN score=total AND total>=10 THEN 1 END) perfect,
 (SELECT COUNT(DISTINCT event) FROM study_activity WHERE account=? AND event LIKE 'chapter:%') chapters,
 COALESCE((SELECT seconds FROM learning_time WHERE account=?),0) seconds FROM learning_results WHERE account=?`
export function insights(days:Day[],today:string,stats:Summary){
 const dates=[...new Set(days.map(d=>d.day).filter(d=>(daysUntil(today,d)??-1)>=0))].sort()
 let run=0,longest=0
 dates.forEach((date,i)=>{
   run=i&&daysUntil(date,dates[i-1])===1?run+1:1
   longest=Math.max(longest,run)
 })
 const week=Array.from({length:7},(_,i)=>{
   const date=new Date(Date.parse(today+"T00:00:00Z")-(6-i)*86400000)
   const day=date.toISOString().slice(0,10)
   return {day,label:["Su","Mo","Tu","We","Th","Fr","Sa"][date.getUTCDay()],done:dates.includes(day)}
 })
 const achievements=[
   ["First Step","Finish your first CBT",stats.exams,1],
   ["Rising Star","Answer 100 questions",stats.answered,100],
   ["Dedicated Scholar","Study 7 days in a row",longest,7],
   ["Consistency King","Study 30 days in a row",longest,30],
   ["Exam Master","Answer 1,000 questions",stats.answered,1000],
   ["Perfectionist","Score 100% on a CBT with at least 10 questions",stats.perfect,1],
   ["Bookworm","Complete 20 different chapters",stats.chapters,20]
 ] as const
 const badges=achievements.map(([name,detail,count,target])=>({name,detail,count:Math.min(count,target),target,earned:count>=target}))
 return {...stats,week,badges,longest,streak:studyStreak(dates,today)}
}
export function greeting(hour:number){
 return hour<12?"Good morning":hour<17?"Good afternoon":"Good evening"
}
export function studyTime(seconds:number){
 if(!seconds)return "0 min"
 if(seconds<60)return "<1 min"
 return (seconds>=3600?Math.floor(seconds/3600)+"h ":"")+Math.floor(seconds%3600/60)+" min"
}
