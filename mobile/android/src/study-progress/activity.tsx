import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from "react"
import {AppState} from "react-native"
import {useSQLiteContext} from "expo-sqlite"
import {studyDay} from "./model"
import {completionSql,type Completion} from "./insights"
import type {AppSupportRequest} from "../app-support/model"

import {useProgressSync} from "./sync"
import type {SchoolGateway} from "../official/gateway"
type ActivityValue={
 sync:ReturnType<typeof useProgressSync>
 account:string;revision:number;record:(event:string)=>Promise<boolean>
 complete:(result:Completion)=>Promise<number|null>;support?:AppSupportRequest
}
const Activity=createContext<ActivityValue|null>(null)
export function StudyActivityProvider({email,children,support,client}:{client?:SchoolGateway;email:string;children:ReactNode;support?:AppSupportRequest}){
 const db=useSQLiteContext()
 const account=email.trim().toLowerCase()
 const [revision,setRevision]=useState(0)
 const record=useCallback(async(event:string)=>{
   try{
     const change=await db.runAsync("INSERT OR IGNORE INTO study_activity (account, day, event) VALUES (?,?,?)",account,studyDay(),event)
     if(change.changes)setRevision(n=>n+1)
     return true
   }catch{return false}
 },[account,db])
 const complete=useCallback(async(r:Completion)=>{
   await db.runAsync(completionSql,account,r.id,r.exam,r.title,r.answered,r.score,r.total,studyDay(),Date.now())
   const previous=await db.getFirstAsync<{percent:number}>(`SELECT round(100.0*score/total) percent FROM learning_results
     WHERE account=? AND exam=? AND id<>? AND created<=(SELECT created FROM learning_results WHERE account=? AND id=?)
     ORDER BY created DESC LIMIT 1`,account,r.exam,r.id,account,r.id)
   setRevision(n=>n+1)
   return previous?.percent??null
 },[account,db])
 const sync=useProgressSync(account,revision,client)
 const value={account,revision:revision+sync.imports,record,complete,support,sync}
 return <Activity.Provider value={value}>{children}</Activity.Provider>
}
export function useStudyActivity(){return useContext(Activity)}

// Only count time in a visible reader or attempt. Stop after 90 seconds without interaction.
export const LearningVisible=createContext(true)
export function useLearningClock(learning:boolean){
 const visible=useContext(LearningVisible)
 const active=visible&&learning
 const account=useStudyActivity()?.account
 const db=useSQLiteContext()
 const touched=useRef(0)
 const touch=useCallback(()=>{touched.current=performance.now()},[])
 useEffect(()=>{
   if(!active||!account)return
   touch()
   let start=performance.now(),foreground=AppState.currentState==="active"
   const flush=()=>{
     const now=performance.now()
     const seconds=Math.floor((Math.min(now,touched.current+90000)-start)/1000)
     start=now
     if(foreground&&seconds>0&&seconds<=35)void db.runAsync(
       "INSERT INTO learning_time VALUES(?,?) ON CONFLICT(account) DO UPDATE SET seconds=seconds+excluded.seconds",
       account,seconds).catch(()=>{})
   }
   const timer=setInterval(flush,30000)
   const listener=AppState.addEventListener("change",state=>{flush();foreground=state==="active";if(foreground)touch()})
   return()=>{clearInterval(timer);listener.remove();flush()}
 },[account,active,db,touch])
 return touch
}
