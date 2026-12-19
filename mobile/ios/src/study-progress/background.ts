import * as Tasks from "expo-task-manager"
import * as Background from "expo-background-task"
import * as Application from "expo-application"
import * as Network from "expo-network"
import * as Notifications from "expo-notifications"
import {openDatabaseAsync,type SQLiteDatabase} from "expo-sqlite"
import {Platform,AppState} from "react-native"
import {schoolSessionVault} from "../account/secure-session"
import {SchoolGateway} from "../official/gateway"
import {initDatabase,readValue,writeValue,removeValue} from "../local"
import {transfer} from "./transfer"

const task="unibix-study-sync-v1"
const activeKey="background-study:active"
const channel="study-updates"
let shared:SchoolGateway|null=null
export function schoolClient(){
 const key=process.env.EXPO_PUBLIC_TOBIXFUOYE_KEY
 if(!key||Application.applicationId!=="com.tobixtech.unibix"||Platform.OS==="web")return null
 return shared??(shared=new SchoolGateway(key,fetch,Date.now,schoolSessionVault()??undefined))
}

export async function activateStudy(db:SQLiteDatabase,account:string){
 await writeValue(db,activeKey,account)
 if(await Background.getStatusAsync()!==Background.BackgroundTaskStatus.Available)return
 if(!await Tasks.isTaskRegisteredAsync(task))await Background.registerTaskAsync(task,{minimumInterval:30})
}
export async function stopStudy(db:SQLiteDatabase){
 await removeValue(db,activeKey)
 if(await Tasks.isTaskRegisteredAsync(task))await Background.unregisterTaskAsync(task)
}
export async function permitStudyAlerts(){
 if(Platform.OS==="android")await Notifications.setNotificationChannelAsync(channel,{name:"Study updates",importance:Notifications.AndroidImportance.DEFAULT})
 let permission=await Notifications.getPermissionsAsync()
 if(!permission.granted&&permission.canAskAgain)permission=await Notifications.requestPermissionsAsync()
 return permission.granted
}

export async function checkAlerts(db:SQLiteDatabase,client:SchoolGateway,account:string,signal:AbortSignal){
 const enabled=async(kind:string)=>await readValue(db,"updates:"+kind+":"+account)==="on"
 const notify=async(kind:string,title:string,body:string)=>{
   if(signal.aborted||!await enabled(kind)||await readValue(db,activeKey)!==account)return
   await Notifications.scheduleNotificationAsync({content:{title,body},trigger:Platform.OS==="android"?{channelId:channel}:null})
 }
 if(await enabled("partners")){
   try{
     const values=await client.partners({action:"inbox"},signal) as Record<string,number>
     const n=values.invites+values.plans+values.groups,key="pending:"+account
     if(!Number.isSafeInteger(n)||n<0)throw Error()
     if(n>Number(await readValue(db,key)))await notify("partners","Study Partners","Check your invitations and session plans in UniBix.")
     await writeValue(db,key,String(n))
   }catch{ /* Matching may be paused independently. */ }
 }
 if(await enabled("cbt")){
   const key="latest-cbt:"+account
   const page=await client.examsPage({sort:"newest"},signal)
   const ids=page.rows.filter(x=>!x.frozen).map(x=>x.id)
   const old=await readValue(db,key)
   if(old&&ids.some(id=>!JSON.parse(old).includes(id)))await notify("cbt","New CBT practice","New practice sets are ready. Open CBT to see the latest exams.")
   if(ids.length)await writeValue(db,key,JSON.stringify(ids))
 }
}
if(Platform.OS!=="web")Tasks.defineTask(task,async()=>{
 const result=Background.BackgroundTaskResult
 const client=schoolClient()
 if(!client||AppState.currentState==="active")return result.Success
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),24000)
 let db:SQLiteDatabase|undefined
 try{
   if((await Network.getNetworkStateAsync()).isConnected===false)return result.Failed
   db=await openDatabaseAsync("unibix.db",{useNewConnection:true})
   await initDatabase(db)
   const account=await readValue(db,activeKey)
   if(!account)return result.Success
   const profile=await client.backgroundProfile()
   if(!profile||profile.email.trim().toLowerCase()!==account||await readValue(db,activeKey)!==account)return result.Failed
   await transfer(db,client,account,c.signal)
   await checkAlerts(db,client,account,c.signal)
   return c.signal.aborted?result.Failed:result.Success
 }catch{return result.Failed}
 finally{clearTimeout(timer);await db?.closeAsync().catch(()=>{})}
})
