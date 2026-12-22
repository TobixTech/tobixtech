import { useEffect, useId, useRef, useState, type ComponentRef } from "react"
import { AppState,Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { colors, radius, surface, type } from "../theme"
import { Icon } from "../ui"
import { ProgressRing } from "../study-progress/ring"
import { StudySkeleton } from "../study-progress/skeleton"
import { Revision } from "./revision"
import { orderAttempt,reviewAttempt } from "./practice"
import { Count } from "../study-progress/motion"
import { useLearningClock,useStudyActivity } from "../study-progress/activity"
import { studyTap } from "../study-progress/haptics"
import { CampusScreenMotion, useReduceMotion } from "../campus/screen-motion"
import { ReviewTopics, type ReviewStudy } from "./review-topics"
import { ScreenHeading } from "../campus/dashboard"
import drafts from "expo-sqlite/kv-store"
import { parseActiveAttempt, parseSave, questionPositions, sameQuestionSet, secondsRemaining, type ActiveAttempt, type ExamResult, type QuestionFilter } from "./contract"

import { usePlanLimit } from "../account/limit-modal"
import { useAppUpdates } from "../updates/runtime"

export type AttemptTransport = {
  startOrResume(): Promise<unknown>
  saveBatch?(attempt:string,changes:Readonly<Record<string,string>>,revision?:string):Promise<unknown>
  save(attemptId:string, questionId:string, optionId:string, revision?:string): Promise<unknown>
  submit(attemptId:string): Promise<ExamResult>
}

export function NativeAttempt({transport,title,onOpenWebsite,studyActions,renderStudyTopic,reviewStudy,shared=false,resumeExisting=false}:{transport:AttemptTransport;title?:string;onOpenWebsite?:()=>void;studyActions?:import("react").ReactNode;reviewStudy?:ReviewStudy;renderStudyTopic?:(id:string,topic:string)=>import("react").ReactNode;shared?:boolean;resumeExisting?:boolean}) {
  const activity=useStudyActivity()
  const showLimit=usePlanLimit()
  const reduceMotion=useReduceMotion()
  const [sheet,setSheet]=useState<"jump"|"submit"|null>(null)
  const [flags,setFlags]=useState<ReadonlySet<string>>(()=>new Set())
  const [filter,setFilter]=useState<QuestionFilter>("all")
  const [startError,setStartError]=useState(false)
  const scroller=useRef<ComponentRef<typeof ScrollView>>(null)
  const questionY=useRef(0)
  const [attempt,setAttempt]=useState<ActiveAttempt|null>(null)
  const [result,setResult]=useState<ExamResult|null>(null)
  const [previous,setPrevious]=useState<number|null>(null)
  const touch=useLearningClock(!!attempt&&!result)
  const [reviewLimit,showMore]=useState(10)
  const [position,setPosition]=useState(0)
  const [remaining,setRemaining]=useState(0)
  const [status,setStatus]=useState("")
  const [pending,setPending]=useState<Readonly<Record<string,string>>>({})
  const [skipped,setSkipped]=useState(0)
  const pendingCount=Object.keys(pending).length
  const [busy,setBusy]=useState(false)
  const flight=useRef(false)
  const mounted=useRef(true)
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
  const resumedOnOpen=useRef(false)
  const submitting=useRef(false)
  const autoTried=useRef<string|null>(null)
  const protectionKey=useId()
  const setProtected=useAppUpdates()?.setProtected
  const running=!!attempt&&!result||busy
  useEffect(()=>{
    setProtected?.(protectionKey,running)
    return()=>setProtected?.(protectionKey,false)
  },[setProtected,protectionKey,running])

  function sync(raw:unknown,expected?:ActiveAttempt,saved?:{questionId:string;optionId:string}){
    const parsed=expected?parseSave(raw,expected):parseActiveAttempt(raw)
    const next=parsed&&orderAttempt(parsed)
    if(!next||(expected&&(next.id!==expected.id||next.examId!==expected.examId||next.deadlineMs!==expected.deadlineMs||!sameQuestionSet(expected,next))))throw new Error("Unverified attempt")
    if(saved&&next.answers[saved.questionId]!==saved.optionId)throw new Error("Answer not acknowledged")
    setRemaining(secondsRemaining(next.deadlineMs,next.serverNowMs,0))
    setAttempt(next)
    return next
  }
  useEffect(()=>{
    if(!attempt||result)return
    const received=globalThis.performance.now()
    const wall=Date.now()
    const tick=()=>setRemaining(secondsRemaining(attempt.deadlineMs,attempt.serverNowMs,
      Math.max(globalThis.performance.now()-received,Date.now()-wall)))
    const t=setInterval(tick,500)
    const sub=AppState.addEventListener("change",tick)
    return()=>{clearInterval(t);sub.remove()}
  },[attempt,result])
  useEffect(()=>{
    if(attempt&&remaining===0&&!result&&!busy&&!flight.current&&autoTried.current!==attempt.id){
      autoTried.current=attempt.id
      void submit(true)
    }
    // Do not retry every tick after a failure; the student can retry explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[attempt?.id,remaining,result,busy])

  async function start(){
    if(flight.current)return
    flight.current=true;setBusy(true);setStatus("");setStartError(false)
    try{
      const next=sync(await transport.startOrResume())
      setPosition(questionPositions(next,new Set(),"unanswered")[0]??0)
      try{
        const draft=JSON.parse(drafts.getItemSync("cbt:"+next.id)||"null")
        if(draft&&draft.revision===next.revision&&next.deadlineMs>next.serverNowMs){
          const choices:Record<string,string>={}
          for(const q of next.questions){
            const value=draft.choices?.[q.id]
            if(q.options.some(o=>o.id===value)&&next.answers[q.id]!==value)choices[q.id]=value
          }
          setPending(choices)
        }
      }catch{setStatus("Couldn’t restore device draft. Showing server answers.")}
    }
    catch(error){
      const code=typeof error==="object"&&error!==null&&"status" in error?error.status:0
      setStartError(code!==423&&code!==429)
      if(code===429&&mounted.current)showLimit?.({kind:"cbt"})
      setStatus(code===409&&resumeExisting?"This attempt is no longer open. Return to My attempts to see its status.":code===423?"This set is frozen and there is no attempt to resume.":code===422?"This set can’t be displayed here. Open it in UniBix web.":code===429?"Daily CBT limit or temporary request limit reached. Check your plan and try again later.":"Couldn’t open the attempt. Check your connection and try again.")
    }
    finally{flight.current=false;setBusy(false)}
  }
  useEffect(()=>{
    if(!resumeExisting||resumedOnOpen.current)return
    resumedOnOpen.current=true
    void start()
    // The parent keys this screen by the owned attempt ID.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[resumeExisting])

  const firstChange=useRef(0)
  const retryAfter=useRef(0)
  function clearDraft(id:string){
    try{drafts.removeItemSync("cbt:"+id)}catch{/* Stale drafts cannot reopen closed attempts. */}
  }
  function answer(questionId:string,optionId:string){
    if(!attempt||flight.current||remaining===0||result)return
    studyTap()
    const choices={...pending,[questionId]:optionId}
    if(!pendingCount)firstChange.current=Date.now()
    setPending(choices)
    try{
      drafts.setItemSync("cbt:"+attempt.id,JSON.stringify({revision:attempt.revision,choices}))
      setStatus("On this phone · Syncs every 5 answers or 30 seconds")
    }catch{
      firstChange.current=Date.now()-30000
      setStatus("Device storage unavailable. Syncing now…")
    }
  }
  async function retryPending(){
    if(!attempt||flight.current||result||!remaining||!pendingCount)return false
    flight.current=true;setBusy(true);setStatus("Saving answers…")
    try{
      let latest=attempt
      if(transport.saveBatch){
        latest=sync(await transport.saveBatch(attempt.id,pending,attempt.revision),attempt)
      }else{
        for(const [q,o] of Object.entries(pending)){
          latest=sync(await transport.save(latest.id,q,o,latest.revision),latest,{questionId:q,optionId:o})
        }
      }
      if(Object.entries(pending).some(([q,o])=>latest.answers[q]!==o))throw new Error("Missing acknowledgement")
      clearDraft(attempt.id)
      setPending({});firstChange.current=0;retryAfter.current=0
      setStatus("Answers synced.")
      return true
    }catch{
      retryAfter.current=Date.now()+(remaining<=12?2000:15000)
      setStatus("Sync pending. Check your connection and retry.")
      return false
    }finally{flight.current=false;setBusy(false)}
  }
  useEffect(()=>{
    if(!attempt||!pendingCount||busy||result||!remaining)return
    if(!firstChange.current)firstChange.current=Date.now()
    const due=pendingCount>=5||remaining<=12?0:firstChange.current+30000
    const timer=setTimeout(()=>void retryPending(),Math.max(0,Math.max(due,retryAfter.current)-Date.now()))
    const sub=AppState.addEventListener("change",state=>{if(state!=="active")void retryPending()})
    return ()=>{clearTimeout(timer);sub.remove()}
  },[attempt,pending,busy,result,remaining<=12,remaining===0])
  async function submit(automatic=false){
    if(!attempt||flight.current||result||submitting.current)return
    if(!automatic&&remaining>0&&pendingCount&&!await retryPending())return
    setSheet(null);flight.current=true;setBusy(true);submitting.current=true
    setStatus(automatic
      ? (pendingCount?"Time’s up. Submitting server-saved answers only…":"Time’s up. Submitting saved answers…")
      : "Submitting saved answers…")
    try{
      const scored=reviewAttempt(attempt,await transport.submit(attempt.id))
      if(scored.attemptId!==attempt.id||!Number.isInteger(scored.score)||!Number.isInteger(scored.total)||
         scored.total!==attempt.questions.length||scored.score<0||scored.score>scored.total||!Array.isArray(scored.review))throw new Error("Invalid result")
      const unconfirmed=scored.review.filter(row=>Object.hasOwn(pending,row.questionId)&&row.selected!==pending[row.questionId]).length
      clearDraft(attempt.id);setSkipped(unconfirmed);setPending({});setResult(scored);setStatus("")
      void activity?.complete({id:scored.attemptId,exam:attempt.examId,title:title||"CBT",
        answered:scored.review.filter(r=>r.selected!==null).length,score:scored.score,total:scored.total})
        .then(setPrevious,()=>setStatus("Result confirmed. Couldn’t save progress on this phone."))
      studyTap()
      scroller.current?.scrollTo({y:0,animated:false})
    }catch{setStatus("Submission not confirmed. Tap Submit again when connected.")}
    finally{flight.current=false;submitting.current=false;setBusy(false)}
  }
  function confirm(){
    if(remaining===0&&!pendingCount){void submit();return}
    setSheet("submit")
  }
  const current=attempt?.questions[position]
  const currentPending=current&&Object.hasOwn(pending,current.id)?pending[current.id]:undefined
  const displayedChoice=currentPending??(current?attempt?.answers[current.id]:undefined)
  const answered=attempt?Object.keys(attempt.answers).length:0
  const positions=sheet==="jump"&&attempt?questionPositions({...attempt,answers:{...attempt.answers,...pending}},flags,filter):[]
  function jump(index:number){
    if(index!==position)studyTap()
    setPosition(index);setSheet(null)
    scroller.current?.scrollTo({y:questionY.current,animated:false})
  }
  function flag(id:string){
    studyTap()
    setFlags(before=>{const after=new Set(before);if(!after.delete(id))after.add(id);return after})
  }
  return <>
  {attempt&&current&&!result&&<View style={s.timerBar}>
    <View style={{flex:1}}><Text style={s.kicker}>TIMED ATTEMPT</Text><Text numberOfLines={1} style={s.ink}>{title||"Exam practice"}</Text></View>
    <View style={s.chip} accessible accessibilityLabel={Math.floor(remaining/60)+" minutes "+remaining%60+" seconds remaining"}>
      <Icon size={16} color={remaining<=30?colors.warning:colors.cyan} name="timer-outline"/>
      <Text style={[s.timer,remaining<=30&&{color:colors.warning}]}>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")}</Text>
    </View>
  </View>}
  <ScrollView onTouchStart={touch} ref={scroller} contentContainerStyle={s.layout}>
    {(!attempt||result)&&<ScreenHeading overline="UNIBIX · CBT" title={result?"Attempt review":title||"Exam practice"} copy={!attempt?"Take a timed test and review your answers when you finish.":undefined} icon="clipboard-text-outline"/>}
    {!attempt&&busy&&<StudySkeleton label="Opening timed attempt…" rows={2}/>}
    {!attempt&&!busy&&<View style={s.intro}>
      <View style={s.chip}><Icon size={16} name="timer-outline" color={colors.cyan}/><Text style={s.kicker}>TIMED PRACTICE</Text></View>
      <Text style={s.prompt}>{shared?"You’re opening the shared questions":"Start a new attempt or resume"}</Text>
      <Text style={s.muted}>{shared?"Tap below to start or resume this exact CBT. The timer does not start from tapping the shared link.":"Timed practice needs a connection. Your choices save as you go, and the timer keeps running if you leave this screen."}</Text>
      {studyActions}
      <Action label={busy?"Opening…":shared?"Open questions":resumeExisting?"Retry resume":"Start or resume"} disabled={busy} call={()=>void start()}/>
      {startError&&onOpenWebsite&&<Action secondary label="Open in UniBix web" disabled={false} call={onOpenWebsite}/>}
    </View>}
    {attempt&&current&&!result&&<>
      <View style={s.progressCard}>
        <View><Text style={s.kicker}>QUESTION {position+1} OF {attempt.questions.length}</Text><Text style={s.muted}>{answered} saved{pendingCount?" · "+pendingCount+" pending":""}</Text></View>
        <View accessibilityRole="progressbar" accessibilityValue={{min:0,max:attempt.questions.length,now:answered}} style={s.track}>
          <View style={[s.fill,{width:`${100*answered/attempt.questions.length}%`}]}/>
        </View>
      </View>
      <View onLayout={e=>{questionY.current=e.nativeEvent.layout.y}} style={s.controls}>
        <Action secondary label="Question grid" disabled={false} call={()=>setSheet("jump")}/>
        <Action secondary label={flags.has(current.id)?"Remove flag":"Flag question"} disabled={false} call={()=>flag(current.id)}/>
      </View>
      <CampusScreenMotion scene={current.id} style={{gap:10}}>
      <Text style={s.prompt}>{current.text}</Text>
      {current.options.map(o=><Pressable key={o.id} accessibilityRole="radio" accessibilityState={{checked:displayedChoice===o.id,disabled:busy||remaining===0}} disabled={busy||remaining===0} style={[s.card,s.option,displayedChoice===o.id&&s.selected,displayedChoice===o.id&&!!currentPending&&s.pendingCard]} onPress={()=>void answer(current.id,o.id)}>
        <Icon name={displayedChoice===o.id?"radiobox-marked":"radiobox-blank"} color={displayedChoice===o.id?(currentPending?colors.warning:colors.cyan):colors.muted} size={21}/><Text style={[s.ink,{flex:1}]}>{o.text}</Text>
      </Pressable>)}
      </CampusScreenMotion>
      {!!currentPending&&<View style={[s.card,s.pendingCard]}>
        <Text accessibilityLiveRegion="polite" style={s.pendingText}>{busy?"Checking save…":remaining===0?"Time’s up. This choice wasn’t confirmed.":"Not saved to the server yet."}</Text>
        <Action secondary label="Sync now" disabled={busy||remaining===0} call={()=>void retryPending()}/>
      </View>}
      <View style={s.row}><Action secondary label="Previous" disabled={position===0} call={()=>jump(position-1)}/>
        <Action secondary label="Next" disabled={position>=attempt.questions.length-1} call={()=>jump(position+1)}/></View>
      <Action label={remaining===0?"Submit saved answers":"Submit attempt"} disabled={busy} call={confirm}/>
    </>}
    <CampusScreenMotion scene={status}>{!!status&&<Text accessibilityLiveRegion="polite" style={s.muted}>{status}</Text>}</CampusScreenMotion>
    {attempt&&result&&<>
      <View style={s.intro}>
        <View style={s.row}>
          <ProgressRing value={result.score} total={result.total} label="Correct answers" caption={Math.round(100*result.score/result.total)+"%"}/>
          <View style={{flex:1,gap:4}}><Text style={s.kicker}>ATTEMPT SCORE</Text><Text accessibilityRole="header" style={s.score}><Count value={result.score}/> / {result.total}</Text><Text style={s.muted}>Correct answers</Text></View>
        </View>
        {previous!==null&&<Text style={s.ink}>Previous score {previous}% · {Math.round(100*result.score/result.total)-previous>0?"+":""}{Math.round(100*result.score/result.total)-previous} percentage points</Text>}
        {skipped>0&&<Text style={s.pendingText}>{skipped} pending {skipped===1?"choice wasn’t":"choices weren’t"} included in this result.</Text>}
      </View>
      <Revision attempt={attempt} result={result} title={title||"CBT"}/>
      <ReviewTopics attempt={attempt} result={result} study={reviewStudy}/>
      {studyActions}
      {result.review.slice(0,reviewLimit).map(row=>{
        const q=attempt.questions.find(q=>q.id===row.questionId)
        if(!q)return null
        const correct=q.options.find(o=>o.id===row.correct)?.text
        const given=q.options.find(o=>o.id===row.selected)?.text
        if(!correct)return null
        return <View key={row.questionId} style={s.card}>
          <Text style={s.prompt}>{q.text}</Text><Text style={s.muted}>Your answer: {given??"Not answered"}</Text>
          <Text style={s.ink}>Correct answer: {correct}</Text><Text style={s.kicker}>EXPLANATION</Text>
          <Text style={s.muted}>{row.explanation?.trim()||(studyActions?"No explanation is available yet. Read the companion guide above and try the question again.":"No explanation is available for this question yet.")}</Text>
          {renderStudyTopic?.(q.id,q.text+" "+row.explanation)}
        </View>
      })}
      {result.review.length>reviewLimit&&<Action secondary disabled={false} label="Show more answers" call={()=>showMore(n=>n+10)}/>}
    </>}
  </ScrollView>
  <Modal visible={sheet!==null&&!!attempt&&!result} transparent animationType={reduceMotion?"none":"fade"} onRequestClose={()=>setSheet(null)}>
    <View style={s.overlay}>
      <View accessibilityViewIsModal style={s.sheet}>
      {sheet==="jump"&&attempt&&<>
        <Text style={s.kicker}>CBT · QUESTION MAP</Text>
        <Text accessibilityRole="header" style={s.sheetTitle}>Jump to a question</Text>
        <Text style={s.muted}>{answered} of {attempt.questions.length} answered · {flags.size} flagged</Text>
        <View style={s.wrap}>{(["all","unanswered","flagged"] as const).map(k=><Pressable key={k} accessibilityRole="button" accessibilityState={{selected:filter===k}} onPress={()=>setFilter(k)} style={[s.filter,filter===k&&s.selected]}><Text style={s.ink}>{k[0].toUpperCase()+k.slice(1)}</Text></Pressable>)}</View>
        <ScrollView style={s.gridScroll} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
          {positions.map(index=>{
            const q=attempt.questions[index],waiting=Object.hasOwn(pending,q.id),saved=Object.hasOwn(attempt.answers,q.id),flagged=flags.has(q.id)
            return <Pressable key={q.id} accessibilityRole="button" accessibilityLabel={"Question "+(index+1)+", "+(waiting?"save pending":saved?"saved":"unanswered")+(flagged?", flagged":"")} accessibilityState={{selected:position===index}} onPress={()=>jump(index)} style={[s.cell,saved&&!waiting&&s.saved,waiting&&s.pendingCard,flagged&&s.flagged,position===index&&s.cellCurrent]}>
              <Text style={[s.cellText,saved&&s.savedText]}>{index+1}</Text>{flagged&&<Text style={s.flagDot}>•</Text>}
            </Pressable>
          })}
          {!positions.length&&<Text style={s.muted}>{filter==="flagged"?"No flagged questions yet.":"All questions answered."}</Text>}
        </ScrollView>
        <Action secondary label="Back to question" disabled={false} call={()=>setSheet(null)}/>
      </>}
      {sheet==="submit"&&attempt&&<>
        <Text style={s.kicker}>UNIBIX · SUBMIT PRACTICE</Text>
        <Text accessibilityRole="header" style={s.sheetTitle}>Submit this attempt?</Text>
        <View style={s.card}>
          <Text style={s.ink}>{answered} saved · {attempt.questions.length-answered} without a saved answer</Text>
          {pendingCount>0&&<Text style={s.pendingText}>{pendingCount} {pendingCount===1?"choice hasn’t":"choices haven’t"} been confirmed. Only answers already saved on the server count.</Text>}
          <Text style={s.muted}>Only saved answers count. You can review your answers after submitting.</Text>
        </View>
        {pendingCount>0&&remaining>0&&<Action label="Sync now" disabled={busy} call={()=>void retryPending()}/>}
        <Action secondary={pendingCount>0&&remaining>0} label={remaining>0&&pendingCount?"Save and submit":"Submit saved answers"} disabled={busy} call={()=>void submit()}/>
        <Action secondary label="Keep working" disabled={false} call={()=>setSheet(null)}/>
      </>}
      </View>
    </View>
  </Modal>
  </>
}
function Action({label,disabled,call,secondary=false}:{label:string;disabled:boolean;call:()=>void;secondary?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={call} style={[s.action,secondary&&s.secondary,disabled&&{opacity:.48}]}><Text style={[s.actionText,secondary&&{color:colors.ink}]}>{label}</Text></Pressable>
}
const s=StyleSheet.create({
  timerBar:{...surface.highlight,flexDirection:"row",alignItems:"center",gap:8,paddingHorizontal:12,paddingVertical:8,marginHorizontal:14,marginTop:4},
  layout:{width:"100%",maxWidth:620,alignSelf:"center",padding:18,gap:12},
  controls:{flexDirection:"row",flexWrap:"wrap",gap:8},
  overlay:{flex:1,backgroundColor:"#03090ECF",alignItems:"center",justifyContent:"center",padding:18},
  sheet:{maxWidth:540,width:"100%",maxHeight:"90%",padding:17,gap:12,borderRadius:27,borderWidth:1,borderColor:colors.line,backgroundColor:colors.bg},
  sheetTitle:{color:colors.ink,fontSize:22,fontWeight:"900"},
  wrap:{flexDirection:"row",flexWrap:"wrap",gap:7},
  filter:{minHeight:44,borderWidth:1,borderColor:colors.line,borderRadius:999,justifyContent:"center",paddingHorizontal:12},
  gridScroll:{flexGrow:0,flexShrink:1,minHeight:48,maxHeight:350},
  cell:{height:46,width:46,alignItems:"center",justifyContent:"center",borderRadius:13,borderColor:colors.line,borderWidth:1,backgroundColor:colors.panel},
  cellCurrent:{borderColor:colors.cyan,borderWidth:2},
  cellText:{color:colors.ink,fontWeight:"800"},
  saved:{backgroundColor:colors.cyanDim},savedText:{color:colors.cyan},
  pendingCard:{borderColor:colors.warning},pendingText:{color:colors.warning,lineHeight:20,fontWeight:"700"},
  flagged:{borderColor:colors.warning},flagDot:{position:"absolute",color:colors.warning,fontWeight:"900",top:0,right:4},
  intro:{...surface.highlight,padding:18,gap:10},
  kicker:{color:colors.cyan,letterSpacing:1.1,fontSize:10,fontWeight:"900"},
  chip:{alignSelf:"flex-start",flexDirection:"row",alignItems:"center",gap:6,borderRadius:99,backgroundColor:colors.bg,paddingHorizontal:10,paddingVertical:7},
  timer:{color:colors.cyan,fontSize:16,fontWeight:"900",fontVariant:["tabular-nums"]},
  progressCard:{...surface.card,padding:14,gap:9},
  track:{height:5,borderRadius:99,backgroundColor:colors.line,overflow:"hidden"},
  fill:{height:5,borderRadius:99,backgroundColor:colors.cyan},
  option:{minHeight:53,flexDirection:"row",alignItems:"center",gap:10},
  secondary:{backgroundColor:colors.panel,borderColor:colors.line,borderWidth:1,flexGrow:1},
  score:{color:colors.cyan,fontSize:20,fontWeight:"800"},
  row:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:10},
  muted:{color:colors.muted,lineHeight:21},
  ink:{color:colors.ink,lineHeight:21},
  prompt:{color:colors.ink,...type.section},
  card:{...surface.card,padding:16,gap:8},
  selected:{borderColor:colors.cyan,backgroundColor:colors.cyanDim},
  action:{borderRadius:radius.pill,backgroundColor:colors.cyan,minHeight:48,paddingHorizontal:17,justifyContent:"center",alignItems:"center"},
  actionText:{color:colors.darkInk,fontWeight:"800"},
})
