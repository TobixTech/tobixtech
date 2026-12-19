import * as Application from "expo-application"
import Constants from "expo-constants"
import * as Notifications from "expo-notifications"
import { useSQLiteContext } from "expo-sqlite"
import { useCallback, useEffect, useRef, useState } from "react"
import { AppState, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native"
import { readValue, writeValue } from "../local"
import { colors } from "../theme"
import { parsePushRoute, type PushRoute } from "./model"
import { cbtEventFromPush } from "../cbt/push-destination"
import {campusNoticeFromPush,urgentChannelId,urgentNoticeScope} from "./urgent-campus"
import { chooseLaunchNotifications, launchPermissionKey } from "./launch-permission"
import {aiReplyAlertsEnabled,launchReplyDisclosureKey,replyChannelId,replyConsentKey,replyDisclosure,sharedReplyConsent,shouldPresentPush} from "./notification-policy"
export type { PushRoute } from "./model"
import {replyRequestId} from "../tobix-ai/reply-job-model"
type PushAccount={email:string;request:(a:"push-register"|"push-disable",p:Record<string,unknown>,s?:AbortSignal)=>Promise<unknown>}
const channel="unibix-fuoye-announcements"
const prepareChannel=()=>Notifications.setNotificationChannelAsync(channel,{name:"Campus announcements",importance:Notifications.AndroidImportance.DEFAULT,lightColor:colors.cyan})
const prepareReplyChannel=()=>Notifications.setNotificationChannelAsync(replyChannelId,{name:"TobixAI replies",importance:Notifications.AndroidImportance.DEFAULT,lightColor:colors.cyan})
const handlesNotifications=(Platform.OS==="android"||Platform.OS==="ios")&&Constants.executionEnvironment!=="storeClient"&&Application.applicationId==="com.tobixtech.unibix"
const supported=handlesNotifications&&Platform.OS==="android"
const optKey="push:fuoye:opted-account:v1"
const pendingKey="push:fuoye:pending-opt-out:v1"
export function androidPushInstallation(){
  const id=Application.getAndroidId()
  if(!/^[a-f0-9]{1,16}$/i.test(id))throw Error("Invalid Android installation")
  return id.toLowerCase().padStart(16,"0")
}
if(handlesNotifications)Notifications.setNotificationHandler({handleNotification:async(notification)=>{
  const data=notification.request.content.data
  const visible=shouldPresentPush(data?.route,AppState.currentState)
  return {shouldShowBanner:visible,shouldShowList:visible,shouldPlaySound:visible,shouldSetBadge:false}
}})
type Status="unsupported"|"signedOut"|"checking"|"ready"|"blocked"|"working"|"active"|"error"|"offPending"
export function usePushNotifications(onNavigate:(route:PushRoute,cbtEvent?:string,replyId?:string,noticeId?:string)=>void,launchReady=false){
  const db=useSQLiteContext()
  const [launchOffer,setLaunchOffer]=useState(false)
  const launchDecision=useRef(false)
  const [status,setStatus]=useState<Status>(supported?"signedOut":"unsupported")
  const [replies,setReplies]=useState<"off"|"needsConsent"|"blocked"|"ready">("off")
  const navigate=useRef(onNavigate);navigate.current=onNavigate
  const account=useRef<PushAccount|null>(null)
  const current=useRef<AbortController|null>(null)
  const queue=useRef<Promise<unknown>>(Promise.resolve())
  const last=useRef<{token:string;at:number;urgent:"fuoye"|false}|null>(null)
  const enqueue=useCallback((fn:()=>Promise<void>)=>{
    const task=queue.current.then(fn,fn)
    queue.current=task.catch(()=>{})
    return task
  },[])
  const refresh=useCallback((mode:"enable"|"resume"|"rotate",newToken?:Notifications.DevicePushToken)=>{
    const a=account.current
    if(!supported||!a)return
    void enqueue(async()=>{
      if(account.current!==a)return
      const c=new AbortController();current.current=c
      const still=()=>account.current===a&&!c.signal.aborted
      const mark=(s:Status)=>{if(still())setStatus(s)}
      try{
        const id=androidPushInstallation()
        const opted=(await readValue(db,optKey))===a.email
        const launchAccepted=(await readValue(db,launchPermissionKey))==="accepted"
        const pending=(await readValue(db,pendingKey))===a.email
        if(!still())return
        if(mode!=="enable"&&!opted&&(!launchAccepted||pending)){
          setReplies("off")
          if(pending){
            try{await a.request("push-disable",{installation:id},c.signal);if(still())await writeValue(db,pendingKey,"")}
            catch{mark("offPending");return}
          }
          mark("ready");return
        }
        if(mode==="enable"){
          mark("working")
          await prepareChannel()
        }
        let p=await Notifications.getPermissionsAsync()
        if(!still())return
        if(mode==="enable"&&!p.granted&&p.canAskAgain)p=await Notifications.requestPermissionsAsync()
        const androidChannel=await Notifications.getNotificationChannelAsync(channel)
        if(!still())return
        if(!p.granted||androidChannel?.importance===Notifications.AndroidImportance.NONE){
          if(launchAccepted)await writeValue(db,launchPermissionKey,"asked")
          last.current=null;setReplies("off")
          if(opted)await a.request("push-disable",{installation:id},c.signal).catch(()=>{})
          mark(!p.canAskAgain||androidChannel?.importance===Notifications.AndroidImportance.NONE?"blocked":"ready")
          return
        }
        const replyKey=replyConsentKey(a.email)
        if(aiReplyAlertsEnabled){
          const consent=sharedReplyConsent({enabled:true,explicitEnable:mode==="enable",saved:(await readValue(db,replyKey))==="1",launchAccepted,
            launchDisclosureAccepted:(await readValue(db,launchReplyDisclosureKey))==="accepted",pendingOptOut:pending})
          if(!still())return
          if(consent){
            await writeValue(db,replyKey,"1")
            // Keep the existing channel ID so Android preserves its user settings.
            const reply=await (async()=>{
              let value=await Notifications.getNotificationChannelAsync(replyChannelId)
              if(!value){await prepareReplyChannel();value=await Notifications.getNotificationChannelAsync(replyChannelId)}
              return value
            })().catch(()=>null)
            if(still())setReplies(reply?.importance===Notifications.AndroidImportance.NONE?"blocked":reply?"ready":"off")
          }else setReplies("needsConsent")
        }
        if(mode==="enable")await writeValue(db,pendingKey,"")
        if(mode==="enable"||(launchAccepted&&!pending))await writeValue(db,optKey,a.email)
        if(launchAccepted){await writeValue(db,launchPermissionKey,"asked");await writeValue(db,launchReplyDisclosureKey,"")}
        if(!still())return
        let urgent:"fuoye"|false=false
        try{
          const channel=await Notifications.getNotificationChannelAsync(urgentChannelId)??
            await Notifications.setNotificationChannelAsync(urgentChannelId,{name:"Urgent FUOYE notices",importance:Notifications.AndroidImportance.HIGH,lightColor:colors.cyan})
          urgent=urgentNoticeScope(channel?.importance,Notifications.AndroidImportance.NONE)
        }catch{}
        if(!still())return
        if(mode==="resume"&&last.current?.urgent===urgent&&Date.now()-last.current.at<1200_000){mark("active");return}
        if(mode!=="rotate")mark("working")
        const t=newToken??await Notifications.getDevicePushTokenAsync()
        if(!still())return
        if(t.type!=="android"||typeof t.data!=="string"||!/^[A-Za-z0-9_:-]{40,512}$/.test(t.data))throw Error("Firebase unavailable")
        if(mode==="rotate"&&last.current?.token===t.data&&last.current.urgent===urgent)return
        const r=await a.request("push-register",{installation:id,token:t.data,urgentNoticeScope:urgent},c.signal)
        if(!r||typeof r!=="object"||!("registered" in r)||r.registered!==true)throw Error("Push registration not confirmed")
        if(still())last.current={token:t.data,at:Date.now(),urgent}
        mark("active")
      }catch{mark("error")}
      finally{if(current.current===c)current.current=null}
    })
  },[db,enqueue])
  const attach=useCallback((a:PushAccount|null)=>{
    if(!supported||account.current===a)return
    current.current?.abort();last.current=null;account.current=a
    setReplies("off");setStatus(a?"checking":"signedOut")
    if(a)refresh("resume")
  },[refresh])
  const disable=useCallback(async(logout=false)=>{
    const a=account.current
    if(!supported||!a)return
    current.current?.abort();setReplies("off")
    if(logout){account.current=null;last.current=null;setStatus("signedOut")}
    const opted=(await readValue(db,optKey))===a.email
    const pending=(await readValue(db,pendingKey))===a.email
    if((await readValue(db,launchPermissionKey))==="accepted")await writeValue(db,launchPermissionKey,"asked")
    await writeValue(db,replyConsentKey(a.email),"");await writeValue(db,launchReplyDisclosureKey,"")
    if(!opted&&!pending)return
    await writeValue(db,optKey,"");await writeValue(db,pendingKey,a.email)
    await enqueue(async()=>{
      if(!logout&&account.current!==a)return
      const c=new AbortController(), timer=setTimeout(()=>c.abort(),4000)
      if(!logout)setStatus("working")
      try{
        await a.request("push-disable",{installation:androidPushInstallation()},c.signal)
        if((await readValue(db,pendingKey))===a.email)await writeValue(db,pendingKey,"")
        if(account.current===a)setStatus("ready")
      }catch{
        void Notifications.unregisterForNotificationsAsync().catch(()=>{})
        if(account.current===a)setStatus("offPending")
      }finally{clearTimeout(timer);last.current=null}
    })
  },[db,enqueue])
  useEffect(()=>{
    if(!handlesNotifications)return
    let recent:string|null=null
    function response(r:Notifications.NotificationResponse){
      if(r.actionIdentifier!==Notifications.DEFAULT_ACTION_IDENTIFIER)return
      const {identifier,content}=r.notification.request
      const route=parsePushRoute(content.data)
      const responseId=route==="word-of-the-day"?`${identifier}:${r.notification.date}`:identifier
      if(recent===responseId)return
      recent=responseId;Notifications.clearLastNotificationResponse()
      if(route)navigate.current(route,cbtEventFromPush(content.data),replyRequestId(content.data)??undefined,campusNoticeFromPush(content.data))
    }
    const tap=Notifications.addNotificationResponseReceivedListener(response)
    const initial=Notifications.getLastNotificationResponse();if(initial)response(initial)
    if(!supported)return()=>tap.remove()
    const resume=AppState.addEventListener("change",state=>{if(state==="active"&&account.current)refresh("resume")})
    const rotation=Notifications.addPushTokenListener(t=>{if(account.current)refresh("rotate",t)})
    return()=>{tap.remove();resume.remove();rotation.remove();current.current?.abort()}
  },[refresh])
  useEffect(()=>{
    if(!supported||!launchReady)return
    let disposed=false
    const run=()=>{
      if(disposed||AppState.currentState!=="active"||launchDecision.current)return
      void readValue(db,launchPermissionKey).then(value=>{
        if(!disposed&&!launchDecision.current&&AppState.currentState==="active")setLaunchOffer(!value)
      }).catch(()=>{})
    }
    const sub=AppState.addEventListener("change",state=>{if(state==="active")run()})
    const initial=requestAnimationFrame(run)
    return()=>{disposed=true;cancelAnimationFrame(initial);sub.remove()}
  },[db,launchReady])
  const chooseLaunch=useCallback((enable:boolean)=>{
    if(!supported||!launchReady||launchDecision.current)return
    launchDecision.current=true
    setLaunchOffer(false)
    void enqueue(async()=>{
      const startingAccount=account.current
      const accepted=await chooseLaunchNotifications({
        read:()=>readValue(db,launchPermissionKey),
        write:value=>writeValue(db,launchPermissionKey,value),
        prepareChannel,
        getPermission:Notifications.getPermissionsAsync,
        requestPermission:()=>Notifications.requestPermissionsAsync(),
        isActive:()=>AppState.currentState==="active",
      },enable)
      if(!accepted)return
      if(startingAccount&&account.current!==startingAccount){
        await writeValue(db,launchPermissionKey,"asked")
        return
      }
      if(aiReplyAlertsEnabled)await writeValue(db,launchReplyDisclosureKey,"accepted")
      if(account.current)refresh("resume")
    }).catch(()=>{ if(enable)setStatus("error") })
  },[db,enqueue,launchReady,refresh])
  return {status,replies,replyAlerts:status==="active"&&replies==="ready",attach,disable,launchOffer,chooseLaunch,enable:()=>refresh("enable"),openSettings:()=>{void Linking.openSettings().catch(()=>setStatus("error"))}}
}
const copy:Record<Status,[string,string,string?]>={
  unsupported:["Not available","Phone notifications require the official Android app."],
  signedOut:["Sign in to enable","Sign in to FUOYE to manage phone notifications."],
  checking:["Checking device","Checking your notification permission and account settings."],
  ready:["Off","Get campus announcements on this phone.","Enable notifications"],
  blocked:["Blocked in Android","Allow notifications and the Campus announcements channel in Android.","Open Android settings"],
  working:["Saving choice","Checking registration…"],
  active:["Enabled on this device","This phone can receive public FUOYE announcements.","Turn off notifications"],
  error:["Couldn’t confirm notifications","Try again when connected. Announcements remain in the app inbox.","Try again"],
  offPending:["Still turning off notifications","Reconnect to finish, or mute UniBix in Android now.","Open Android settings"],
}
export function PushSettingsCard({status,replies,enable,disable,openSettings}:ReturnType<typeof usePushNotifications>){
  const [title,body,action]=status==="unsupported"&&Platform.OS==="ios"
    ? ["On-device reminders", "Manage Word of the Day and study reminders on this iPhone."]
    : copy[status]
  const confirm=status==="active"&&replies==="needsConsent"&&aiReplyAlertsEnabled
  const channelBlocked=status==="active"&&replies==="blocked"&&aiReplyAlertsEnabled
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Notifications</Text>
    <Text accessibilityLiveRegion="polite" style={s.title}>{title}</Text>
    <Text style={s.body}>{status==="active"&&replies==="ready"?"Campus announcements and TobixAI reply alerts are on.":body}</Text>
    {aiReplyAlertsEnabled&&(status==="ready"||status==="error"||confirm)&&<Text style={s.body}>{replyDisclosure}</Text>}
    {confirm&&<Pressable accessibilityRole="button" style={s.button} onPress={enable}><Text style={s.btnText}>Confirm updated notification settings</Text></Pressable>}
    {channelBlocked&&<Pressable accessibilityRole="button" style={s.button} onPress={openSettings}><Text style={s.btnText}>Unmute TobixAI replies in Android</Text></Pressable>}
    {action&&<Pressable accessibilityRole="button" style={s.button}
      onPress={status==="blocked"||status==="offPending"?openSettings:status==="active"?()=>{void disable().catch(openSettings)}:enable}><Text style={s.btnText}>{action}</Text></Pressable>}
  </View>
}
const s=StyleSheet.create({
  card:{backgroundColor:colors.panel,borderColor:colors.line,borderWidth:1,borderRadius:22,padding:16,gap:7},
  title:{color:colors.ink,fontWeight:"800",fontSize:17},body:{color:colors.muted,lineHeight:21},
  button:{backgroundColor:colors.cyan,borderRadius:999,minHeight:46,paddingHorizontal:12,alignItems:"center",justifyContent:"center"},
  btnText:{color:colors.darkInk,fontWeight:"800"},
})
