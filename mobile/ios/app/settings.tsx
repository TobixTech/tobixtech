import {Disclosure as Card} from "../src/account/disclosure"
import {SignOut} from "../src/account/session-actions"
import Constants from "expo-constants"
import * as Notifications from "expo-notifications"
import { useSQLiteContext } from "expo-sqlite"
import { router, useFocusEffect } from "expo-router"
import { useCallback, useRef, useState } from "react"
import { Alert, AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { Brand } from "../src/ui"
import { colors, surface, type } from "../src/theme"
import { PushPanel } from "../src/push-runtime"
import { campusStorageKey, usableCampus } from "../src/campus/model"
import { readValue, removeValue } from "../src/local"
import { decodeSavedGuides, savedGuideKey } from "../src/study/model"

import { useAppUpdates } from "../src/updates/runtime"

type Permission = "checking" | "allowed" | "off" | "unknown"
const deviceName=Platform.OS==="ios"?"iOS":Platform.OS==="android"?"Android":"Web"
const nativePermissions=Platform.OS==="ios"||Platform.OS==="android"
export default function Settings() {
  const updates=useAppUpdates()
  const db=useSQLiteContext()
  const [campus,setCampus]=useState(""), [campusUnknown,setCampusUnknown]=useState(false)
  const [savedCount,setSavedCount]=useState<number|null>(null)
  const [downloadsError,setDownloadsError]=useState(false)
  const [permission,setPermission]=useState<Permission>("checking")
  const [busy,setBusy]=useState(false)
  const removing=useRef(false)
  useFocusEffect(useCallback(()=>{
    let current=true
    async function refresh(){
      void readValue(db,campusStorageKey).then(value=>{if(current){setCampus(usableCampus(value)?.name??"");setCampusUnknown(false)}},()=>{if(current)setCampusUnknown(true)})
      void readValue(db,savedGuideKey).then(value=>{if(current){setSavedCount(decodeSavedGuides(value).length);setDownloadsError(false)}},()=>{if(current)setDownloadsError(true)})
      if(nativePermissions){
        try{const state=await Notifications.getPermissionsAsync();if(current)setPermission(state.granted?"allowed":"off")}
        catch{if(current)setPermission("unknown")}
      }
    }
    void refresh()
    const sub=AppState.addEventListener("change",state=>{if(state==="active")void refresh()})
    return()=>{current=false;sub.remove()}
  },[db]))
  const count=savedCount??0
  const loading=savedCount===null&&!downloadsError
  const downloadStatus=downloadsError
    ?"Couldn’t check all downloads. Close Settings and reopen it to retry."
    :loading?"Checking this device…":count===0?"No guides saved on this device.":count===1?"1 study guide saved on this device.":count+" study guides saved on this device."
  function removeDownloads(){
    Alert.alert("Remove offline downloads?","This removes saved guides from this phone. You can download them again from Study.",[
      {text:"Cancel",style:"cancel"},
      {text:"Remove downloads",style:"destructive",onPress:()=>{
        if(removing.current)return
        removing.current=true;setBusy(true)
        void (async()=>{
          await removeValue(db,savedGuideKey)
          setSavedCount(0)
        })().catch(()=>Alert.alert("Couldn’t clear all downloads","Try again.")).finally(()=>{removing.current=false;setBusy(false)})
      }},
    ])
  }
  const permissionText={checking:"Checking permission…",allowed:"Allowed by "+deviceName,off:"Turned off in "+deviceName,unknown:"Couldn’t check device permission"}[permission]
  return <SafeAreaView style={s.safe}>
    <View style={s.top}><Brand back title="Unibix Settings" /></View>
    <ScrollView contentContainerStyle={s.container}>
      <Text accessibilityRole="header" style={s.h}>Settings</Text>
      <Card icon="school-outline" title="Campus" label={campusUnknown?"Couldn’t load campus":campus||"No campus selected"}>
        <Text style={s.body}>Your profile belongs to your campus. To read campus announcements, open the bell at the top of the app.</Text>
      </Card>
      <Card icon="bell-ring-outline" title="Notifications" label="Campus alerts and subscriptions"><PushPanel /></Card>
      <Card icon="weather-sunny" title="Word of the Day" label="Daily reflections and verses">
        <Action label="Read today’s word and manage reminders" call={()=>router.push("/word-of-the-day")}/>
      </Card>
      {nativePermissions&&<Card icon="bell-outline" title="Device permission" label={permissionText}>
        <Text style={s.body}>Allow UniBix to show notifications on this phone.</Text>
        <Action label="Open phone settings" call={()=>void Linking.openSettings().catch(()=>Alert.alert("Can’t open settings","Open Settings on your phone and find Unibix."))}/>
      </Card>}
      <Card icon="download-box-outline" title="Offline downloads" label={downloadStatus}>
        <Text style={s.body}>Save guides in Study. Downloaded guides can be read without internet, even before signing back in.</Text>
        {count>0&&<Action label={busy?"Removing…":"Clear downloads"} disabled={busy||loading} call={removeDownloads}/>}
      </Card>
      <Card icon="information-outline" title="About Unibix" label={`${deviceName} · ${Constants.expoConfig?.version??"0.1.0"}`}>
        {updates&&<Action label={updates.busy?"Checking…":"Check for updates"} disabled={updates.busy} call={updates.check}/>}
        {!!updates?.message&&<Text accessibilityLiveRegion="polite" style={s.body}>{updates.message}</Text>}
        <Action label="Ask your AI about UniBix" call={()=>void Linking.openURL("https://unibix.com.ng/#ask-your-ai").catch(()=>Alert.alert("Couldn’t open the site"))}/>
        <Text style={s.body}>Unibix brings student tools together by campus. TobixFuoye is the FUOYE campus inside Unibix.</Text>
      </Card>
      <SignOut/>
    </ScrollView>
  </SafeAreaView>
}
function Action({label,call,disabled=false}:{label:string;call:()=>void;disabled?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={call} style={({pressed})=>[s.action,(pressed||disabled)&&s.dim]}><Text style={s.label}>{label}</Text></Pressable>
}
const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.bg},top:{paddingHorizontal:18,paddingVertical:8,borderBottomColor:colors.line,borderBottomWidth:1,flexDirection:"row"},
  container:{padding:18,paddingBottom:28,gap:12,width:"100%",maxWidth:600,alignSelf:"center"},
  h:{...type.screen,color:colors.ink},title:{...type.cardTitle,color:colors.ink},
  value:{color:colors.ink,fontSize:14,fontWeight:"600",lineHeight:21},body:{color:colors.muted,fontSize:14,lineHeight:21},
  cardHead:{flexDirection:"row",gap:9,alignItems:"center"},cardIcon:{width:33,height:33,borderRadius:12,backgroundColor:colors.cyanDim,alignItems:"center",justifyContent:"center"},
  card:{...surface.card,padding:17,gap:9},
  action:{minHeight:44,marginTop:2,paddingHorizontal:14,borderRadius:999,alignSelf:"flex-start",justifyContent:"center",borderWidth:1,borderColor:colors.line},
  label:{color:colors.cyan,fontWeight:"800"},dim:{opacity:.55},
  diagnostic:{gap:6},disclosure:{minHeight:44,flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:16,borderRadius:22,borderWidth:1,borderColor:colors.line},
})
