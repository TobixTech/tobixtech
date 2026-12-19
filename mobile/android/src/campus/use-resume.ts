import {useEffect,useRef,useState} from "react"
import {AppState} from "react-native"
import {useSQLiteContext} from "expo-sqlite"
import {parseCbtHistory,type HistoryRow,type CbtHistoryRequest} from "../cbt-history"
import {readValue} from "../local"
import {openOfflineCbtStorage} from "../offline-cbt/store"
import {decodeSavedGuides,decodeStudyProgress,savedGuideKey,studyProgressKey} from "../study/model"
import {resumeRows,type ResumeRow} from "./resume-model"
export function useResume(account:string,visible:boolean,history?:CbtHistoryRequest,refreshId=0,page=""){
 const db=useSQLiteContext()
 const last=useRef("")
 const [snapshot,setSnapshot]=useState<{account:string;rows:ResumeRow[];online?:HistoryRow[]}>()
 useEffect(()=>{
   const previous=last.current
   last.current=page
   if(!visible)return
   let current:AbortController|undefined
   const refresh=()=>{
     current?.abort()
     const c=new AbortController();current=c
     const local=Promise.all([
       Promise.resolve().then(()=>openOfflineCbtStorage(db,account).read()).catch(()=>[]),
       readValue(db,studyProgressKey).then(decodeStudyProgress).catch(()=>[]),
       readValue(db,savedGuideKey).then(decodeSavedGuides).catch(()=>[]),
     ])
     // Offline rows need not wait for a slow or absent network.
     void local.then(([packs,reading,guides])=>{if(!c.signal.aborted)setSnapshot({account,rows:resumeRows([],packs,reading,guides)})})
     if(history){
       const timed=Promise.resolve().then(()=>history(c.signal)).then(parseCbtHistory).catch(()=>[])
       void Promise.all([timed,local]).then(([online,[packs,reading,guides]])=>{if(!c.signal.aborted)setSnapshot({account,online,rows:resumeRows(online,packs,reading,guides)})})
     }
   }
   if(!(previous==="home"&&page==="cbt"&&snapshot?.online))refresh()
   const s=AppState.addEventListener("change",state=>{if(state==="active")refresh()})
   return()=>{current?.abort();s.remove()}
 },[account,db,history,visible,refreshId,page])
 return snapshot?.account===account?snapshot:{rows:[],online:[]}
}
