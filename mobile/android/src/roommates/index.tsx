import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react"
import {useStudyActivity} from "../study-progress/activity"
import {useSQLiteContext} from "expo-sqlite"
import {readValue,writeValue} from "../local"
import { Alert, AppState, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { colors } from "../theme"
import { Button, Icon } from "../ui"
import { UnibixLoader } from "../unibix-loader"
import {
  areas, areaLabels, readBudget, readChat, readHome, roommateMatchReasons, sleepLabels, sleeps, studies, studyLabels,
  type Candidate, type Home, type Message, type Preferences, type RoommatesAction, type RoommatesRequest,
} from "./model"
export type { RoommatesRequest } from "./model"

const messageID=()=>globalThis.crypto?.randomUUID?.() ?? "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{
  const n=Math.floor(Math.random()*16);return (c==="x"?n:(n&3)|8).toString(16)
})

type Props = { request?: RoommatesRequest; onBack: () => void }
const issue = (e: unknown, fallback: string) => e instanceof Error && e.message.trim().length <= 150 && e.message.trim() ? e.message : fallback
const naira = (n:number) => "₦" + n.toLocaleString("en-NG")
const opts = { area: areaLabels, sleep: sleepLabels, study: studyLabels }

export function RoommatesScreen({ request, onBack }: Props) {
  const [home,setHome]=useState<Home|null>(null)
  const [editing,setEditing]=useState(false)
  const [tab,setTab]=useState<"discover"|"requests">("discover")
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState("")
  const [loading,setLoading]=useState(true)
  const [messageState,setMessageState]=useState<{matchId:string;items:Message[]}|null>(null)
  const [chat,setChat]=useState(false)
  const [chatError,setChatError]=useState("")
  const [draft,setDraft]=useState("")
  const [foreground,setForeground]=useState(AppState.currentState!=="background"&&AppState.currentState!=="inactive")
  const fetchHomeRef=useRef<AbortController|null>(null)
  const fetchChatRef=useRef<AbortController|null>(null)
  const actionRef=useRef<AbortController|null>(null)
  const mounted=useRef(true)
  const arrivalShown=useRef(false)
  const retrySend=useRef<{match:string;body:string;key:string}|null>(null)
  const scroll=useRef<ComponentRef<typeof ScrollView>|null>(null)
  useEffect(()=>{
    mounted.current=true
    return()=>{mounted.current=false;fetchHomeRef.current?.abort();fetchChatRef.current?.abort();actionRef.current?.abort()}
  },[])
  useEffect(()=>{
    const sub=AppState.addEventListener("change",current=>setForeground(current==="active"))
    return()=>sub.remove()
  },[])
  const loadHome=useCallback(async(showProgress=false)=>{
    if(!request){setLoading(false);return}
    fetchHomeRef.current?.abort()
    const c=new AbortController();fetchHomeRef.current=c
    setError("");if(showProgress)setLoading(true)
    try {
      const next=readHome(await request("roommates-home",{},c.signal))
      if(!c.signal.aborted&&mounted.current)setHome(next)
    } catch (e) {
      if(!c.signal.aborted&&mounted.current)setError(issue(e,"Couldn’t load Roommates."))
    } finally {
      if(!c.signal.aborted&&mounted.current)setLoading(false)
    }
  },[request])
  useEffect(()=>{void loadHome(true);return()=>fetchHomeRef.current?.abort()},[loadHome])
  const accepted=home?.match?.state==="accepted"?home.match:null
  const chatID=chat?accepted?.id:undefined
  const account=useStudyActivity()?.account, db=useSQLiteContext()
  const [unread,count]=useState(0)
  const marker=account&&accepted?"roommate-seen:"+account+":"+accepted.id:null
  useEffect(()=>{
    count(0)
    if(!accepted||!request||!foreground||!marker||chat)return
    const c=new AbortController(),id=accepted.id
    let running=false
    async function check(){
      if(!request||!marker||running)return
      running=true
      try{
        const [last,data]=await Promise.all([readValue(db,marker),request("roommates-chat",{match:id},c.signal)])
        if(!c.signal.aborted)count(readChat(data).filter(m=>!m.mine&&Date.parse(m.sentAt)>Number(last)).length)
      }catch{}finally{running=false}
    }
    void check()
    const timer=setInterval(()=>void check(),60000)
    return()=>{c.abort();clearInterval(timer)}
  },[db,request,foreground,marker,chat,accepted?.id])
  useEffect(()=>{
    if(chatID&&foreground&&marker&&messageState?.matchId===chatID&&messageState.items.length){
      const seen=Math.max(...messageState.items.map(x=>Date.parse(x.sentAt)))
      void writeValue(db,marker,String(seen)).catch(()=>{})
    }
  },[db,chatID,marker,messageState,foreground])
  const messages=chatID&&messageState?.matchId===chatID?messageState.items:[]
  useEffect(()=>{
    if(chat&&!accepted){ setChat(false);setMessageState(null);setDraft("");retrySend.current=null }
  },[accepted,chat])
  const refreshChat=useCallback(async(id:string)=>{
    if(!request)return
    fetchChatRef.current?.abort()
    const c=new AbortController();fetchChatRef.current=c
    try {
      const next=readChat(await request("roommates-chat",{match:id},c.signal))
      if(!c.signal.aborted&&mounted.current){setMessageState({matchId:id,items:next});setChatError("")
        if(!arrivalShown.current){arrivalShown.current=true;requestAnimationFrame(()=>scroll.current?.scrollToEnd({animated:false}))}}
    } catch(e){
      if(!c.signal.aborted&&mounted.current){
        const status=e&&typeof e==="object"&&"status" in e?e.status:null
        if(status===401||status===403||status===404){
          setMessageState(null);setDraft("");retrySend.current=null;setChat(false);setTab("requests");void loadHome()
        }else setChatError("Couldn’t refresh messages. Previously loaded messages remain visible.")
      }
    }
  },[request,loadHome])
  useEffect(()=>{
    if(!chatID||!foreground)return
    void refreshChat(chatID)
    const timer=setInterval(()=>void refreshChat(chatID),12000)
    return()=>{clearInterval(timer);fetchChatRef.current?.abort()}
  },[chatID,foreground,refreshChat])

  async function perform(action:RoommatesAction,args:Record<string,unknown>={},after?:()=>void){
    if(!request||actionRef.current)return
    const c=new AbortController();actionRef.current=c;setBusy(true);setError("")
    try{
      await request(action,args,c.signal)
      if(!mounted.current||c.signal.aborted)return
      after?.()
      await loadHome()
    }catch(e){
      if(mounted.current&&!c.signal.aborted)setError(issue(e,"Couldn’t update Roommates."))
    }finally{
      if(actionRef.current===c)actionRef.current=null
      if(mounted.current&&!c.signal.aborted)setBusy(false)
    }
  }
  async function send(){
    const body=draft.trim()
    if(!chatID||!body||!request||actionRef.current)return
    const last=retrySend.current
    const key=last&&last.match===chatID&&last.body===body?last.key:messageID()
    retrySend.current={match:chatID,body,key}
    const c=new AbortController();actionRef.current=c;setBusy(true);setChatError("")
    try{
      await request("roommates-send",{match:chatID,body,clientId:key},c.signal)
      if(!mounted.current||c.signal.aborted)return
      retrySend.current=null;setDraft("")
      await refreshChat(chatID)
      scroll.current?.scrollToEnd({animated:true})
    }catch(e){if(mounted.current&&!c.signal.aborted)setChatError(issue(e,"Message not confirmed. You can retry."))}
    finally{
      if(actionRef.current===c)actionRef.current=null
      if(mounted.current&&!c.signal.aborted)setBusy(false)
    }
  }
  const pause=()=>Alert.alert("Pause roommate matching?","Your profile will be hidden and any current request or chat will close.",[
    {text:"Keep matching",style:"cancel"},{text:"Pause matching",style:"destructive",onPress:()=>void perform("roommates-pause")},
  ])
  const end=(match:string,block:boolean)=>Alert.alert(block?"Disconnect and block?":"Close this match?",
    block?"You won’t be shown to each other or be able to message through this match.":"You won’t be able to message through this match.",
    [{text:"Cancel",style:"cancel"},{text:block?"Block":"Close match",style:"destructive",onPress:()=>void perform("roommates-disconnect",{match,block},()=>{setChat(false);setMessageState(null);setDraft("");retrySend.current=null})}])
  const select=(candidate:Candidate)=>Alert.alert("Send a match request?",`${candidate.name} must accept before you can message each other.`,[
    {text:"Cancel",style:"cancel"}, {text:"Send request",onPress:()=>void perform("roommates-invite",{candidate:candidate.id},()=>setTab("requests"))},
  ])

  const profile=home?.profile
  const setSection=(next:"discover"|"requests"|"chat")=>{
    if(next==="chat"){
      if(!accepted||chat)return
      setEditing(false);setChatError("");arrivalShown.current=false;setChat(true)
    }else{
      if(chat){setChat(false);setChatError("")}
      setEditing(false);setTab(next)
    }
  }
  const activeTab=chat?"chat":tab
  return <View style={s.outer}>
    <View style={s.header}>
      <Pressable accessibilityRole="button" accessibilityLabel={chat?"Back to Roommates":"Back to campus"} onPress={()=>{
        if(chat)setSection("requests")
        else if(editing)setEditing(false)
        else onBack()
      }} style={s.back}><Icon name="arrow-left" size={23} color={colors.ink}/></Pressable>
      <View style={{flex:1}}><Text style={s.kicker}>FUOYE CAMPUS</Text><Text style={s.title} accessibilityRole="header">{chat?accepted?.name??"Roommates":"Roommates"}</Text></View>
      {chat?<Icon name="lock-outline" size={21} color={colors.cyan}/>:null}
    </View>
    {!editing&&!!profile?.active&&<View accessibilityRole="tabbar" style={s.tabs}>{([["discover","Discover"],["requests","Requests"],["chat","Chat"]] as const).map(([id,label])=><Pressable key={id} accessibilityRole="tab" accessibilityState={{selected:activeTab===id,disabled:id==="chat"&&!accepted}} disabled={id==="chat"&&!accepted} onPress={()=>setSection(id)} style={[s.chip,s.tab,activeTab===id&&s.chipSelected,id==="chat"&&!accepted&&s.disabledTab]}>
      <Text style={activeTab===id?s.tabOn:s.tabText}>{label}{id==="chat"&&unread>0?" ("+unread+")":""}{id==="requests"&&home?.match?.state==="pending"&&!home.match.outgoing?" (1)":""}</Text>
    </Pressable>)}</View>}
    {chatID ? <>
      <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={s.stack} keyboardShouldPersistTaps="handled">
        <Text style={s.help}>Only you and your match can use this chat. Don’t share payment details or verification codes.</Text>
        {!!chatError&&<View style={s.card}>
          <Text accessibilityRole="alert" style={s.problem}>{chatError}</Text>
          <Button label="Refresh chat" icon="refresh" onPress={()=>void refreshChat(chatID)} disabled={busy}/>
        </View>}
        {!messages.length&&!chatError&&<Text style={s.help}>Say hello and agree on what you’re looking for.</Text>}
        {messages.map(m=><View key={m.id} style={[s.bubble,m.mine&&s.mine]}>
          <Text style={s.label}>{m.body}</Text><Text style={s.timestamp}>{new Date(m.sentAt).toLocaleTimeString("en-NG",{hour:"2-digit",minute:"2-digit"})}</Text>
        </View>)}
      </ScrollView>
      <View style={s.composer}>
        <TextInput accessibilityLabel="Message" placeholder="Write a message…" placeholderTextColor={colors.muted} value={draft}
          onChangeText={setDraft} editable={!busy} multiline maxLength={1000} style={[s.input,{flex:1,maxHeight:96}]}/>
        <Button label="Send" icon="send-outline" solid disabled={busy||!draft.trim()} onPress={()=>void send()}/>
      </View>
    </> : <ScrollView style={{flex:1}} contentContainerStyle={s.stack} keyboardShouldPersistTaps="handled">
      {loading?<UnibixLoader compact label="Checking roommate matches…"/>:null}
      {!!error&&<View style={s.card}><Text accessibilityRole="alert" style={s.problem}>{error}</Text>
        <Button label="Refresh" icon="refresh" disabled={busy} onPress={()=>void loadHome()}/></View>}
      {!request&&<View style={s.card}><Text style={s.label}>Sign in and connect to the internet to use Roommates.</Text></View>}
      {!loading&&home&&(editing||!profile?.active)&&<ProfileForm initial={profile??undefined} busy={busy} onSave={pref=>
        void perform("roommates-save",{...pref,discoverable:true},()=>setEditing(false))}/>}
      {!loading&&home&&profile?.active&&!editing&&<>
        {tab==="discover"&&<View style={s.card}>
          <Text style={s.label}>{areaLabels[profile.area]} · Up to {naira(profile.budget)} a year</Text>
          <Text style={s.help}>{profile.listed?"Matching is on. Only your first name and roommate preferences are shown.":"Your listing expired. Save your preferences again to appear in suggestions."}</Text>
          <Button label="Edit preferences" icon="tune-variant" disabled={busy} onPress={()=>setEditing(true)}/>
          <Button label="Pause matching" icon="pause-circle-outline" disabled={busy} onPress={pause}/>
        </View>}
        {tab==="requests"&&home.match ? <View style={s.card}>
          <Text style={s.cardTitle}>{home.match.name}</Text>
          {home.match.state==="accepted"?<>
            <Text style={s.help}>You both agreed to match. Your chat is ready.</Text>
            <Button label="Open chat" icon="message-text-outline" solid disabled={busy} onPress={()=>setSection("chat")}/>
            <Button label="Close match" disabled={busy} onPress={()=>end(home.match!.id,false)}/>
            <Button label="Disconnect and block" disabled={busy} onPress={()=>end(home.match!.id,true)}/>
          </>:home.match.outgoing?<>
            <Text style={s.help}>Request sent. Chat opens after they accept.</Text>
            <Button label="Withdraw request" disabled={busy} onPress={()=>end(home.match!.id,false)}/>
          </>:<>
            <Text style={s.help}>This student would like to match with you. Accept only if you want to open a chat.</Text>
            <Button label="Accept request" solid disabled={busy} onPress={()=>void perform("roommates-decide",{match:home.match!.id,decision:"accept"})}/>
            <Button label="Decline" disabled={busy} onPress={()=>void perform("roommates-decide",{match:home.match!.id,decision:"decline"})}/>
            <Button label="Block request" disabled={busy} onPress={()=>end(home.match!.id,true)}/>
          </>}
        </View>:tab==="requests"?<View style={s.card}><Text style={s.cardTitle}>No requests yet</Text><Text style={s.help}>Discover roommates and send a match request when you’re ready.</Text><Button label="Discover roommates" onPress={()=>setSection("discover")}/></View>:<>
          <Text style={s.cardTitle} accessibilityRole="header">Suggested roommates</Text>
          {home.match&&<View style={s.card}><Text style={s.help}>You have a current match. Finish or close it before sending another request.</Text><Button label="See your match" onPress={()=>setSection("requests")}/></View>}
          {!home.match&&(home.candidates.length===0?<Text style={s.help}>No available matches yet. Check again after more students join.</Text>:[...home.candidates].sort((a,b)=>roommateMatchReasons(profile,b).length-roommateMatchReasons(profile,a).length).map(c=>
            <View key={c.id} style={s.card}>
              <Text style={s.cardTitle}>{c.name}</Text>
              <Text style={s.help}>{areaLabels[c.area]} · Up to {naira(c.budget)} a year</Text>
              <Text style={s.help}>{sleepLabels[c.sleep]} · {studyLabels[c.study]} study space</Text>
              <Text style={s.help}>{roommateMatchReasons(profile,c).length} matching preferences · Confirm the details in chat</Text>
              {roommateMatchReasons(profile,c).map(reason=><Text key={reason} style={s.matchReason}>✓ {reason}</Text>)}
              <Button label="Request match" disabled={busy} icon="account-plus-outline" onPress={()=>select(c)}/>
            </View>))}
        </>}
        <Button label="Refresh matches" icon="refresh" disabled={busy} onPress={()=>void loadHome()}/>
      </>}
    </ScrollView>}
  </View>
}

function ProfileForm({initial,busy,onSave}:{initial?:Preferences;busy:boolean;onSave:(p:Preferences)=>void}){
  const [area,setArea]=useState<Preferences["area"]>(initial?.area??"any")
  const [sleep,setSleep]=useState<Preferences["sleep"]>(initial?.sleep??"flexible")
  const [study,setStudy]=useState<Preferences["study"]>(initial?.study??"either")
  const [budget,setBudget]=useState(initial?.budget.toString()??"")
  const [agree,setAgree]=useState(false)
  const amount=readBudget(budget)
  return <View style={s.card}>
    <Text style={s.cardTitle} accessibilityRole="header">{initial?"Your preferences":"Find a roommate"}</Text>
    <Text style={s.help}>Set your preferences for the FUOYE campus. Existing website roommate chats don’t appear here.</Text>
    <Choice label="Area" values={areas} labels={opts.area} value={area} onChange={setArea}/>
    <Choice label="Sleep schedule" values={sleeps} labels={opts.sleep} value={sleep} onChange={setSleep}/>
    <Choice label="Study space" values={studies} labels={opts.study} value={study} onChange={setStudy}/>
    <Text style={s.label}>Maximum budget per year (₦)</Text>
    <TextInput accessibilityLabel="Maximum budget in naira per year" keyboardType="number-pad" value={budget} maxLength={7}
      onChangeText={v=>setBudget(v.replace(/[^0-9]/g,""))} placeholder="For example, 120000" placeholderTextColor={colors.muted} style={s.input}/>
    {budget!==""&&amount===null&&<Text style={s.help}>Enter a budget from ₦10,000 to ₦3,000,000.</Text>}
    <Pressable accessibilityRole="checkbox" accessibilityState={{checked:agree}} onPress={()=>setAgree(v=>!v)} style={s.consent}>
      <Icon name={agree?"checkbox-marked-outline":"checkbox-blank-outline"} size={24} color={colors.cyan}/>
      <Text style={s.help}>Show my first name, budget and preferences to other verified FUOYE students who opt in.</Text>
    </Pressable>
    <Button label="Save and turn on matching" disabled={busy||!agree||amount===null} solid onPress={()=>{
      if(amount!==null&&agree)onSave({area,sleep,study,budget:amount})
    }}/>
  </View>
}

function Choice<T extends string>({label,values,labels,value,onChange}:{label:string;values:readonly T[];labels:Record<T,string>;value:T;onChange:(v:T)=>void}){
  return <View style={{gap:8}}><Text style={s.label}>{label}</Text><View style={s.choices}>
    {values.map(v=><Pressable key={v} accessibilityRole="radio" accessibilityState={{selected:value===v}} onPress={()=>onChange(v)}
      style={[s.chip,value===v&&s.chipSelected]}><Text style={s.label}>{labels[v]}</Text></Pressable>)}
  </View></View>
}
const s=StyleSheet.create({
  outer:{flex:1,backgroundColor:colors.bg},
  tabs:{flexDirection:"row",flexWrap:"wrap",gap:6,paddingHorizontal:15,paddingVertical:7,borderBottomWidth:1,borderBottomColor:colors.line},
  tab:{flexGrow:1,alignItems:"center"},tabText:{color:colors.muted,fontWeight:"700"},tabOn:{color:colors.cyan,fontWeight:"800"},
  disabledTab:{opacity:.55},matchReason:{color:colors.cyan,fontSize:13,lineHeight:19},
  header:{borderBottomWidth:1,borderBottomColor:colors.line,flexDirection:"row",alignItems:"center",gap:12,paddingHorizontal:15,paddingVertical:12},
  back:{width:46,height:46,borderWidth:1,borderColor:colors.line,borderRadius:15,backgroundColor:colors.panel,alignItems:"center",justifyContent:"center"},
  title:{color:colors.ink,fontSize:25,fontWeight:"900"},
  kicker:{color:colors.cyan,fontSize:10,fontWeight:"800",letterSpacing:2},
  stack:{padding:16,gap:13,paddingBottom:28},
  card:{padding:14,gap:10,borderRadius:19,borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel},
  cardTitle:{fontWeight:"800",fontSize:19,color:colors.ink},
  label:{color:colors.ink,fontSize:15,fontWeight:"600",lineHeight:21},
  help:{flexShrink:1,color:colors.muted,fontSize:14,lineHeight:21},
  problem:{color:colors.warning,fontSize:15,lineHeight:21},
  timestamp:{color:colors.muted,fontSize:11,marginTop:3},
  input:{minHeight:46,backgroundColor:colors.panelUp,borderColor:colors.line,borderWidth:1,borderRadius:13,color:colors.ink,paddingHorizontal:12,paddingVertical:10,fontSize:15},
  choices:{flexDirection:"row",flexWrap:"wrap",gap:7},
  chip:{minHeight:44,paddingHorizontal:11,paddingVertical:10,borderRadius:12,borderColor:colors.line,borderWidth:1},
  chipSelected:{borderColor:colors.cyan,backgroundColor:colors.cyanDim},
  consent:{flexDirection:"row",gap:9,minHeight:46,alignItems:"center",paddingVertical:5},
  composer:{paddingHorizontal:12,paddingVertical:9,flexDirection:"row",gap:8,alignItems:"center",borderTopWidth:1,borderTopColor:colors.line,backgroundColor:colors.bg},
  bubble:{alignSelf:"flex-start",maxWidth:"86%",borderWidth:1,borderColor:colors.line,borderRadius:13,backgroundColor:colors.panel,paddingHorizontal:12,paddingVertical:8},
  mine:{alignSelf:"flex-end",backgroundColor:colors.cyanDim},
})
