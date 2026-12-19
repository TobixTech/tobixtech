import type {HistoryRow} from "../cbt-history"
import type {SavedPractice} from "../offline-cbt/model"
import type {Guide,StudyProgress} from "../study/model"
export type ResumeRow=
 | {kind:"cbt";id:string;examId:string;title:string;label:string}
 | {kind:"offline";id:string;title:string;label:string;started:boolean}
 | {kind:"guide";id:string;title:string;label:string;chapter:number;total:number}
export function resumeRows(timed:HistoryRow[],practice:SavedPractice[],reading:StudyProgress[],saved:Guide[]):ResumeRow[]{
 const rows:ResumeRow[]=[]
 const attempt=timed.filter(v=>v.resumable&&v.status==="in-progress").sort((a,b)=>Date.parse(b.startedAt)-Date.parse(a.startedAt))[0]
 if(attempt)rows.push({kind:"cbt",id:attempt.attemptId,examId:attempt.examId,title:attempt.title,label:"Resume timed CBT"})
 const local=practice.find(v=>!v.progress.finished&&(v.progress.cursor>0||Object.keys(v.progress.answers).length>0))
 if(local)rows.push({kind:"offline",id:local.pack.id,title:local.pack.title,label:"Resume offline CBT",started:true})
 else{
   const downloaded=practice.find(v=>!v.progress.finished)
   if(downloaded)rows.push({kind:"offline",id:downloaded.pack.id,title:downloaded.pack.code+" saved offline",
     label:downloaded.pack.questionCount+" questions · works without data",started:false})
 }
 for(const entry of reading){
   const known=saved.find(x=>x.id===entry.id)
   const total=entry.chapterCount??known?.chapters.length
   const title=entry.title??known?.title
   // Don't guess completion from legacy entries that have no known chapter count.
   if(total&&title&&entry.chapter<total-1){
     rows.push({kind:"guide",id:entry.id,title,label:"Continue reading · Chapter "+(entry.chapter+1)+" of "+total,chapter:entry.chapter+1,total})
     break
   }
 }
 return rows
}
