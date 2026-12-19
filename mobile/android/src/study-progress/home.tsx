import { useEffect, useState } from "react"
import { AppState, Pressable, StyleSheet, Text, TextInput, View } from "react-native"
import { useSQLiteContext } from "expo-sqlite"
import { readValue, removeValue, writeValue } from "../local"
import { colors, surface, type } from "../theme"
import { Button, Icon } from "../ui"
import { useStudyActivity } from "./activity"
import { studyTap } from "./haptics"
import {Calendar} from "./calendar"
import {Count} from "./motion"
import { dailyGoal as defaultGoal, daysUntil, studyDay, studyStreak } from "./model"
import { ProgressRing } from "./ring"
import { StudySkeleton } from "./skeleton"

type Plan = { title:string;date:string }
type Snapshot = { completed:number;streak:number;plan:Plan|null }
const empty:Snapshot={completed:0,streak:0,plan:null}

export function StudyHome(){
  const db=useSQLiteContext()
  const activity=useStudyActivity()
  const account=activity?.account
  const key="unibix:exam-target:"+account
  const [dailyGoal,setGoal]=useState(defaultGoal)
  const [today,setToday]=useState(studyDay)
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null)
  const [editing,setEditing]=useState(false)
  const [title,setTitle]=useState(""),[date,setDate]=useState("")
  const [error,setError]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0)
  useEffect(()=>{
    const update=()=>setToday(studyDay())
    const timer=setInterval(update,30_000)
    const listener=AppState.addEventListener("change",update)
    return()=>{clearInterval(timer);listener.remove()}
  },[])
  useEffect(()=>{
    if(!account)return
    let current=true
    void Promise.all([
      db.getAllAsync<{day:string;total:number}>("SELECT day, COUNT(*) AS total FROM study_activity WHERE account = ? GROUP BY day",account),
      readValue(db,key),readValue(db,"goal:"+account),
    ]).then(([days,saved,goal])=>{
      if(!current)return
      if([1,3,5].includes(Number(goal)))setGoal(Number(goal))
      let plan:Plan|null=null
      try{
        const parsed=JSON.parse(saved??"null")
        if(typeof parsed?.title==="string"&&typeof parsed.date==="string"&&daysUntil(parsed.date,today)!==null)plan=parsed
      }catch{}
      setSnapshot({completed:days.find(row=>row.day===today)?.total??0,streak:studyStreak(days.map(row=>row.day),today),plan})
    }).catch(()=>{if(current){setError("Couldn’t load study progress.");setSnapshot(empty)}})
    return()=>{current=false}
  },[account,key,db,today,activity?.revision,refresh])
  async function save(remove=false){
    if(busy||!account)return
    const target=daysUntil(date.trim(),today)
    if(!remove&&(!title.trim()||target===null||target<0)){
      setError("Enter an exam name and a date today or later in YYYY-MM-DD format.");return
    }
    setError("");setBusy(true)
    try{
      if(remove)await removeValue(db,key)
      else await writeValue(db,key,JSON.stringify({title:title.trim(),date:date.trim()}))
      setEditing(false);setRefresh(value=>value+1);studyTap()
    }catch{setError("Couldn’t save your exam date. Try again.")}
    finally{setBusy(false)}
  }
  if(!snapshot)return <StudySkeleton label="Loading study progress…"/>
  const remaining=snapshot.plan?daysUntil(snapshot.plan.date,today):null
  return <View style={s.stack}>
    <View style={s.card}>
      <View style={s.row}>
        <ProgressRing size={82} value={snapshot.completed} total={dailyGoal} label="Today’s study goal" caption={Math.min(snapshot.completed,dailyGoal)+"/"+dailyGoal}/>
        <View style={s.flex}>
          <Text accessibilityRole="header" style={s.title}>Today’s study goal</Text>
          <Text style={s.copy}>{snapshot.completed>=dailyGoal?"Goal complete":dailyGoal-snapshot.completed+" activities to go"}</Text>
          <Text style={s.small}>Study a chapter or finish a CBT attempt.</Text>
        </View>
      </View>
      <View style={s.actions}>{[1,3,5].map(n=><Button key={n} style={{minHeight:44,flex:1,paddingHorizontal:4}} solid={dailyGoal===n} label={n+"/day"} disabled={busy} onPress={()=>{
        setBusy(true);void writeValue(db,"goal:"+account,String(n)).then(()=>{setGoal(n);studyTap()},()=>setError("Couldn’t save daily goal.")).finally(()=>setBusy(false))
      }}/>)}</View>
      <View style={[s.row,s.streak]}><Icon name="fire" size={23} color={colors.warning}/>
        <Text style={s.title}><Count value={snapshot.streak}/> {snapshot.streak===1?"day":"days"} in a row</Text>
      </View>
    </View>
    <View style={s.card}>
      <View style={s.row}><Icon name="calendar-clock-outline" size={25} color={colors.cyan}/>
        <View style={s.flex}>
          <Text accessibilityRole="header" style={s.title}>{snapshot.plan?.title??"Next exam"}</Text>
          <Text style={s.copy}>{remaining===null?"Set a date for your countdown.":remaining===0?"Exam day":remaining<0?"Exam date passed":remaining+" "+(remaining===1?"day":"days")+" to go"}</Text>
          {snapshot.plan&&<Text style={s.small}>{snapshot.plan.date}</Text>}
        </View>
        {!editing&&<Pressable accessibilityRole="button" style={s.edit} onPress={()=>{
          studyTap();setTitle(snapshot.plan?.title??"");setDate(snapshot.plan?.date??"");setError("");setEditing(true)
        }}><Text style={s.link}>{snapshot.plan?"Edit":"Set date"}</Text></Pressable>}
      </View>
      {editing&&<>
        <TextInput accessibilityLabel="Exam name" placeholder="Exam name" placeholderTextColor={colors.muted} style={s.input} value={title} onChangeText={setTitle} editable={!busy} maxLength={72}/>
        <TextInput accessibilityLabel="Exam date, YYYY-MM-DD" placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} style={s.input} value={date} onChangeText={setDate} editable={!busy} maxLength={10}/>
        <View style={s.actions}>
          <Button solid label="Save date" disabled={busy} onPress={()=>void save()}/>
          <Button label="Cancel" disabled={busy} onPress={()=>{setEditing(false);setError("")}}/>
          {snapshot.plan&&<Button label="Remove date" disabled={busy} onPress={()=>void save(true)}/>}
        </View>
      </>}
      {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    </View>
    {!!account&&<Calendar account={account} today={today}/>}
  </View>
}
const s=StyleSheet.create({
  stack:{gap:10},card:{...surface.card,padding:14,gap:10},row:{flexDirection:"row",gap:10,alignItems:"center"},
  flex:{flex:1,gap:3},title:{...type.cardTitle,color:colors.ink},copy:{...type.small,color:colors.ink},small:{...type.small,color:colors.muted},
  streak:{paddingTop:9,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:colors.line},
  edit:{minHeight:44,justifyContent:"center",paddingHorizontal:4},link:{...type.button,color:colors.cyan},
  input:{...surface.input,padding:11,color:colors.ink},actions:{flexDirection:"row",flexWrap:"wrap",gap:8},error:{...type.small,color:colors.warning},
})
