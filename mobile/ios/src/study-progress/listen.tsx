import {useCallback,useContext,useEffect,useRef,useState} from "react"
import {Text,View,AppState} from "react-native"
import * as Speech from "expo-speech"
import {Button} from "../ui"
import {colors} from "../theme"
import {LearningVisible} from "../study-progress/activity"

export function Listen({body}:{body:string}){
 const [playing,setPlaying]=useState(false),[error,warn]=useState("")
 const visible=useContext(LearningVisible)
 const generation=useRef(0),active=useRef(false)
 const stop=useCallback(()=>{
   generation.current++
   if(active.current)void Speech.stop().catch(()=>{})
   active.current=false
   setPlaying(false)
 },[])
 useEffect(()=>{
   if(!visible)stop()
   const sub=AppState.addEventListener("change",s=>{if(s!=="active")stop()})
   return()=>{sub.remove();stop()}
 },[visible,body,stop])
 function play(){
   const g=++generation.current
   warn("");setPlaying(true);active.current=true
   const fail=()=>{if(g===generation.current){stop();warn("Check that an English voice is installed and sound is on.")}}
   let remaining=body.trim()
   const next=()=>{
     if(g!==generation.current)return
     if(!remaining){active.current=false;setPlaying(false);return}
     const chunk=remaining.slice(0,Math.min(900,Speech.maxSpeechInputLength||900))
     const cut=remaining.length>chunk.length?chunk.lastIndexOf(" "):chunk.length
     const text=chunk.slice(0,cut>0?cut:chunk.length)
     remaining=remaining.slice(text.length).trimStart()
     try{Speech.speak(text,{language:"en",onDone:next,onError:fail,onStopped:()=>{if(g===generation.current)stop()}})}catch{fail()}
   }
   next()
 }
 return <View><Button icon={playing?"stop":"volume-high"} label={playing?"Stop reading":"Listen to chapter"} onPress={playing?stop:play}/>
  {!!error&&<Text style={{color:colors.warning}}>{error}</Text>}</View>
}
