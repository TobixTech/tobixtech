import {useEffect,useState} from "react"
import {FlatList,StyleSheet,Text,View} from "react-native"
import {ScreenHeading} from "../campus/dashboard"
import {Button} from "../ui"
import {UnibixLoader} from "../unibix-loader"
import {colors} from "../theme"

export type HistoryRow={attemptId:string;examId:string;title:string;code:string;startedAt:string;status:"in-progress"|"finished"|"closed";score:{correct:number;total:number}|null;resumable:boolean}
export type CbtHistoryRequest=(signal?:AbortSignal)=>Promise<unknown>
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
export function parseCbtHistory(value:unknown):HistoryRow[]{
  if(!Array.isArray(value)||value.length>40)throw Error("History unavailable")
  return value.filter((x):x is HistoryRow=>{
    if(!x||typeof x!=="object"||!uuid.test(String(x.attemptId))||!uuid.test(String(x.examId))||typeof x.title!=="string"||x.title.length>220||
      typeof x.code!=="string"||x.code.length>24||typeof x.startedAt!=="string"||!Number.isFinite(Date.parse(x.startedAt))||
      !["in-progress","finished","closed"].includes(x.status)||typeof x.resumable!=="boolean"||(x.resumable&&x.status!=="in-progress"))return false
    return x.score===null||(x.status==="finished"&&Number.isInteger(x.score?.correct)&&Number.isInteger(x.score?.total)
      &&x.score.correct>=0&&x.score.total>0&&x.score.correct<=x.score.total)
  })
}
const date=(s:string)=>{try{return new Date(s).toLocaleDateString("en-NG",{day:"numeric",month:"short",year:"numeric"})}catch{return ""}}
export function CbtHistoryScreen({request,onBack,onResume}:{request:CbtHistoryRequest;onBack:()=>void;onResume:(row:{attemptId:string;examId:string;title:string})=>void}){
  const [rows,setRows]=useState<HistoryRow[]|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0)
  useEffect(()=>{
    const ctrl=new AbortController()
    setRows(null);setError(false)
    void request(ctrl.signal).then(parseCbtHistory).then(x=>{if(!ctrl.signal.aborted)setRows(x)},()=>{if(!ctrl.signal.aborted)setError(true)})
    return()=>ctrl.abort()
  },[request,retry])
  return <FlatList keyboardShouldPersistTaps="handled" data={rows??[]} keyExtractor={x=>x.attemptId} contentContainerStyle={s.body}
    ListHeaderComponent={<View style={s.header}><Button label="Back to CBT" onPress={onBack}/>
      <ScreenHeading overline="TOBIXFUOYE CBT" title="My attempts" copy="Your most recent official online attempts. Offline practice scores stay on your phone." icon="history"/>
    </View>}
    ListEmptyComponent={error?<View style={s.header}><Text style={s.muted}>Couldn’t load your attempts. Reconnect and try again.</Text><Button label="Try again" onPress={()=>setRetry(n=>n+1)}/></View>:rows===null?<UnibixLoader compact label="Loading your attempts…"/>:<Text style={s.muted}>No official CBT attempts yet.</Text>}
    renderItem={({item})=><View style={s.card}><Text style={s.code}>{item.code} · {date(item.startedAt)}</Text><Text style={s.title}>{item.title}</Text>
      <Text style={s.muted}>{item.status==="in-progress"?"In progress":item.status==="finished"?"Finished":"Closed"}{item.score?(" · "+item.score.correct+"/"+item.score.total+" correct"):""}</Text>
      {item.resumable&&<Button label="Resume this attempt" onPress={()=>onResume(item)}/>}
    </View>}
  />
}
const s=StyleSheet.create({
 body:{width:"100%",maxWidth:620,alignSelf:"center",padding:18,gap:12},header:{gap:12},
 card:{borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel,borderRadius:20,padding:13,gap:6},
 code:{color:colors.cyan,fontWeight:"800",fontSize:12},title:{color:colors.ink,fontWeight:"800",fontSize:16},muted:{color:colors.muted,lineHeight:20},
})
