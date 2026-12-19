import {useEffect,useState} from "react"
import {StyleSheet,Text,TextInput,View} from "react-native"
import {useSQLiteContext} from "expo-sqlite"
import {readValue,writeValue} from "../local"
import {Button} from "../ui"
import {colors,surface,type} from "../theme"
import {daysUntil} from "./model"
type Event={date:string;title:string}
export function Calendar({account,today}:{account:string;today:string}){
 const key="calendar:"+account,db=useSQLiteContext()
 const [events,setEvents]=useState<Event[]>(),[title,setTitle]=useState(""),[date,setDate]=useState("")
 const [editing,edit]=useState(false),[error,warn]=useState(""),[busy,lock]=useState(false)
 useEffect(()=>{
   let current=true
   void readValue(db,key).then(raw=>{
     if(current)setEvents((JSON.parse(raw??"[]") as Event[]).filter(e=>(daysUntil(e.date,today)??-1)>=0))
   }).catch(()=>{if(current)warn("Couldn’t load your calendar.")})
   return()=>{current=false}
 },[key,db,today])
 async function save(remove?:number){
   if(!events||busy)return
   const entry={date:date.trim(),title:title.trim()}
   if(remove===undefined&&(!entry.title||(daysUntil(entry.date,today)??-1)<0||events.some(e=>e.date===entry.date&&e.title===entry.title))){
     warn("Add a new event name and a valid date from today onwards.");return
   }
   const next=remove===undefined?[...events,entry].sort((a,b)=>a.date.localeCompare(b.date)):events.filter((_,i)=>i!==remove)
   lock(true);warn("")
   try{await writeValue(db,key,JSON.stringify(next));setEvents(next);setDate("");setTitle("");edit(false)}
   catch{warn("Couldn’t save your changes.")}
   finally{lock(false)}
 }
 return <View style={s.box}>
   <Text style={s.title}>My academic calendar</Text>
   {events?.slice(0,editing?events.length:3).map((event,i)=><View key={i} style={s.row}>
     <View style={{flex:1}}><Text style={s.text}>{event.title}</Text><Text style={s.small}>{event.date===today?"Today":event.date}</Text></View>
     {editing&&<Button icon="close" label="Remove" disabled={busy} onPress={()=>void save(i)}/>}
   </View>)}
   {editing&&<>
     <TextInput style={s.input} accessibilityLabel="Event name" placeholder="Lab, test or deadline" placeholderTextColor={colors.muted} maxLength={80} value={title} onChangeText={setTitle}/>
     <TextInput style={s.input} accessibilityLabel="Event date" placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} maxLength={10} value={date} onChangeText={setDate}/>
     <Button label="Save event" solid disabled={busy} onPress={()=>void save()}/>
   </>}
   <Button label={editing?"Close":events?.length?"Manage events":"Add an upcoming event"} disabled={busy||!events} onPress={()=>{edit(!editing);warn("")}}/>
   {!!error&&<Text accessibilityRole="alert" style={s.small}>{error}</Text>}
 </View>
}
const s=StyleSheet.create({box:{...surface.card,gap:9,padding:14},title:{color:colors.ink,...type.cardTitle},text:{color:colors.ink,...type.body},
 small:{color:colors.muted,...type.small},input:{...surface.input,padding:12,color:colors.ink},row:{flexDirection:"row",alignItems:"center",gap:6}})
