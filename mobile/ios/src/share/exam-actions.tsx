import {useEffect,useRef,useState,type ReactNode} from "react"
import {Pressable,Share,StyleSheet,Text,View} from "react-native"
import {useSQLiteContext} from "expo-sqlite"
import {Button,Icon} from "../ui"
import {colors} from "../theme"
import {findCoursePracticePacks,normalizePracticeAccount,parsePracticePack,practiceCourseKey,type OfflineCbtRequest,type PracticeCard} from "../offline-cbt/model"
import {openOfflineCbtStorage} from "../offline-cbt/store"
import {shareUrl,WEB_ORIGIN} from "./model"
export function ExamActions({examId,courseCode,account,request,primary}:{examId:string;courseCode?:string;account:string;request?:OfflineCbtRequest;primary?:ReactNode}){
  const db=useSQLiteContext(), task=useRef<AbortController|null>(null)
  const [options,setOptions]=useState<PracticeCard[]>([])
  const [busy,setBusy]=useState(false),[note,setNote]=useState("")
  const url=shareUrl("/exam-practice/exams/"+examId)
  useEffect(()=>()=>{task.current?.abort();task.current=null},[examId,account])
  async function share(){
    if(!url)return
    let link=url
    const c=new AbortController();const timer=setTimeout(()=>c.abort(),2800)
    try{
      const r=await fetch(WEB_ORIGIN+"/api/exam-shares",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"omit",signal:c.signal,body:JSON.stringify({examId,channel:"prepare"})})
      const value=r.ok?await r.json():null
      if(value&&typeof value.code==="string"){const v=shareUrl("/s/"+value.code);if(v)link=v}
    }catch{}finally{clearTimeout(timer)}
    await Share.share({message:link}).catch(()=>setNote("Couldn’t open the share menu."))
  }
  async function download(selected?:PracticeCard){
    if(!request||!courseCode||!normalizePracticeAccount(account)||task.current)return
    const c=new AbortController();task.current=c;setBusy(true);setNote("")
    try{
      let card=selected
      if(!card){
        const {matches,legacy}=await findCoursePracticePacks(request,courseCode,c.signal)
        if(c.signal.aborted)return
        if(!matches.length){
          setNote(legacy?"No pack appeared in this version of the catalogue. Check Offline practice for updates.":"No offline practice pack has been published for this course yet.")
          return
        }
        if(matches.length>1){setOptions(matches);return}
        card=matches[0]
      }
      const pack=parsePracticePack(await request("offline-cbt-download",{p_id:card.id,p_version:card.version},c.signal))
      if(!pack||pack.id!==card.id||pack.version!==card.version||pack.questionCount!==card.questionCount||practiceCourseKey(pack.code)!==practiceCourseKey(courseCode))throw Error("Invalid practice pack")
      if(c.signal.aborted)return
      await openOfflineCbtStorage(db,account).acceptDownload(pack)
      if(!c.signal.aborted){setOptions([]);setNote("Practice pack saved. Open it from Offline practice.")}
    }catch(error){
      if(!c.signal.aborted)setNote(error instanceof Error&&error.message==="Offline practice storage is full"
        ?"Offline practice storage is full. Remove a download to make room."
        :"Couldn’t save this practice pack. Try again or open Offline practice.")
    }
    finally{if(task.current===c){task.current=null;setBusy(false)}}
  }
  return <View style={s.stack}>
    {primary?<View style={s.row}>
      <View style={s.primary}>{primary}</View>
      {!!request&&!!courseCode&&<Pressable style={s.icon} accessibilityRole="button" accessibilityLabel={busy?"Saving practice pack":"Save practice offline"} disabled={busy} onPress={()=>void download()}><Icon name={busy?"progress-download":"download-outline"} size={20} color={colors.cyan}/></Pressable>}
      {url&&<Pressable style={s.icon} accessibilityRole="button" accessibilityLabel="Share CBT" onPress={()=>void share()}><Icon name="share-variant-outline" size={20} color={colors.cyan}/></Pressable>}
    </View>:<>
      {url&&<Button label="Share CBT" icon="share-variant-outline" onPress={()=>void share()}/>}
      {!!request&&!!courseCode&&<Button label={busy?"Saving practice pack…":"Save practice offline"} icon="download-outline" disabled={busy} onPress={()=>void download()}/>}
    </>}
    {options.length>0&&<View style={s.stack}>
      <Text accessibilityRole="header" style={s.note}>Choose a pack to download</Text>
      {options.map(card=><Button key={card.id} label={card.title} icon="download-outline" disabled={busy} onPress={()=>void download(card)}/>)}
      <Button label="Cancel" disabled={busy} onPress={()=>setOptions([])}/>
    </View>}
    {!!note&&<Text style={s.note} accessibilityLiveRegion="polite">{note}</Text>}
  </View>
}
const s=StyleSheet.create({
  stack:{gap:6},row:{flexDirection:"row",alignItems:"center",gap:7},primary:{flex:1,minWidth:0},
  icon:{width:44,height:44,borderRadius:22,borderWidth:1,borderColor:colors.line,alignItems:"center",justifyContent:"center"},
  note:{color:colors.muted},
})
