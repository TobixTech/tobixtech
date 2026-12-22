import {useEffect,useRef,useState,useCallback} from "react"
import {AppState,NativeModules,Platform} from "react-native"
import {aiReplyAlertsEnabled as enabled,aiReplyPresence} from "../push/notification-policy"
import {useSQLiteContext} from "expo-sqlite"
import {readValue,writeValue} from "../local"
import {androidPushInstallation} from "../push"
import {isReplyId,parseReplyJob,parseReplyOutcome,type ReplyJob} from "./reply-job-model"
import {chatAccountKey,appendChatReply,type ChatThread} from "./history-model"
import {loadChats,saveChat} from "./history-store"
import type {AiTurn} from "./model"

export type ReplyRequest=(action:"ai-reply-start"|"ai-reply-presence"|"ai-reply-get"|"ai-reply-ack",payload:Record<string,unknown>,signal?:AbortSignal)=>Promise<unknown>
export type ReplyDelivery=ReturnType<typeof useReplyDelivery>
const alreadyClosed=(x:unknown)=>!!x&&typeof x==="object"&&"status" in x&&x.status===404

function replyAccountSlug(email:string|undefined) {
 if(!email)return null
 // This hook mounts before the campus profile is restored and remains mounted
 // during sign-out. Never open an unscoped chat or read an anonymous alert key.
 try{return chatAccountKey(email)}catch{return null}
}
export function useReplyDelivery(email:string|undefined,request:ReplyRequest|undefined,pushActive:boolean,viewingChat=false){
 const db=useSQLiteContext()
 const slug=replyAccountSlug(email)
 const jobKey=slug?"ai-reply-job:"+slug:null, receiptKey=slug?"ai-reply-receipt:"+slug:null
 const [job,setJob]=useState<ReplyJob|null>(null)
 const [receipt,setReceipt]=useState<{threadId:string;replyId:string}|null>(null)
 const [error,setError]=useState("")
 const active=useRef(false),want=useRef(false),jobRef=useRef<ReplyJob|null>(null),busy=useRef(false)
 want.current=pushActive
 const viewing=useRef(viewingChat);viewing.current=viewingChat
 const lastPresence=useRef<{id:string;state:"foreground"|"background"}|null>(null)
 const presenceTail=useRef<Promise<unknown>>(Promise.resolve())
 const writes=useRef<Promise<unknown>>(Promise.resolve())
 const starting=useRef(false)
 const allow=enabled&&Platform.OS==="android"&&!!request&&!!slug
 const persist=useCallback((next:ReplyJob|null,expected:string|null)=>{
  const update=async()=>{
   if(!jobKey||(jobRef.current?.id??null)!==expected)return false
   await writeValue(db,jobKey,next?JSON.stringify(next):"")
   jobRef.current=next
   if(active.current)setJob(next)
   return true
  }
  const task=writes.current.then(update,update)
  writes.current=task.catch(()=>{})
  return task
 },[db,jobKey])
 const body=useCallback((ref:ReplyJob)=>({requestId:ref.id,installationId:androidPushInstallation()}),[])
 useEffect(()=>{
   active.current=true
   let live=true
   jobRef.current=null;lastPresence.current=null
   setJob(null);setReceipt(null)
   if(!allow||!jobKey||!receiptKey)return()=>{active.current=false}
   void Promise.all([readValue(db,jobKey),readValue(db,receiptKey)]).then(([pending,seen])=>{
     if(!live)return
     const previous=parseReplyJob(seen)
     if(previous)setReceipt({threadId:previous.threadId,replyId:previous.id})
     const item=parseReplyJob(pending)
     jobRef.current=item;setJob(item)
   }).catch(()=>{})
   return()=>{live=false;active.current=false}
 },[allow,db,jobKey,receiptKey])

 const mark=useCallback((state:"foreground"|"background")=>{
   if(!request||state==="background"&&(!want.current||!pushActive))return
   const send=async()=>{
     const item=jobRef.current
     if(!active.current||starting.current||!item||item.revision>=2147483646)return
     if(lastPresence.current?.id===item.id&&lastPresence.current.state===state)return
     const next={...item,revision:item.revision+1}
     if(!await persist(next,item.id))return
     const result=await request("ai-reply-presence",{...body(next),state,revision:next.revision})
     if(result&&typeof result==="object"&&"revision" in result&&result.revision===next.revision)lastPresence.current={id:item.id,state}
   }
   const flight=presenceTail.current.then(send,send)
   presenceTail.current=flight.catch(()=>{})
 },[body,persist,pushActive,request])

 useEffect(()=>{
   if(job?.id)mark(pushActive?aiReplyPresence(AppState.currentState,viewingChat):"foreground")
 },[job?.id,mark,pushActive,viewingChat])
 const cancel=useCallback(async()=>{
   const item=jobRef.current
   if(!item||!request)return true
   if(starting.current)return false
   try{await request("ai-reply-ack",body(item))}
   catch(error){if(!alreadyClosed(error))return false}
   if(jobRef.current?.id===item.id)await persist(null,item.id)
   return true
 },[body,persist,request])
 useEffect(()=>{
  if(!allow||!request)return
  const sub=AppState.addEventListener("change",state=>{
   if(state==="active"||state==="background")mark(aiReplyPresence(state,viewing.current))
  })
  return()=>sub.remove()
 },[allow,mark,request])
 useEffect(()=>{
  if(!allow||!request||!job||!email||!receiptKey||!viewingChat)return
  const accountEmail=email, accountReceiptKey=receiptKey
  let stop=false
  const controller=new AbortController()
  async function poll(){
   const item=jobRef.current
   if(!request||stop||busy.current||starting.current||!item||!viewing.current||AppState.currentState!=="active")return
   busy.current=true
   try{
    const parsed=parseReplyOutcome(await request("ai-reply-get",body(item),controller.signal),item.id)
    if(stop||!viewing.current||jobRef.current?.id!==item.id||!parsed)return
    if(parsed.status==="failed"){
      await persist(null,item.id);if(!stop)setError("failureReason" in parsed&&parsed.failureReason==="credits"?"Daily AI credits used. Try again tomorrow. Your message is still in drafts.":"The reply couldn’t be recovered. Your message is still in drafts.")
    }
    if(parsed.status!=="ready")return
    const found=(await loadChats(accountEmail)).find(thread=>thread.id===item.threadId)
    if(stop||!viewing.current||jobRef.current?.id!==item.id)return
    if(found?.pending&&found.updatedAt===item.threadVersion){
      await saveChat(accountEmail,appendChatReply(found,found.pending,parsed.answer,Date.now()))
    }
    if(jobRef.current?.id!==item.id||stop||!viewing.current)return
    await writeValue(db,accountReceiptKey,JSON.stringify(item))
    if(!stop)setReceipt({threadId:item.threadId,replyId:item.id})
    await request("ai-reply-ack",body(item),controller.signal)
    if(jobRef.current?.id===item.id)await persist(null,item.id)
   }catch(error){
    if(!stop&&alreadyClosed(error)&&jobRef.current?.id===item.id){await persist(null,item.id);setError("This reply expired. Your message is still in drafts.")}
   }finally{busy.current=false}
  }
  const timer=setInterval(()=>void poll(),2500)
  void poll()
  return()=>{stop=true;clearInterval(timer);controller.abort()}
 },[allow,job?.id,body,db,email,persist,receiptKey,request,viewingChat])

 async function start(thread:ChatThread,message:string,history:AiTurn[]){
   if(!allow||!request||!want.current||!pushActive||jobRef.current)return false
   starting.current=true
   setError("")
   let id:string|undefined
   const controller=new AbortController()
   const timer=setTimeout(()=>controller.abort(),15000)
   try{
    const value:unknown=await NativeModules.UnibixStudySchedules?.createClientRequestId?.()
    if(!isReplyId(value))throw Error("Couldn’t generate a request ID")
    id=value
    if(!active.current||!await persist({id,threadId:thread.id,threadVersion:thread.updatedAt,createdAt:Date.now(),revision:0},null))throw Error("Couldn’t save reply request")
    const outcome=parseReplyOutcome(await request("ai-reply-start",{requestId:id,installationId:androidPushInstallation(),message,history:history.slice(-8)},controller.signal),id)
    if(!outcome)throw Error("Unconfirmed request")
    return true
   }catch(error){
    // Never send the prompt synchronously after an ambiguous submission.
    if(id&&error&&typeof error==="object"&&"status" in error&&[400,401,403,404,429].includes(Number(error.status)))await persist(null,id)
    throw error
   }finally{
    clearTimeout(timer)
    starting.current=false
    if(!want.current){mark("foreground");void cancel().catch(()=>{})}
    else mark(aiReplyPresence(AppState.currentState,viewing.current))
   }
 }
 return {available:allow,opted:pushActive,job,receipt,error,start,cancel}
}
