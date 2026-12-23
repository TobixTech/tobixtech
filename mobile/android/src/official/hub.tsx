import type {SharedTarget} from "../share/model"
import type { OpenCbtFromPush } from "../cbt/push-destination"
import {fetch as streamFetch} from "expo/fetch"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import * as Network from "expo-network"
import { AppState, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useSQLiteContext } from "expo-sqlite"
import { AuthRequestError, RestoreRequestError, SchoolGateway } from "../official/gateway"
import { normalizedDisplayName, type CampusProfile } from "../account/profile-model"
import { readValue, removeValue } from "../local"
import { colors } from "../theme"
import { Button, Icon } from "../ui"
import { CampusWelcome } from "./welcome"
import {resolveSharedExam} from "../share/resolve"
import { CampusWorkspace } from "../campus/workspace"
import { campusStorageKey } from "../campus/model"
import { savedGuideKey,studyProgressKey,decodeSavedGuides } from "../study/model"
import { StudyLibrary } from "../study/screen"
import { useCampusPush } from "../push-runtime"
import {setTobixAiChatVisible} from "../push/notification-policy"
import type { TalkRequest } from "../campus/talk-v11"
import type { RoommatesRequest } from "../roommates"
import {useReplyDelivery, type ReplyRequest} from "../tobix-ai/use-reply-delivery"
import type { TobixAiRequest } from "../tobix-ai"
import { OfflineCbtScreen, type OfflineCbtRequest } from "../offline-cbt"
import { clearOfflineCbt, clearOfflineCbtAccount, hasOfflineCbt, readOfflineCbtAccount, rememberOfflineCbtAccount } from "../offline-cbt/store"
import type { CbtHistoryRequest } from "../cbt-history"
import type { HostelReportRequest } from "../hostel-report"
import type { RoomReviewRequest } from "../room-reviews"
import type { AppSupportRequest } from "../app-support"

import {schoolClient,stopStudy} from "../study-progress/background"
export function OfficialHub({onReset,openCbtFromPush,openShare,openAiReply}:{onReset:()=>void;openCbtFromPush?:OpenCbtFromPush;openAiReply?:string;openShare?:{target:SharedTarget;at:string}}){
  const db=useSQLiteContext()
  const [client]=useState(schoolClient)
  const [profile,setProfile]=useState<CampusProfile|null>(null)
  const {attach:attachPush,disable:disablePush,replyAlerts}=useCampusPush()
  const pushEmail=profile?.email
  useEffect(()=>{
    if(!client||!pushEmail||!attachPush)return
    attachPush({email:pushEmail,request:(action,args,signal)=>client.request(action,args,signal)})
    return()=>attachPush(null)
  },[client,pushEmail,attachPush])
  const [email,setEmail]=useState("")
  const [codeFor,setCodeFor]=useState("")
  const [code,setCode]=useState("")
  const [needsName,setNeedsName]=useState(false)
  const [name,setName]=useState("")
  const [busy,setBusy]=useState(false)
  const [restoring,setRestoring]=useState(true)
  const [restoreTry,setRestoreTry]=useState(0)
  const [offlineHomeAccount,setOfflineHomeAccount]=useState<string|null>(null)
  const [offlineHomeDismissed,setOfflineHomeDismissed]=useState(false)
  const [offlineConfirmed,setOfflineConfirmed]=useState(false)
  const [restoreFailed,setRestoreFailed]=useState(false)
  const [error,setError]=useState("")
  const [hasDownloads,setHasDownloads]=useState(false)
  const [offlineView,setOfflineView]=useState(false)
  const [offlineCbtAccount,setOfflineCbtAccount]=useState<string|null>(null)
  const [offlineCbtView,setOfflineCbtView]=useState(false)
  const verifiedEmail=profile?.email
  useEffect(()=>{
    let active=true
    void (async()=>{
      if(verifiedEmail) await rememberOfflineCbtAccount(verifiedEmail)
      const account=verifiedEmail??await readOfflineCbtAccount()
      const saved=account&&await hasOfflineCbt(db,account)?account:null
      if(active)setOfflineCbtAccount(saved)
    })().catch(()=>{if(active)setOfflineCbtAccount(null)})
    return()=>{active=false}
  },[db,verifiedEmail,offlineCbtView])
  useEffect(()=>{
    let live=true
    void readValue(db,savedGuideKey).then(raw=>{if(live)setHasDownloads(decodeSavedGuides(raw).length>0)}).catch(()=>{})
    return()=>{live=false}
  },[db,profile,offlineView])
  const flight=useRef(false)
  useEffect(()=>{
    if(!client){setRestoring(false);return}
    let active=true
    setRestoring(true);setError("");setOfflineHomeAccount(null);setOfflineHomeDismissed(false);setOfflineConfirmed(false);setRestoreFailed(false)
    void client.restore().then(p=>{if(active)setProfile(p)},async(cause)=>{
      if(!active)return
      setRestoreFailed(true)
      setError(cause instanceof RestoreRequestError?cause.message:"Couldn’t restore your saved sign-in. Try reconnecting.")
      const state=await Network.getNetworkStateAsync().catch(()=>null)
      if(!active)return
      setOfflineConfirmed(state?.isConnected===false)
      // Storage is a returning-device hint, never an authenticated campus session.
      const account=await readOfflineCbtAccount().catch(()=>null)
      if(active&&account)setOfflineHomeAccount(account)
    }).finally(()=>{if(active)setRestoring(false)})
    return()=>{active=false}
  },[client,restoreTry])
  useEffect(()=>{
    const target=openShare?.target
    if(restoring&&target?.view==="cbt"&&(target.code||target.id))void resolveSharedExam(target).catch(()=>{})
  },[openShare,restoring])
  // A network handover or return to the app may recover a transient failure.
  // Use connectivity changes as retry hints, never as proof of authentication.
  const canReconnect=useRef(false)
  canReconnect.current=!!client&&!profile&&!restoring&&!busy&&!offlineHomeDismissed&&restoreFailed&&!codeFor&&!needsName&&!offlineView&&!offlineCbtView
  useEffect(()=>{
    if(!client)return
    let alive=true
    let last:string|undefined
    const signature=(state:Network.NetworkState)=>[state.type,state.isConnected,state.isInternetReachable].join(":")
    void Network.getNetworkStateAsync().then(state=>{if(alive&&last===undefined)last=signature(state)}).catch(()=>{})
    const net=Network.addNetworkStateListener(state=>{
      const next=signature(state),changed=last!==undefined&&last!==next
      last=next
      if(changed&&state.isConnected!==false&&canReconnect.current){canReconnect.current=false;setRestoreTry(n=>n+1)}
    })
    let previous=AppState.currentState
    const app=AppState.addEventListener("change",state=>{
      const resumed=previous!=="active"&&state==="active"
      previous=state
      if(resumed&&canReconnect.current){canReconnect.current=false;setRestoreTry(n=>n+1)}
    })
    return()=>{alive=false;net.remove();app.remove()}
  },[client])
  const content=useMemo(()=>client?.content(),[client])
  const study=useMemo(()=>client?.study(),[client])
  const exams=useMemo(()=>client?{list:(signal:AbortSignal)=>client.exams(signal),page:(...args:Parameters<SchoolGateway["examsPage"]>)=>client.examsPage(...args),attempt:(id:string)=>client.attempt(id),study:client.study()}:null,[client])
  const talk=useMemo<TalkRequest|undefined>(()=>client?(action,payload,signal)=>client.request(action,payload,signal):undefined,[client])
  const roommates=useMemo<RoommatesRequest|undefined>(()=>client?(action,payload,signal)=>client.request(action,payload,signal):undefined,[client])
  const tobixAi=useMemo<TobixAiRequest|undefined>(()=>client?(action,payload,signal,preview)=>preview?client.askLive(payload,signal,preview,streamFetch as typeof fetch):client.request(action,payload,signal):undefined,[client])
  const replyRequest=useMemo<ReplyRequest|undefined>(()=>client&&verifiedEmail?(action,payload,signal)=>client.request(action,payload,signal):undefined,[client,verifiedEmail])
  const [viewingAiChat,setViewingAiChat]=useState(false)
  const onAiChatVisibility=useCallback((visible:boolean)=>{
    setTobixAiChatVisible(visible)
    setViewingAiChat(visible)
  },[])
  const delivery=useReplyDelivery(verifiedEmail,replyRequest,replyAlerts,viewingAiChat)
  const cancelReply=delivery.cancel
  const offlineCbt=useMemo<OfflineCbtRequest|undefined>(()=>client?(action,payload,signal)=>client.request(action,payload,signal):undefined,[client])
  const cbtHistory=useMemo<CbtHistoryRequest|undefined>(()=>client?signal=>client.request("cbt-history",{},signal):undefined,[client])
  const hostelReport=useMemo<HostelReportRequest|undefined>(()=>client?(action,payload,signal)=>client.request(action,payload,signal):undefined,[client])
  const roomReviews=useMemo<RoomReviewRequest|undefined>(()=>client?(action,payload,signal)=>client.request(action,payload,signal):undefined,[client])
  const appSupport=useMemo<AppSupportRequest|undefined>(()=>client?(action,payload,signal)=>client.request(action,payload,signal):undefined,[client])
  const reset=useCallback(async()=>{
    if(!client)return
    const clearPractice=verifiedEmail?clearOfflineCbt(db,verifiedEmail).catch(()=>clearOfflineCbtAccount(verifiedEmail).catch(()=>{})):Promise.resolve()
    try{await stopStudy(db).catch(()=>{});await cancelReply().catch(()=>false);await disablePush?.(true).catch(()=>{});await client.signOut()}
    finally{
      await clearPractice
      setProfile(null);setOfflineHomeAccount(null);setOfflineHomeDismissed(true);setEmail("");setCodeFor("");setCode("");setName("");setNeedsName(false)
      await Promise.allSettled([removeValue(db,savedGuideKey),removeValue(db,studyProgressKey),removeValue(db,campusStorageKey)])
      setHasDownloads(false);setOfflineView(false);setOfflineCbtView(false);setOfflineCbtAccount(null)
      onReset()
    }
  },[client,db,onReset,disablePush,verifiedEmail,cancelReply])
  const profileActions=useMemo(()=>client?{saveDisplayName:async (name:string)=>{
    const p=await client.saveDisplayName(name)
    setProfile(p);return p
  },signOutAndClearCampus:reset}:null,[client,reset])
  async function signIn(){
    if(!client||restoring||flight.current)return
    flight.current=true;setBusy(true);setError("")
    try{
      if(needsName){
        setProfile(await client.completeCampusProfile(name))
        setNeedsName(false);setName("")
      }else if(!codeFor){
        const target=email.trim().toLowerCase()
        await client.requestCampusCode(target)
        setCodeFor(target)
      }else{
        const existing=await client.verifyCampusCode(codeFor,code)
        if(existing)setProfile(existing)
        else setNeedsName(true)
      }
    }
    catch(cause){
      const status=cause instanceof AuthRequestError?cause.status:null
      const message=needsName?"Couldn’t save your profile. Try again.":codeFor?
        "Couldn’t verify that code. Check your email and try again.":
        status===401||status===403?"TobixFuoye couldn’t authorize sign-in from this app. Check for an app update.":
        status===429?"Too many code requests. Wait a minute and try again.":
        "Couldn’t request a code right now. Try again."
      setError(message)
    }
    finally{setCode("");setBusy(false);flight.current=false}
  }
  if(offlineView)return <SafeAreaView style={s.safe}>
    <View style={s.offlineBar}><Button label="Back to sign-in" onPress={()=>setOfflineView(false)}/></View>
    <StudyLibrary offlineOnly />
  </SafeAreaView>
  if(offlineCbtView&&offlineCbtAccount)return <SafeAreaView style={s.safe}>
    <OfflineCbtScreen accountKey={offlineCbtAccount} offlineOnly onBack={()=>setOfflineCbtView(false)}/>
  </SafeAreaView>
  if(!profile&&!restoring&&!offlineHomeDismissed&&offlineHomeAccount&&
     (offlineCbtAccount===offlineHomeAccount||hasDownloads))return <SafeAreaView style={s.safe}>
    <ScrollView contentContainerStyle={s.body}>
      <View style={s.downloads}>
        <Text accessibilityRole="header" style={s.downloadsTitle}>{offlineConfirmed?"You’re offline":"Couldn’t reconnect"}</Text>
        <Text style={s.muted}>{offlineConfirmed?"Keep studying with what’s saved on this phone until your connection returns.":error+" You can keep studying with downloaded content while you reconnect."}</Text>
        {offlineCbtAccount===offlineHomeAccount&&<Action label="Open offline CBT" onPress={()=>setOfflineCbtView(true)}/>}
        {hasDownloads&&<Action label="Read downloaded guides" onPress={()=>setOfflineView(true)}/>}
        <Action label="Reconnect" onPress={()=>setRestoreTry(n=>n+1)}/>
        <Action label="Go to sign-in" onPress={()=>setOfflineHomeDismissed(true)}/>
      </View>
    </ScrollView>
  </SafeAreaView>
  if(!client)return <SafeAreaView style={s.safe}><Text style={s.muted}>The FUOYE connection is unavailable in this build.</Text></SafeAreaView>
  if(profile&&profileActions)return <SafeAreaView style={s.safe}><CampusWorkspace
    key={profile.email} profile={profile} delivery={delivery} onAiChatVisibility={onAiChatVisibility} openAiReply={openAiReply} profileActions={profileActions} exams={exams} study={study} content={content} talk={talk}
    roommates={roommates} payments={client} tobixAi={tobixAi} offlineCbt={offlineCbt} cbtHistory={cbtHistory} openCbtFromPush={openCbtFromPush} openShare={openShare}
    hostelReport={hostelReport} roomReviews={roomReviews} appSupport={appSupport}/></SafeAreaView>
  return <SafeAreaView style={s.safe}>
    <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
      <CampusWelcome restoring={restoring} sharedCbt={openShare?.target.view==="cbt"}/>
      {!restoring&&<View style={s.form}>
      <View style={s.authIcon}><Icon name={needsName?"account-check-outline":codeFor?"shield-check-outline":"email-outline"} color={colors.cyan} size={23}/></View>
      <Text accessibilityRole="header" style={s.title}>{needsName?"Finish your TobixFuoye profile":"Continue with TobixFuoye"}</Text>
      <Text style={s.muted}>{needsName?"Email verified. What’s your name?":"Use your email to sign in to TobixFuoye or create your campus account."}</Text>
      {!needsName&&<TextInput accessibilityLabel="Email address" editable={!busy&&!codeFor} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={s.input} placeholder="Email address" placeholderTextColor={colors.muted}/>}
      {!needsName&&!!codeFor&&<TextInput accessibilityLabel="Email verification code" editable={!busy} autoComplete="one-time-code" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={8} style={s.input} placeholder="Code from your email" placeholderTextColor={colors.muted}/>}
      {needsName&&<TextInput accessibilityLabel="Full name" editable={!busy} autoComplete="name" value={name} onChangeText={setName} maxLength={64} style={s.input} placeholder="Full name" placeholderTextColor={colors.muted}/>}
      <Button solid style={s.primary} label={busy?"Please wait…":needsName?"Finish profile":codeFor?"Verify code":"Send verification code"}
        disabled={busy||(needsName?!normalizedDisplayName(name):!email.trim()||(!!codeFor&&!/^(?:\d{6}|\d{8})$/.test(code)))} onPress={()=>void signIn()}/>
      {!!codeFor&&!needsName&&<Action label="Change email" disabled={busy} onPress={()=>{setCodeFor("");setCode("");setError("")}}/>}
      {!!error&&<Text style={s.muted} accessibilityLiveRegion="polite">{error}</Text>}
      {!!error&&!needsName&&!codeFor&&<Action label="Restore saved sign-in" disabled={busy} onPress={()=>setRestoreTry(n=>n+1)}/>}
      </View>}
      {offlineHomeAccount&&(hasDownloads||offlineCbtAccount===offlineHomeAccount)&&<View style={s.downloads}>
        <Text style={s.downloadsTitle}>On this phone</Text>
        {offlineCbtAccount&&<Action label="Open offline CBT" onPress={()=>setOfflineCbtView(true)}/>}
        {hasDownloads&&<Action label="Read downloaded guides" onPress={()=>setOfflineView(true)}/>}
      </View>}
    </ScrollView>
  </SafeAreaView>
}
function Action({label,onPress,disabled=false}:{label:string;onPress:()=>void;disabled?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={[s.button,disabled&&{opacity:.5}]}>
    <Text style={s.action}>{label}</Text>
  </Pressable>
}
const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.bg},offlineBar:{paddingHorizontal:18,paddingTop:8},
  body:{width:"100%",maxWidth:570,alignSelf:"center",paddingHorizontal:20,paddingTop:28,paddingBottom:27,gap:17},
  downloads:{gap:8,paddingHorizontal:4,paddingTop:4},
  downloadsTitle:{color:colors.muted,fontSize:12,fontWeight:"800",letterSpacing:.6},
  form:{marginTop:3,gap:12,padding:17,borderRadius:27,borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel},
  authIcon:{width:44,height:44,borderRadius:15,backgroundColor:colors.cyanDim,alignItems:"center",justifyContent:"center"},
  primary:{borderRadius:999},
  title:{color:colors.ink,fontSize:29,fontWeight:"900"},
  muted:{color:colors.muted,lineHeight:21},
  input:{minHeight:49,borderRadius:16,borderWidth:1,borderColor:colors.line,color:colors.ink,paddingHorizontal:14,backgroundColor:colors.bg},
  button:{minHeight:44,borderRadius:999,paddingHorizontal:15,justifyContent:"center",borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel},
  action:{color:colors.cyan,fontWeight:"800"},
})
