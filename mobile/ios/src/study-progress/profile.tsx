import {Disclosure} from "../account/disclosure"
import {useEffect,useState} from "react"
import {Pressable,StyleSheet,Text,View} from "react-native"
import {useSQLiteContext} from "expo-sqlite"
import type {CampusProfile} from "../account/profile-model"
import {readValue,writeValue} from "../local"
import {colors,surface,type} from "../theme"
import {Button,Icon} from "../ui"
import {useStudyActivity} from "./activity"
import type {Mark} from "./bookmarks"
import {StudentIdentity} from "./identity"
import {insights,studyTime,summarySql,type Day,type Summary} from "./insights"
import {studyDay} from "./model"
import {Celebration,Count} from "./motion"
import {StreakReminder} from "./reminder"
import {StudySkeleton} from "./skeleton"

type Recent={title:string;score:number;total:number;day:string;id:string}
type Data=ReturnType<typeof insights>&{recent:Recent[];days:Day[];newBadges:string[]}
import {AlertSwitch} from "./updates"
export function StudentDashboard({profile,history,partners,editName}:{editName?:React.ReactNode;partners?:boolean;profile:CampusProfile;history?:()=>void}){
 const db=useSQLiteContext(),activity=useStudyActivity(),account=activity?.account
 const [data,setData]=useState<Data>(),[refresh,reload]=useState(0),[error,warn]=useState("")
 const [marks,setMarks]=useState<Mark[]>([]),[selected,select]=useState<Mark>(),[limit,more]=useState(5)
 const [active,show]=useState("")
 const fold=(title:string)=>({title,grouped:true,selected:active===title,onSelect:()=>show(active===title?"":title)})
 const [expanded,expand]=useState(false)
 useEffect(()=>{
   if(!account)return
   let live=true
   const key="earned:"+account
   void Promise.all([
     db.getFirstAsync<Summary>(summarySql,account,account,account),
     db.getAllAsync<Day>("SELECT day,COUNT(*) total FROM study_activity WHERE account=? GROUP BY day ORDER BY day DESC",account),
     db.getAllAsync<Recent>("SELECT title,day,score,total,id FROM learning_results WHERE account=? ORDER BY created DESC LIMIT 5",account),
     readValue(db,key)
   ]).then(([summary,days,recent,seen])=>{
     if(!live||!summary)return
     const stats=insights(days,studyDay(),summary)
     const earned=stats.badges.filter(b=>b.earned).map(b=>b.name)
     const previous=JSON.parse(seen||"[]")
     const newBadges=earned.filter(name=>!previous.includes(name))
     setData({...stats,days,recent,newBadges})
     if(newBadges.length)void writeValue(db,key,JSON.stringify(earned)).catch(()=>{})
   }).catch(()=>{if(live)warn("Couldn’t load study activity.")})
   return()=>{live=false}
 },[account,activity?.revision,db,refresh])
 useEffect(()=>{
   if(!account)return
   let live=true
   void db.getAllAsync<Mark>("SELECT id,label,substr(body,1,100) body FROM learning_marks WHERE account=? ORDER BY created DESC LIMIT ?",account,limit+1)
     .then(rows=>{if(live)setMarks(rows)},()=>{if(live)warn("Couldn’t load bookmarks.")})
   return()=>{live=false}
 },[account,db,limit,refresh])
 async function toggle(id:string){
   if(!account)return
   if(id===selected?.id){select(undefined);return}
   try{select(await db.getFirstAsync<Mark>("SELECT * FROM learning_marks WHERE account=? AND id=?",account,id)??undefined)}
   catch{warn("Couldn’t open this bookmark.")}
 }
 async function remove(id:string){
   if(!account)return
   try{await db.runAsync("DELETE FROM learning_marks WHERE account=? AND id=?",account,id);select(undefined);reload(n=>n+1)}
   catch{warn("Couldn’t remove this bookmark.")}
 }
 return <>
   <StudentIdentity profile={profile} editName={editName}/>
   {!!error&&<Button label={error+" Retry"} onPress={()=>{warn("");reload(n=>n+1)}}/>}
   {!data&&!error&&<StudySkeleton label="Calculating your statistics…"/>}
   {data&&<>
     {!!data.newBadges.length&&<Celebration names={data.newBadges}/>}
     <View style={[s.hero,{flexDirection:"row",paddingHorizontal:6,gap:0}]}>
       {([["Streak",data.streak,"fire"],["CBTs",data.exams,"clipboard-check-outline"],["Average",data.average,"target"]] as const).map(([label,value,icon],i)=>
        <View key={label} style={{alignItems:"center",gap:4,flex:1,borderLeftWidth:i?1:0,borderLeftColor:colors.line}}>
         <Icon name={icon} size={19} color={i===0?colors.warning:colors.cyan}/>
         <Text style={s.title}>{value===null?"—":<Count value={value}/>}{value!==null?i===0?"d":i===2?"%":"":""}</Text>
         <Text style={s.small}>{label}</Text>
        </View>)}
     </View>
     <Text style={[s.kicker,{letterSpacing:1.4,marginTop:6}]}>MY LEARNING</Text>
     <View style={[surface.card,{overflow:"hidden"}]}>
     <Disclosure {...fold("Study progress")} label={studyTime(data.seconds)+" studied · "+data.answered+" answered"} icon="chart-line">
       <Text style={s.kicker}>LAST 7 DAYS</Text>
       <Text style={s.title}><Count value={data.streak}/> day streak · Best {data.longest}</Text>
       <View style={s.week}>{data.week.map(d=><View accessible accessibilityLabel={d.day+(d.done?", studied":", no activity")} key={d.day} style={s.day}>
         <Text style={s.small}>{d.label}</Text>
         <Icon size={22} name={d.done?"check-circle":"circle-outline"} color={d.done?colors.cyan:colors.muted}/>
       </View>)}</View>
       {activity?.sync.retry&&<><Text style={{color:colors.muted}}>{activity.sync.message}</Text>
         <Button label="Sync study activity" onPress={activity.sync.retry}/></>}
     <Text style={s.small}>Online CBT results and active study time recorded on this device since v1.6. Earlier study days still count.</Text>
     <View style={s.grid}>
       {([["Answered",data.answered],["CBTs completed",data.exams],["Average score",data.average],["Chapters studied",data.chapters],["Study time",studyTime(data.seconds)],["Badges",data.badges.filter(b=>b.earned).length]] as const).map(([label,value])=>
         <View key={label} style={s.tile}>
           <Text style={s.value}>{value===null?"—":typeof value==="number"?<Count value={value}/>:value}{label==="Average score"&&value!==null?"%":""}</Text>
           <Text style={s.small}>{label}</Text>
         </View>)}
     </View>
     </Disclosure>
     <Disclosure {...fold("Recent attempts")} label={data.recent[0]?.title||"CBT results and scores"} icon="history" tint="#B7ABFF">
       {!data.recent.length&&<Text style={s.small}>Your next completed CBT will appear here.</Text>}
       {data.recent.map(r=><View key={r.id}><Text style={s.text}>{r.title}</Text><Text style={s.small}>{r.day} · {r.score}/{r.total} correct</Text></View>)}
       {history&&<Button label="Official CBT history" icon="history" onPress={history}/>}
     </Disclosure>
     <Disclosure {...fold("Bookmarks")} label="Questions and chapters" icon="bookmark-outline" tint="#F7C980">
       {!marks.length&&<Text style={s.small}>Bookmark a chapter or a question from a completed CBT.</Text>}
       {marks.slice(0,limit).map(m=><View key={m.id}>
         <Pressable accessibilityRole="button" onPress={()=>void toggle(m.id)} style={s.mark}>
           <Text style={s.kicker}>{m.label}</Text>
           <Text numberOfLines={selected?.id===m.id?undefined:2} selectable={selected?.id===m.id} style={s.text}>{selected?.id===m.id?selected.body:m.body}</Text>
         </Pressable>
         {selected?.id===m.id&&<Button label="Remove bookmark" onPress={()=>void remove(m.id)}/>}
       </View>)}
       {marks.length>limit&&<Button label="Show more" onPress={()=>more(n=>n+5)}/>}
     </Disclosure>
     <Disclosure {...fold("Achievements")} label={data.badges.filter(b=>b.earned).length+" of "+data.badges.length+" unlocked"} icon="trophy-outline" tint="#A0EAC5">
       {data.badges.map(b=><View key={b.name} style={s.row}>
         <Icon name={b.earned?"medal":"lock-outline"} color={b.earned?colors.warning:colors.muted} size={23}/>
         <View style={{flex:1}}><Text style={s.text}>{b.name}</Text><Text style={s.small}>{b.detail}</Text></View>
         <Text style={s.kicker}>{b.earned?"Earned":b.count+"/"+b.target}</Text>
       </View>)}
     </Disclosure>
     {!!data.days.length&&<Disclosure {...fold("Activity history")} label={data.days.length+" active "+(data.days.length===1?"day":"days")} icon="calendar-month-outline" tint="#FFA7BE">
       {data.days.slice(0,expanded?60:5).map(d=><Text key={d.day} style={s.text}>{d.day} · {d.total} {d.total===1?"activity":"activities"}</Text>)}
       {data.days.length>5&&<Button label={expanded?"Show less":"Show up to 60 days"} onPress={()=>expand(!expanded)}/>}
     </Disclosure>}
     <Disclosure {...fold("Study notifications")} label="Reminders and study alerts" icon="bell-outline">
       <StreakReminder/>
       {account&&<AlertSwitch account={account} kind="cbt"/>}
       {account&&partners&&<AlertSwitch account={account} kind="partners"/>}
       <Text style={{color:colors.muted}}>Your phone checks for updates in the background when permitted. Delivery may be delayed.</Text>
     </Disclosure>
     </View>
     <Text style={[s.kicker,{letterSpacing:1.4,marginTop:6}]}>ACCOUNT</Text>
   </>}
 </>
}
const s=StyleSheet.create({
 hero:{...surface.highlight,padding:16,gap:10},panel:{...surface.card,padding:16,gap:12},
 week:{flexDirection:"row",justifyContent:"space-between",marginVertical:6},day:{gap:5,alignItems:"center",flex:1},
 title:{...type.section,color:colors.ink},text:{...type.body,color:colors.ink},small:{...type.small,color:colors.muted},
 grid:{flexDirection:"row",flexWrap:"wrap",gap:10},tile:{...surface.card,flexGrow:1,flexBasis:"45%",padding:14,gap:5},
 kicker:{...type.small,fontWeight:"800",color:colors.cyan},value:{...type.section,fontSize:23,color:colors.cyan},
 row:{flexDirection:"row",gap:10,alignItems:"center"},mark:{paddingVertical:8,gap:4}
})
