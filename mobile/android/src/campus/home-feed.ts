import {useEffect,useRef,useState} from "react"
import type {ExamCatalog} from "../official/exams"
import type {ExamCatalogueRow} from "../cbt/catalogue"
import type {HistoryRow} from "../cbt-history"
import type {CampusContentTransport,CampusSummary} from "./content-screen"
import {loadHomeFeed} from "./home-feed-model"

type Feed={exams:ExamCatalogueRow[];news:CampusSummary[];failed:boolean}
export function useHomeFeed(active:boolean,catalog?:ExamCatalog|null,content?:CampusContentTransport){
 const [feed,setFeed]=useState<Feed>()
 const stamp=useRef(0),[reload,refresh]=useState(0)
 const [busy,loading]=useState(false)
 useEffect(()=>{
   if(!active||stamp.current>Date.now()-180000)return
   const c=new AbortController()
   loading(true)
   void loadHomeFeed(
     ()=>catalog?.page?.({sort:"newest"},c.signal).then(page=>page.rows.filter(r=>!r.frozen)),
     ()=>content?.list("news",c.signal),
     c.signal,
     patch=>setFeed(old=>({exams:old?.exams??[],news:old?.news??[],failed:false,...patch}))
   ).then(ok=>{
     if(c.signal.aborted)return
     loading(false)
     if(ok)stamp.current=Date.now()
   })
   return()=>c.abort()
 },[active,catalog,content,reload])
 return {feed,busy,reload,refresh:()=>{stamp.current=0;refresh(x=>x+1)}}
}
export function recommendations(history:HistoryRow[],exams:ExamCatalogueRow[]){
 const preferred=new Set(history.filter(h=>h.status==="finished").map(h=>h.code.trim().toUpperCase()).filter(Boolean))
 const attempted=new Set(history.map(h=>h.examId))
 return exams.filter(e=>preferred.has(e.code.trim().toUpperCase())&&!attempted.has(e.id)).slice(0,2)
}
