import {useEffect,useRef,useState} from "react"
import {useSQLiteContext} from "expo-sqlite"
import {Alert} from "react-native"
import {readValue,writeValue} from "../local"
import {useStudyActivity} from "../study-progress/activity"
import {studyTap} from "../study-progress/haptics"
export function useSavedItems(scope:"posts"|"rooms"){
 const account=useStudyActivity()?.account,db=useSQLiteContext(),key=scope+":saved:"+account
 const [ids,set]=useState<string[]>([]),[only,filter]=useState(false),[ready,allow]=useState(false)
 const lock=useRef(false)
 useEffect(()=>{
   let active=true
   allow(false);set([])
   if(account)void readValue(db,key).then(value=>{
     const saved=JSON.parse(value??"[]")
     if(active&&Array.isArray(saved)){set(saved);allow(true)}
   }).catch(()=>{})
   return()=>{active=false}
 },[account,db,key])
 const has=(id:string)=>ids.includes(id)
 async function toggle(id:string){
   if(lock.current||!ready)return
   lock.current=true
   try{
     const next=has(id)?ids.filter(x=>x!==id):[id,...ids]
     await writeValue(db,key,JSON.stringify(next))
     set(next);studyTap()
   }catch{Alert.alert("Couldn’t update saved items. Try again.")}
   finally{lock.current=false}
 }
 return {has,toggle,ready,only,filter,count:ids.length}
}
