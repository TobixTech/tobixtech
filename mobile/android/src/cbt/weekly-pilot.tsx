import { useEffect, useRef, useState } from "react"
import { Alert, AppState, Modal, ScrollView, Share, StyleSheet, Text, View } from "react-native"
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
import { activeChallenge,readAttempt,readStatus,safeAnswers,trackArgs,trackFor,type Answers,type Attempt,type Receipt,type Round,type Status } from "./weekly-challenge-model"
import { createChallengeSessionId,useChallengeCapture } from "./challenge-capture"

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
 const capture=useChallengeCapture()
 const [showGrid,setShowGrid]=useState(false)
 const draftKey="unibix:weekly-cbt:"+account.trim().toLowerCase()
 const storage=useRef(Promise.resolve())
 const currentAnswers=useRef<Record<number,number>>({})
 const lastRound=useRef<Round|null>(null)
 const [selectedTrackId,setSelectedTrackId]=useState<string>()
 const [checking,setChecking]=useState(false),[reload,setReload]=useState(0)
 const [status,setStatus]=useState<Status|null>(null),[visible,setVisible]=useState(direct)
 const [attempt,setAttempt]=useState<Attempt|null>(null),[receipt,setReceipt]=useState<Receipt|null>(null)
 const [questionIndex,setQuestionIndex]=useState(0)
 const [answers,setAnswers]=useState<Record<number,number>>({}),[error,setError]=useState("")
 const [busy,setBusy]=useState(false),[now,setNow]=useState(Date.now()),[offset,setOffset]=useState(0)
 const flight=useRef(false)
 const mounted=useRef(true)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
 const session=useRef<string|undefined>(undefined)
 const activeId=useRef<string|null>(null)
 const pendingSave=useRef<{attempt:Attempt;answers:Answers;sessionId?:string}|null>(null)
 const saving=useRef(false)
 const [sync,setSync]=useState<"saved"|"saving"|"retry">("saved")
 const track=trackFor(status,selectedTrackId), trackId=track?.id??selectedTrackId
 const dispatchTrack=trackArgs(trackId)
 const [board,setBoard]=useState<{place:number;label:string;score:number}[]|null>(null)
 const loadBoard=async()=>{
   if(flight.current||checking)return
   flight.current=true;setBusy(true);setError("")
   try {
     const r=await gateway.weeklyCbt("leaderboard",dispatchTrack) as {standings:typeof board}
     if(Array.isArray(r.standings))setBoard(r.standings)
     else setError("Standings have not been released yet.")
   }catch(e){setError(challengeError(e,"Could not load standings. Try again."))}
   finally{flight.current=false;setBusy(false)}
 }
 useEffect(()=>{
   if(!visible)return
   const controller=new AbortController()
   setChecking(true);setError("")
   void gateway.weeklyCbt("status",trackArgs(selectedTrackId),controller.signal).then(raw=>{
     if(controller.signal.aborted)return
     const value=readStatus(raw)
     if(!value)throw new Error("Invalid challenge status")
     setOffset(Date.parse(value.serverNow)-Date.now())
     const previous=lastRound.current
     if(previous&&(previous.id!==value.round.id||previous.opens_at!==value.round.opens_at||previous.title!==value.round.title)){
       setAttempt(null);setReceipt(null);setBoard(null);setAnswers({});setQuestionIndex(0);currentAnswers.current={};activeId.current=null;pendingSave.current=null;setSync("saved");setSelectedTrackId(undefined)
     }
     lastRound.current=value.round
     setStatus(value)
   }).catch(error=>{if(!controller.signal.aborted){setError(challengeError(error,"Couldn’t check the challenge. Try again."))}})
     .finally(()=>{if(!controller.signal.aborted)setChecking(false)})
   return ()=>controller.abort()
 },[gateway,visible,reload,selectedTrackId])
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
     // Acquire before starting the server timer, so an unsupported Android
     // build never consumes a ranked entry or exposes unprotected questions.
     if(!await capture.protect())throw new Error("CAPTURE_GUARD")
     if(!mounted.current)return
     const raw=readAttempt(await gateway.weeklyCbt("start",dispatchTrack),trackId)
     if(!raw)throw new Error("Could not load this attempt.")
     if(!mounted.current)return
     session.current=await createChallengeSessionId()
     if(!mounted.current)return
     if(Number.isFinite(Date.parse(raw.serverNow)))setOffset(Date.parse(raw.serverNow)-Date.now())
     setNow(Date.now())
     const saved=raw.trackId?null:await readValue(db,draftKey).catch(()=>null)
     if(!mounted.current)return
     let draft:Answers=safeAnswers(raw.questions,raw.answers)
     if(!raw.trackId&&saved){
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
     activeId.current=raw.attemptId;pendingSave.current=null;setSync("saved")
     currentAnswers.current=draft;setAnswers(draft);setQuestionIndex(Math.max(0,raw.questions.findIndex(q=>draft[q.position]===undefined)));setAttempt(raw)
   }catch(e){capture.release();setError(e instanceof Error&&e.message==="CAPTURE_GUARD"?"This Android app could not enable screenshot protection. No challenge was started. Reopen UniBix or install the latest update.":challengeError(e,"Could not start the challenge. Check its status and try again."))}
   finally{flight.current=false;setBusy(false)}
 }
 async function flushAnswers(){
   if(saving.current)return
   saving.current=true
   try{
     while(pendingSave.current){
       const job=pendingSave.current
       pendingSave.current=null
       if(activeId.current!==job.attempt.attemptId)continue
       if(mounted.current)setSync("saving")
       try{
         const saved=await gateway.weeklyCbt("save",{attemptId:job.attempt.attemptId,...trackArgs(job.attempt.trackId),answers:job.answers,...(job.sessionId?{sessionId:job.sessionId}:{})}) as {answers?:unknown;deadline?:string;submitted_at?:string|null;serverNow?:string}
         if(activeId.current!==job.attempt.attemptId)continue
         if(!saved||!saved.answers||typeof saved.answers!=="object"||Array.isArray(saved.answers))throw Error("Invalid save receipt")
         if(mounted.current){
           if(saved.serverNow&&Number.isFinite(Date.parse(saved.serverNow)))setOffset(Date.parse(saved.serverNow)-Date.now())
           if(saved.submitted_at&&Number.isFinite(Date.parse(saved.submitted_at))){
             activeId.current=null;pendingSave.current=null;setReceipt({submittedAt:saved.submitted_at});setSync("saved")
             setReload(v=>v+1);return
           }
           if(!pendingSave.current){
             const confirmed=safeAnswers(job.attempt.questions,saved.answers)
             if(JSON.stringify(confirmed)!==JSON.stringify(job.answers)){
               currentAnswers.current=confirmed;setAnswers(confirmed);setError("Answers refreshed from the server. Check your selections.")
             }
             setSync("saved")
           }
         }
       }catch{
         if(activeId.current===job.attempt.attemptId){
           if(!pendingSave.current)pendingSave.current=job
           if(mounted.current)setSync("retry")
           break
         }
       }
     }
   }finally{saving.current=false}
 }
 function queueAnswers(target:Attempt,next:Answers){
   if(!target.trackId)return
   pendingSave.current={attempt:target,answers:next,sessionId:session.current}
   setSync("saving");void flushAnswers()
 }
 function answer(position:number,value:number){
   if(!attempt||flight.current||!capture.ready||Date.now()+offset>=Date.parse(attempt.deadline))return
   studyTap()
   const next={...currentAnswers.current,[position]:value}
   currentAnswers.current=next;setAnswers(next)
   if(attempt.trackId){queueAnswers(attempt,next);return}
   const draft=JSON.stringify({id:attempt.attemptId,answers:next})
   storage.current=storage.current.then(()=>writeValue(db,draftKey,draft)).catch(()=>{
     setError("This answer is selected, but the phone couldn’t save it for a restart.")
   })
 }
 const submit=async()=>{
   if(!attempt||flight.current)return
   flight.current=true;setBusy(true);setError("")
   try{
     const raw=await gateway.weeklyCbt("submit",{attemptId:attempt.attemptId,...trackArgs(attempt.trackId),answers:currentAnswers.current}) as Receipt
     if(!raw?.submittedAt)throw new Error("Submission not confirmed. Retry before the deadline.")
     activeId.current=null;pendingSave.current=null;setSync("saved");setReceipt(raw)
     setReload(v=>v+1)
     if(Object.keys(currentAnswers.current).length)void activity?.record("weekly:"+attempt.attemptId)
     studyTap()
     await storage.current.then(()=>removeValue(db,draftKey)).catch(()=>{})
   }catch(e){setError(challengeError(e,"Submission not confirmed. Try again."))}
   finally{flight.current=false;setBusy(false)}
 }
 const attemptStatus=track?track.attempt:status?.attempt
 const duration=track?.duration_seconds??status?.round.duration_seconds??0
 const end=Date.parse(attempt?.deadline??attemptStatus?.deadline??status?.round.closes_at??"")
 const seconds=Number.isFinite(end)?Math.max(0,Math.ceil((end-now-offset)/1000)):0
 const submitted=Boolean(receipt||attemptStatus?.submitted_at)
 const expired=!submitted&&Boolean(attempt||attemptStatus)&&seconds===0
 const beforeOpening=status&&now+offset<Date.parse(status.round.opens_at)
 const canViewBoard=status?.leaderboardReleased??status?.round.state==="closed"
 const result=track?track.result:status?.result
 const entryEnd=status?(attemptStatus?Math.min(Date.parse(attemptStatus.deadline),Date.parse(status.round.closes_at)):Date.parse(status.round.closes_at)-duration*1000):0
 const entryOpen=status?.round.state==="open"&&now+offset>=Date.parse(status.round.opens_at)&&now+offset<=entryEnd&&seconds>0
 const protectedAttempt=activeChallenge(visible,attempt,submitted,expired)
 // React Native 0.88 inherits FLAG_SECURE at Dialog creation. Switching keys
 // after native acknowledgment creates the protected dialog before any question renders.
 useEffect(()=>{if(!protectedAttempt&&!busy)capture.release()},[protectedAttempt,busy,capture.release])
 const expiredId=useRef("")
 useEffect(()=>{
   const id=attempt?.attemptId??(attemptStatus?.deadline?trackId+":"+attemptStatus.deadline:undefined)
   if(!visible||!expired||!trackId||!id||expiredId.current===id)return
   expiredId.current=id;pendingSave.current=null;activeId.current=null;setReload(v=>v+1)
 },[visible,expired,trackId,attempt?.attemptId,attemptStatus?.deadline])
 useEffect(()=>{
   if(!protectedAttempt||!attempt?.trackId)return
   const signal=(kind:"background"|"foreground")=>void gateway.weeklyCbt("signal",{attemptId:attempt.attemptId,...trackArgs(attempt.trackId),...(session.current?{sessionId:session.current}:{}),kind}).catch(()=>{})
   let prev=AppState.currentState
   const sub=AppState.addEventListener("change",state=>{
     if(state==="background"&&prev!=="background")signal("background")
     if(state==="active"&&prev!=="active"){signal("foreground");setNow(Date.now());setReload(v=>v+1);void flushAnswers()}
     prev=state
   });return()=>sub.remove()
 },[gateway,protectedAttempt,attempt?.attemptId,attempt?.trackId])
 const question=attempt?.questions[questionIndex]
 const answered=attempt?.questions.filter(q=>answers[q.position]!==undefined).length??0
 const total=attempt?.questions.length??0
 const jump=(index:number)=>{if(index!==questionIndex){studyTap();setQuestionIndex(index)}}
 const chooseTrack=(id:string)=>{
   if(id===trackId||busy||checking||protectedAttempt)return
   activeId.current=null;pendingSave.current=null;currentAnswers.current={};setAnswers({});setAttempt(null);setReceipt(null);setBoard(null);setQuestionIndex(0);setShowGrid(false);setSync("saved");setSelectedTrackId(id);setChecking(true);setError("")
 }
 const shareResult=()=>{
   if(!result||!canViewBoard||!submitted)return
   void Share.share({message:`UniBix × TobixFuoye · ${track?.title??status?.round.title??"Weekly CBT challenge"}\nMy verified score: ${result.score}/${result.total}\nTry the challenge: https://app.unibix.com.ng/weekly-cbt`}).catch(()=>setError("Couldn’t open sharing. Try again."))
 }
 const close=()=>{
   if(busy)return
   const leave=()=>{setShowGrid(false);setVisible(false);setAttempt(null);setReceipt(null);setBoard(null);onDismiss?.()}
   if(attempt&&!submitted&&!expired)Alert.alert("Leave this attempt?",attempt.trackId&&sync!=="saved"?"Your timer will keep running. Unsynced selections may not persist after you leave.":"Your timer will keep running. You can return before it ends.",
     [{text:"Keep working",style:"cancel"},{text:"Leave attempt",onPress:leave}])
   else leave()
 }
 return <>
  {!direct&&<Button label="Weekly CBT challenge" icon="trophy-outline" onPress={()=>setVisible(true)}/>}
  <Modal key={capture.android&&capture.ready?"challenge-protected":"challenge-normal"} visible={visible} onRequestClose={close} animationType={reduceMotion||protectedAttempt?"none":"slide"}>
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.body}>
        <Button label="Back to practice" onPress={close} disabled={busy}/>
        <FeatureHeader icon="trophy-outline" title={status?.round.title??"Weekly CBT challenge"} description={status?Math.ceil(duration/60)+" minutes · One attempt per challenge":undefined}/>
        {!status?checking?<StudySkeleton label="Checking for a challenge…" rows={1}/>:<View style={s.panel}>
          <Text style={s.copy}>{error||"No challenge is available right now."}</Text>
          {!checking&&<Button label="Check again" onPress={()=>setReload(value=>value+1)}/>}
        </View>:<>
        {!protectedAttempt&&status.tracks&&status.tracks.length>0&&<View style={s.panel}>
          <Text accessibilityRole="header" style={s.trackHeading}>Choose your challenge</Text>
          {status.tracks.map(item=><View key={item.id} style={s.trackCard}>
            <Button label={item.title} solid={item.id===trackId} disabled={busy||checking||item.id===trackId} onPress={()=>chooseTrack(item.id)}/>
            <Text style={s.copy}>{item.questionCount} questions · {Math.ceil(item.duration_seconds/60)} min · {item.kind==="mixed"&&item.prizeEligible?"Prize-eligible":item.kind==="subject"?"Subject practice · No prize":"No prize"}{item.attempt?.submitted_at?" · Completed":item.attempt?" · Attempt started":""}</Text>
          </View>)}
        </View>}
        {submitted?<FeatureStatus title={result?"Your challenge result":"Attempt submitted"}
          description={result?"Your score is "+result.score+" of "+result.total+".":"Your answers were received. Check back here after staff release the standings."}/>
        :expired?<FeatureStatus title="Time expired" description={track?"The server will use the answers saved before the deadline. Refresh status for confirmation.":"No submission has been recorded for this attempt. Refresh status if you pressed Submit before the deadline."}/>
        :!attempt?<View style={s.panel}>
          <Text style={s.copy}>One timed attempt. Submit your answers before the timer ends. The timer keeps running if you leave.</Text>
          {capture.android&&<Text style={s.captureNotice}>{capture.available?"Screenshots and screen recording are blocked during an active challenge. You can share your result afterwards.":"This app version cannot protect challenge questions. Update UniBix before entering."}</Text>}
          {!entryOpen&&<Text style={s.copy}>{beforeOpening?"Opens "+new Date(status.round.opens_at).toLocaleString("en-NG",{timeZone:"Africa/Lagos"})+" WAT.":"Entry is closed for this challenge."}</Text>}
          <Button solid label={attemptStatus?"Resume challenge":"Start challenge"} disabled={busy||checking||!entryOpen||!capture.available} onPress={()=>void start()}/>
        </View>:!capture.ready?<View style={s.panel}>
          <Text style={s.copy}>Securing this challenge. Questions stay hidden until protection is enabled.</Text>
          <Button label="Retry protection" disabled={busy} onPress={()=>void capture.protect()}/>
        </View>:<>
          {capture.android&&<Text style={s.captureNotice}>Screen capture is blocked while this challenge is active.</Text>}
          {attempt.trackId&&<Text accessibilityLiveRegion="polite" style={s.copy}>{sync==="saved"?"Answers saved to server":sync==="saving"?"Saving answers…":"Answers not synced. Check your connection and retry."}</Text>}
          {attempt.trackId&&sync==="retry"&&<Button label="Retry saving answers" disabled={busy} onPress={()=>void flushAnswers()}/>}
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
        {submitted&&canViewBoard&&result&&<Button label="Share verified result" disabled={busy||capture.android&&capture.ready} onPress={shareResult}/>}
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
const s=StyleSheet.create({safe:{flex:1,backgroundColor:colors.bg},body:{padding:18,gap:12},panel:{gap:10,paddingVertical:12},copy:{color:colors.ink,fontSize:16,lineHeight:22},captureNotice:{color:colors.muted,fontSize:13,lineHeight:19},trackHeading:{color:colors.ink,fontWeight:"800",fontSize:17},trackCard:{gap:5},summary:{flexDirection:"row",alignItems:"center",gap:14,padding:12,borderRadius:18,backgroundColor:colors.panel},flex:{flex:1},clock:{color:colors.cyan,fontSize:27,fontWeight:"900",fontVariant:["tabular-nums"]},cell:{minWidth:44,minHeight:44,paddingHorizontal:9},rank:{color:colors.cyan,fontSize:15,fontWeight:"900",minWidth:40},navigation:{flexDirection:"row",flexWrap:"wrap",gap:8},standing:{flexDirection:"row",justifyContent:"space-between",gap:8}})

