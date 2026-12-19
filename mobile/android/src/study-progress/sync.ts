import {useEffect,useState} from "react"
import {AppState} from "react-native"
import {useSQLiteContext} from "expo-sqlite"
import type {SchoolGateway} from "../official/gateway"
import {transfer} from "./transfer"
import {activateStudy} from "./background"
import * as Network from "expo-network"
export function useProgressSync(account:string,revision:number,client?:SchoolGateway){
 const db=useSQLiteContext()
 useEffect(()=>{if(client&&account)void activateStudy(db,account).catch(()=>{})},[db,client,account])
 const [reload,again]=useState(0),[message,show]=useState("Saved locally"),[imports,changed]=useState(0)
 useEffect(()=>{
   if(!client||!account)return
   const c=new AbortController()
   let busy=false
   async function sync(){
     if(!client||busy||c.signal.aborted||AppState.currentState==="background")return
     busy=true
     let added=0
     show("Syncing chapter and offline practice activity…")
     try{
       const result=await transfer(db,client,account,c.signal)
       added=result.added
       if(!c.signal.aborted)show(result.more?"More activity to sync":"Chapter and offline practice activity synced")
     }catch{if(!c.signal.aborted)show("Saved on this device. Sync will retry.")}
     finally{busy=false;if(added&&!c.signal.aborted)changed(n=>n+1)}
   }
   let disconnected=false
   const link=Network.addNetworkStateListener(state=>{
     if(!state.isConnected||state.isInternetReachable===false)disconnected=true
     else if(disconnected){disconnected=false;void sync()}
   })
   const defer=setTimeout(()=>void sync(),1800)
   const retry=setInterval(()=>void sync(),300000)
   const sub=AppState.addEventListener("change",state=>{if(state==="active"){changed(n=>n+1);void sync()}})
   return()=>{link.remove();c.abort();clearTimeout(defer);clearInterval(retry);sub.remove()}
 },[account,client,db,revision,reload])
 return {message,imports,retry:client?()=>again(x=>x+1):undefined}
}
