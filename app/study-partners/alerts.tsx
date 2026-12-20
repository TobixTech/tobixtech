import {createContext,useEffect,useRef,useState} from "react"
import {Action,Box,Line,activeScreen} from "./controls"
import type {RequestBoard} from "./board"

export type StudyAlert={kind:"group"|"pair";pane:"plan"|"chat"|"quiz";id:string;title:string;n:number;at:string}
export type Subscribe=(channel:string,wake:()=>void)=>()=>void
export const Refresh=createContext({version:0,read:()=>{}})
export function useInbox(request:RequestBoard,enabled:boolean,subscribe?:Subscribe){
 const [alerts,set]=useState<StudyAlert[]>([]),[channel,join]=useState(""),[version,bump]=useState(0)
 const read=useRef(()=>{})
 useEffect(()=>{
   set([]);join("")
   if(!enabled)return
   const ctrl=new AbortController()
   let running=false,again=false
   async function load(){
     if(!activeScreen()||ctrl.signal.aborted)return
     if(running){again=true;return}
     running=true
     try{
       const inbox=await request({action:"inbox"},ctrl.signal) as {alerts?:StudyAlert[];channel?:string}
       if(ctrl.signal.aborted)return
       set(Array.isArray(inbox.alerts)?inbox.alerts:[])
       join(inbox.channel||"")
     }catch(e){
       if(!ctrl.signal.aborted&&[401,403,404].includes((e as {status:number}).status)){set([]);join("")}
     }finally{
       running=false
       if(again){again=false;void load()}
     }
   }
   read.current=()=>void load()
   void load()
   const timer=setInterval(read.current,60000)
   return()=>{clearInterval(timer);ctrl.abort();read.current=()=>{}}
 },[request,enabled])
 useEffect(()=>{
   if(!channel||!subscribe)return
   let timer:ReturnType<typeof setTimeout>|undefined
   const stop=subscribe(channel,()=>{
     if(!activeScreen()||timer)return
     timer=setTimeout(()=>{timer=undefined;bump(v=>v+1);read.current()},300)
   })
   return()=>{clearTimeout(timer);stop()}
 },[channel,subscribe])
 return {alerts,version,read:()=>read.current()}
}
export function label(a:StudyAlert){
 if(a.pane==="chat")return a.n+" new message"+(a.n===1?"":"s")
 if(a.pane==="quiz")return "Quiz ready"
 const mins=Math.ceil((Date.parse(a.at)-Date.now())/60000)
 return mins<=0?"Session time":mins<=15?"Starts in "+mins+" min":new Date(a.at).toLocaleString("en-NG",{timeZone:"Africa/Lagos",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})+" WAT"
}
export function Alerts({items,open}:{items:StudyAlert[];open:(a:StudyAlert)=>void}){
 const [expanded,toggle]=useState(false)
 if(!items.length)return null
 return <Box hero>
   <Line tag>STUDY ALERTS   /   {items.length}</Line>
   {items.slice(0,expanded?items.length:1).map(a=><Action key={a.id+a.pane} label={a.title+" · "+label(a)+"  →"} onPress={()=>open(a)}/>)}
   {items.length>1&&<Action label={expanded?"Show less":"View all alerts"} onPress={()=>toggle(!expanded)}/>}
 </Box>
}
