import {useEffect,useRef,useState} from "react"
import {Text,TextInput,View,Pressable} from "react-native"
import {useSQLiteContext} from "expo-sqlite"
import {Listen} from "../study-progress/listen"
import {RichText} from "../ui-rich-text"
import {Button} from "../ui"
import {colors} from "../theme"
import {readValue,writeValue} from "../local"

type Note={text:string;marks:number[];source:string}
export function Reader({body,storage}:{body:string;storage?:string}){
 const db=useSQLiteContext()
 const [size,font]=useState(17),[paper,theme]=useState(false)
 const [note,change]=useState<Note>({text:"",marks:[],source:body})
 const [ready,allow]=useState(false),[status,show]=useState("")
 const writes=useRef(Promise.resolve())
 useEffect(()=>{
   if(!storage)return
   let active=true
   void readValue(db,storage).then(value=>{
     if(!active)return
     if(value){
       const old=JSON.parse(value) as Note
       change(old.source===body?old:{text:old.text,marks:[],source:body})
       if(old.source!==body)show("This chapter changed. Check your notes before highlighting again.")
     }
     allow(true)
   }).catch(()=>{if(active)show("Couldn’t load your notes.")})
   return()=>{active=false}
 },[db,storage,body])
 function save(next:Note){
   if(!storage||!ready)return
   change(next);show("Saving…")
   const task=writes.current.then(()=>writeValue(db,storage,JSON.stringify(next)))
   writes.current=task.catch(()=>{})
   const last=writes.current
   void task.then(()=>{if(writes.current===last)show("Saved on this device")},()=>{if(writes.current===last)show("Save failed. Edit to retry.")})
 }
 return <View style={{gap:10}}>
  <Text style={{color:colors.muted}}>{Math.ceil(body.trim().split(/\s+/).length/200)} min read{ready?" · Long press a paragraph to highlight":""}</Text>
  <View style={{flexDirection:"row",flexWrap:"wrap",gap:6}}>
   <Button label="A−" disabled={size<=15} onPress={()=>font(size-2)}/><Button label="A+" disabled={size>=25} onPress={()=>font(size+2)}/>
   <Button label={paper?"App colours":"Paper"} onPress={()=>theme(!paper)}/>
  </View>
  <Listen body={body}/>
  <View style={{gap:12,padding:paper?12:0,borderRadius:14,backgroundColor:paper?"#fff6df":"transparent"}}>
   {body.split(/\n\s*\n/).map((part,i)=>{
    const marked=note.marks.includes(i)
    return <Pressable key={i} disabled={!ready} accessibilityState={{selected:marked}} onLongPress={()=>save({...note,marks:marked?note.marks.filter(x=>x!==i):[...note.marks,i]})} style={{backgroundColor:marked?paper?"#ffdf86":colors.cyanDim:"transparent"}}>
     <RichText selectable text={part} style={{color:paper?"#282419":colors.ink,fontSize:size,lineHeight:size+11}}/>
    </Pressable>
   })}
  </View>
  {ready&&<TextInput accessibilityLabel="Personal chapter note" value={note.text} onChangeText={text=>save({...note,text})} multiline maxLength={2500} placeholder="Your private notes on this phone" placeholderTextColor={colors.muted} style={{minHeight:76,padding:12,color:colors.ink,borderColor:colors.line,borderRadius:12,borderWidth:1}}/>}
  {!!status&&<Text style={{color:colors.muted}}>{status}</Text>}
 </View>
}
