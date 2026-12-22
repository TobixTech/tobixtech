import { useEffect, useRef, useState } from "react"
import { Alert, Modal, ScrollView, StyleSheet, Text, View } from "react-native"
import {useSQLiteContext} from "expo-sqlite"
import {readValue,removeValue,writeValue} from "../local"
import { SafeAreaView } from "react-native-safe-area-context"
import { AuthRequestError, type SchoolGateway } from "../official/gateway"
import { useStudyActivity } from "../study-progress/activity"
import { studyTap } from "../study-progress/haptics"
import { ProgressRing } from "../study-progress/ring"
import { StudySkeleton } from "../study-progress/skeleton"
import { CampusScreenMotion,useReduceMotion } from "../campus/screen-motion"
import { FeatureHeader,FeatureStatus } from "../campus/feature-ui"
import { colors } from "../theme"
import { Button } from "../ui"

type Question={position:number;prompt:string;options:string[]}
type Round={id?:string;title:string;state:string;opens_at:string;closes_at:string;duration_seconds:number}
type Status={round:Round;attempt:{deadline:string;submitted_at:string|null}|null;serverNow:string;leaderboardReleased?:boolean;result?:{score:number;total:number}|null}
type Attempt={attemptId:string;deadline:string;questions:Question[];serverNow:string}
type Receipt={submittedAt:string}
function challengeError(error:unknown, fallback:string){
 if(error instanceof AuthRequestError){
   if(error.status===404)return "There’s no weekly challenge available right now."
   if(error.status===401)return "Sign in again to check the weekly challenge."
   if(error.status===403)return "The weekly challenge isn’t available to this account. Check that your verified FUOYE profile is linked and eligible."
   if(error.status===409)return "The challenge or your attempt has changed. Check its status before trying again."
   if(error.status===503)return "The weekly challenge is temporarily unavailable. Try again later."
 }
 return fallback
}
const countdown=(n:number)=>Math.floor(n/60)+":"+String(n%60).padStart(2,"0")

export function WeeklyCbt({gateway,account,onOpenDrops,direct=false,onDismiss}:{gateway:SchoolGateway;account:string;onOpenDrops?:()=>void;direct?:boolean;onDismiss?:()=>void}) {
 const db=useSQLiteContext()
 const activity=useStudyActivity()
 const reduceMotion=useReduceMotion()
 const [showGrid,setShowGrid]=useState(false)
 const draftKey="unibix:weekly-cbt:"+account.trim().toLowerCase()
 const storage=useRef(Promise.resolve())
 const currentAnswers=useRef<Record<number,number>>({})
 const lastRound=useRef<Round|null>(null)
 const [checking,setChecking]=useState(false),[reload,setReload]=useState(0)
 const [status,setStatus]=useState<Status|null>(null),[visible,setVisible]=useState(direct)
 const [attempt,setAttempt]=useState<Attempt|null>(null),[receipt,setReceipt]=useState<Receipt|null>(null)
 const [questionIndex,setQuestionIndex]=useState(0)
 const [answers,setAnswers]=useState<Record<number,number>>({}),[error,setError]=useState("")
 const [busy,setBusy]=useState(false),[now,setNow]=useState(Date.now()),[offset,setOffset]=useState(0)
 const flight=useRef(false)
 const [board,setBoard]=useState<{place:number;label:string;score:number}[]|null>(null)
 const loadBoard=async()=>{
   if(flight.current||checking)return
   flight.current=true;setBusy(true);setError("")
   try {
     const r=await gateway.weeklyCbt("leaderboard",{}) as {standings:typeof board}
     if(Array.isArray(r.standings))setBoard(r.standings)
     else setError("Standings have not been released yet.")
   }catch(e){setError(challengeError(e,"Could not load standings. Try again."))}
   finally{flight.current=false;setBusy(false)}
 }
 useEffect(()=>{
   if(!visible)return
   const controller=new AbortController()
   setChecking(true);setError("")
   void gateway.weeklyCbt("status",{},controller.signal).then(raw=>{
     if(controller.signal.aborted)return
     const value=raw as Status|null
     if(!value?.round||typeof value.round.title!=="string"||
       !Number.isFinite(Date.parse(value.serverNow))||!Number.isFinite(Date.parse(value.round.opens_at))||
       !Number.isFinite(Date.parse(value.round.closes_at))||
       !Number.isInteger(value.round.duration_seconds)||value.round.duration_seconds<=0){
       throw new Error("Invalid challenge status")
     }
     setOffset(Date.parse(value.serverNow)-Date.now())
     const previous=lastRound.current
     if(previous&&(previous.id!==value.round.id||previous.opens_at!==value.round.opens_at||previous.title!==value.round.title)){
       setAttempt(null);setReceipt(null);setBoard(null);setAnswers({});setQuestionIndex(0);currentAnswers.current={}
     }
     lastRound.current=value.round
     setStatus(value)
   }).catch(error=>{if(!controller.signal.aborted){setStatus(null);setError(challengeError(error,"Couldn’t check the challenge. Try again."))}})
     .finally(()=>{if(!controller.signal.aborted)setChecking(false)})
   return ()=>controller.abort()
 },[gateway,visible,reload])
 useEffect(()=>{
   if(!visible)return
   setNow(Date.now())
   const id=setInterval(()=>setNow(Date.now()),500)
   return()=>clearInterval(id)
 },[visible])
 const start=async()=>{
   if(flight.current||checking)return
   flight.current=true;setBusy(true);setError("")
   try{
     const raw=await gateway.weeklyCbt("start",{}) as Attempt
     if(!raw?.attemptId||!Number.isFinite(Date.parse(raw.deadline))||!Array.isArray(raw.questions))throw new Error("Could not load this attempt.")
     if(Number.isFinite(Date.parse(raw.serverNow)))setOffset(Date.parse(raw.serverNow)-Date.now())
     setNow(Date.now())
     const saved=await readValue(db,draftKey).catch(()=>null)
     let draft:Record<number,number>={}
     if(saved){
       try{
         const restored=JSON.parse(saved)
         if(restored?.id===raw.attemptId&&restored.answers&&typeof restored.answers==="object"){
           draft=Object.fromEntries(raw.questions.flatMap(({position,options})=>{
             const value=restored.answers[position]
             return Number.isInteger(value)&&value>=1&&value<=options.length?[[position,value]]:[]
           }))
         }
       }catch{}
     }
     currentAnswers.current=draft;setAnswers(draft);setQuestionIndex(Math.max(0,raw.questions.findIndex(q=>draft[q.position]===undefined)));setAttempt(raw)
   }catch(e){setError(challengeError(e,"Could not start the challenge. Check its status and try again."))}
   finally{flight.current=false;setBusy(false)}
 }
 function answer(position:number,value:number){
   if(!attempt||flight.current||Date.now()+offset>=Date.parse(attempt.deadline))return
   studyTap()
   const next={...currentAnswers.current,[position]:value}
   currentAnswers.current=next;setAnswers(next)
   const draft=JSON.stringify({id:attempt.attemptId,answers:next})
   storage.current=storage.current.then(()=>writeValue(db,draftKey,draft)).catch(()=>{
     setError("This answer is selected, but the phone couldn’t save it for a restart.")
   })
 }
 const submit=async()=>{
   if(!attempt||flight.current)return
   flight.current=true;setBusy(true);setError("")
   try{
     const raw=await gateway.weeklyCbt("submit",{attemptId:attempt.attemptId,answers:currentAnswers.current}) as Receipt
     if(!raw?.submittedAt)throw new Error("Submission not confirmed. Retry before the deadline.")
     setReceipt(raw)
     if(Object.keys(currentAnswers.current).length)void activity?.record("weekly:"+attempt.attemptId)
     studyTap()
     await storage.current.then(()=>removeValue(db,draftKey)).catch(()=>{})
   }catch(e){setError(challengeError(e,"Submission not confirmed. Try again."))}
   finally{flight.current=false;setBusy(false)}
 }
 const end=Date.parse(attempt?.deadline??status?.attempt?.deadline??status?.round.closes_at??"")
 const seconds=Number.isFinite(end)?Math.max(0,Math.ceil((end-now-offset)/1000)):0
 const submitted=Boolean(receipt||status?.attempt?.submitted_at)
 const expired=!submitted&&Boolean(attempt||status?.attempt)&&seconds===0
 const beforeOpening=status&&now+offset<Date.parse(status.round.opens_at)
 const canViewBoard=status?.leaderboardReleased??status?.round.state==="closed"
 const result=status?.result
 const entryEnd=status?Date.parse(status.round.closes_at)-(status.attempt ? 0 : status.round.duration_seconds*1000):0
 const entryOpen=status?.round.state==="open"&&now+offset>=Date.parse(status.round.opens_at)&&now+offset<=entryEnd&&seconds>0
 const question=attempt?.questions[questionIndex]
 const answered=attempt?.questions.filter(q=>answers[q.position]!==undefined).length??0
 const total=attempt?.questions.length??0
 const jump=(index:number)=>{if(index!==questionIndex){studyTap();setQuestionIndex(index)}}
 const close=()=>{
   if(busy)return
   const leave=()=>{setShowGrid(false);setVisible(false);onDismiss?.()}
   if(attempt&&!submitted&&!expired)Alert.alert("Leave this attempt?","Your timer will keep running. You can return before it ends.",
     [{text:"Keep working",style:"cancel"},{text:"Leave attempt",onPress:leave}])
   else leave()
 }
 return <>
  {!direct&&<Button label="Weekly CBT challenge" icon="trophy-outline" onPress={()=>setVisible(true)}/>}
  <Modal visible={visible} onRequestClose={close} animationType={reduceMotion?"none":"slide"}>
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.body}>
        <Button label="Back to practice" onPress={close} disabled={busy}/>
        <FeatureHeader icon="trophy-outline" title={status?.round.title??"Weekly CBT challenge"} description={status?Math.ceil(status.round.duration_seconds/60)+" minutes · One attempt":undefined}/>
        {!status?checking?<StudySkeleton label="Checking for a challenge…" rows={1}/>:<View style={s.panel}>
          <Text style={s.copy}>{error||"No challenge is available right now."}</Text>
          {!checking&&<Button label="Check again" onPress={()=>setReload(value=>value+1)}/>}
        </View>:<>{submitted?<FeatureStatus title={result?"Your challenge result":"Attempt submitted"}
          description={result?"Your score is "+result.score+" of "+result.total+".":"Your answers were received. Check back here after staff release the standings."}/>
        :expired?<FeatureStatus title="Time expired" description="No submission has been recorded for this attempt. Refresh status if you pressed Submit before the deadline."/>
        :!attempt?<View style={s.panel}>
          <Text style={s.copy}>One timed attempt. Submit your answers before the timer ends. The timer keeps running if you leave.</Text>
          {!entryOpen&&<Text style={s.copy}>{beforeOpening?"Opens "+new Date(status.round.opens_at).toLocaleString("en-NG",{timeZone:"Africa/Lagos"})+" WAT.":"Entry is closed for this challenge."}</Text>}
          <Button solid label={status.attempt?"Resume challenge":"Start challenge"} disabled={busy||checking||!entryOpen} onPress={()=>void start()}/>
        </View>:<>
          <View style={s.summary}>
            <ProgressRing value={answered} total={total} label="Questions answered" caption={answered+"/"+total} size={68}/>
            <View style={s.flex}>
              <Text accessibilityLabel={Math.floor(seconds/60)+" minutes "+seconds%60+" seconds remaining"} style={[s.clock,seconds<=30&&{color:colors.warning}]}>{countdown(seconds)}</Text>
              <Text style={s.copy}>{seconds?"Time remaining":"Time is up."}</Text>
            </View>
          </View>
          <Button label={showGrid?"Hide question grid":"Question grid"} icon="grid" disabled={busy} onPress={()=>{studyTap();setShowGrid(value=>!value)}}/>
          {showGrid&&<View style={s.navigation}>{attempt.questions.map((q,index)=><Button key={q.position}
            label={String(index+1)} solid={answers[q.position]!==undefined}
            disabled={busy||index===questionIndex} onPress={()=>{jump(index);setShowGrid(false)}} style={s.cell}/>)}</View>}
          {question&&<CampusScreenMotion scene={String(question.position)}>
            <FeatureStatus title={`Question ${questionIndex+1} of ${total}`} description={question.prompt}>
              {question.options.map((option,j)=><Button key={j} label={option} solid={answers[question.position]===j+1} disabled={busy||checking||!seconds} onPress={()=>answer(question.position,j+1)}/>)}
            </FeatureStatus>
          </CampusScreenMotion>}
          <View style={s.navigation}>
            <Button label="Previous" disabled={busy||questionIndex===0} onPress={()=>jump(questionIndex-1)}/>
            <Button label="Next question" disabled={busy||questionIndex>=total-1} onPress={()=>jump(questionIndex+1)}/>
          </View>
          {answered<total&&<Button label="Go to first unanswered" disabled={busy} onPress={()=>jump(attempt.questions.findIndex(q=>answers[q.position]===undefined))}/>}
          <Button solid disabled={busy||checking||!seconds} label={busy?"Submitting…":"Submit answers"} onPress={()=>Alert.alert("Submit your attempt?",`${answered} of ${total} questions answered. You can’t change your answers after submitting.`,[{text:"Keep working",style:"cancel"},{text:"Submit",onPress:()=>void submit()}])}/>
        </>}
        <Button label="Refresh challenge status" disabled={busy||checking} onPress={()=>setReload(value=>value+1)}/>
        {canViewBoard&&<Button label="View weekly standings" disabled={busy||checking} onPress={()=>void loadBoard()}/>}
        {canViewBoard&&board&&<FeatureStatus title="Weekly leaderboard" description={board.length?"Ranks are based on published scores. Tied scores share a place.":"No ranked submissions."}>
          {board.map((row,index)=><View key={index} style={s.standing}>
            <Text style={s.rank}>#{row.place}</Text><Text style={[s.copy,s.flex]}>{row.label}</Text><Text style={s.copy}>{row.score} pts</Text>
          </View>)}
        </FeatureStatus>}
        {!!error&&<Text style={s.copy} accessibilityLiveRegion="polite">{error}</Text>}
        {submitted&&canViewBoard&&onOpenDrops&&<Button label="Check my Drops" disabled={busy} onPress={()=>{setVisible(false);onDismiss?.();onOpenDrops()}}/>}
        </>}
      </ScrollView>
    </SafeAreaView>
  </Modal>
 </>
}
const s=StyleSheet.create({safe:{flex:1,backgroundColor:colors.bg},body:{padding:18,gap:12},panel:{gap:10,paddingVertical:12},copy:{color:colors.ink,fontSize:16,lineHeight:22},summary:{flexDirection:"row",alignItems:"center",gap:14,padding:12,borderRadius:18,backgroundColor:colors.panel},flex:{flex:1},clock:{color:colors.cyan,fontSize:27,fontWeight:"900",fontVariant:["tabular-nums"]},cell:{minWidth:44,minHeight:44,paddingHorizontal:9},rank:{color:colors.cyan,fontSize:15,fontWeight:"900",minWidth:40},navigation:{flexDirection:"row",flexWrap:"wrap",gap:8},standing:{flexDirection:"row",justifyContent:"space-between",gap:8}})

