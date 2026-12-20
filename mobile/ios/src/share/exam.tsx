import {useEffect,useMemo,useState} from "react"
import {Linking,View,Text} from "react-native"
import {Button} from "../ui"
import {colors} from "../theme"
import {NativeAttempt} from "../cbt/screen"
import type {ExamCatalog} from "../official/exams"
import {WEB_ORIGIN,type SharedTarget} from "./model"
import {resolveSharedExam,type SharedExamInfo} from "./resolve"
export function SharedExam({target,catalog,close}:{target:SharedTarget;catalog:ExamCatalog;close:()=>void}){
  const [exam,setExam]=useState<SharedExamInfo|null>(null)
  const [error,setError]=useState(false),[retry,setRetry]=useState(0)
  useEffect(()=>{
    let active=true
    setExam(null);setError(false)
    void resolveSharedExam(target).then(info=>{if(active)setExam(info)},()=>{if(active)setError(true)})
    return()=>{active=false}
  },[target,retry])
  const transport=useMemo(()=>exam?.native?catalog.attempt(exam.id):null,[catalog,exam])
  const website=()=>void Linking.openURL(WEB_ORIGIN+(exam?.native?"/uni/cbt/"+encodeURIComponent(exam.id):target.path)).catch(()=>{})
  return <View style={{flex:1}}>
    <View style={{gap:8,padding:12}}><Button label="Back to exam catalogue" onPress={close}/>
    {!exam&&<Text accessibilityLiveRegion="polite" style={{color:colors.ink}}>{error?"Couldn’t open this shared CBT.":"Finding this CBT set…"}</Text>}
    {error&&<Button label="Try again" onPress={()=>setRetry(x=>x+1)}/>}
    {(error||exam?.native===false)&&<Button label="Open this CBT on TobixFuoye" onPress={website}/>}
    </View>
    {exam&&transport&&<NativeAttempt key={exam.id} title={exam.title} transport={transport} onOpenWebsite={website} shared/>}
  </View>
}
