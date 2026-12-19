import {useEffect,useState} from "react"
import type {ExamCatalog} from "../official/exams"
import type {ExamCatalogueRow} from "../cbt/catalogue"
import type {HistoryRow} from "../cbt-history"
import type {CampusContentTransport,CampusSummary} from "./content-screen"

type Feed={exams:ExamCatalogueRow[];news:CampusSummary[];failed:boolean}
export function useHomeFeed(active:boolean,catalog?:ExamCatalog|null,content?:CampusContentTransport){
 const [feed,setFeed]=useState<Feed>()
 const [stamp,setStamp]=useState(0),[reload,refresh]=useState(0)
 const [busy,loading]=useState(false)
 useEffect(()=>{
   if(!active||stamp>Date.now()-180000)return
   const c=new AbortController()
   loading(true)
   void Promise.allSettled([catalog?.page?.({sort:"newest"},c.signal),content?.list("news",c.signal)]).then(([page,news])=>{
     if(c.signal.aborted)return
     setFeed(old=>({
       exams:page.status==="fulfilled"?page.value?.rows.filter(r=>!r.frozen)??[]:old?.exams??[],
       news:news.status==="fulfilled"?news.value??[]:old?.news??[],
       failed:page.status==="rejected"||news.status==="rejected"
     }))
     loading(false);setStamp(Date.now())
   })
   return()=>c.abort()
 },[active,catalog,content,reload,stamp])
 return {feed,busy,reload,refresh:()=>{setStamp(0);refresh(x=>x+1)}}
}
export function recommendations(history:HistoryRow[],exams:ExamCatalogueRow[]){
 const preferred=new Set(history.filter(h=>h.status==="finished").map(h=>h.code.trim().toUpperCase()).filter(Boolean))
 const attempted=new Set(history.map(h=>h.examId))
 return exams.filter(e=>preferred.has(e.code.trim().toUpperCase())&&!attempted.has(e.id)).slice(0,2)
}
