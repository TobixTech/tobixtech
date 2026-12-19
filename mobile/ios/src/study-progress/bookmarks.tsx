import {useEffect,useState} from "react"
import {useSQLiteContext} from "expo-sqlite"
import {Text} from "react-native"
import {Button} from "../ui"
import {colors} from "../theme"
import {useStudyActivity} from "./activity"
import {studyTap} from "./haptics"

export type Mark={id:string;label:string;body:string}
export function Bookmark({id,label,body}:Mark){
 const account=useStudyActivity()?.account
 const db=useSQLiteContext()
 const [saved,setSaved]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false)
 useEffect(()=>{
   if(!account)return
   let alive=true
   setSaved(null)
   db.getFirstAsync("SELECT 1 FROM learning_marks WHERE account=? AND id=?",account,id)
     .then(row=>{if(alive)setSaved(!!row)},()=>{if(alive)setFailed(true)})
   return()=>{alive=false}
 },[db,account,id])
 async function toggle(){
   if(!account||saved===null||busy)return
   setBusy(true)
   try{
     if(saved)await db.runAsync("DELETE FROM learning_marks WHERE account=? AND id=?",account,id)
     else await db.runAsync("INSERT OR REPLACE INTO learning_marks VALUES(?,?,?,?,?)",account,id,label,body,Date.now())
     setSaved(!saved);setFailed(false);studyTap()
   }catch{setFailed(true)}finally{setBusy(false)}
 }
 if(!account)return null
 return <>
   <Button icon={saved?"bookmark":"bookmark-outline"} disabled={busy||saved===null}
     label={saved?"Remove bookmark":"Bookmark"} onPress={()=>void toggle()}/>
   {failed&&<Text accessibilityRole="alert" style={{color:colors.warning}}>Couldn’t update bookmarks.</Text>}
 </>
}
