import { useEffect,useState } from "react"
import { Linking,StyleSheet,Text,View } from "react-native"
import { CampusPage,ScreenHeading } from "../campus/dashboard"
import { type SchoolGateway,schoolOrigin } from "../official/gateway"
import { colors,surface } from "../theme"
import { Button } from "../ui"
import { UnibixLoader } from "../unibix-loader"
import { parseCbtNoticeDestination,type CbtNoticeDestination } from "./push-destination"
import { NativeAttempt,type AttemptTransport } from "./screen"

export function CbtNoticeScreen({event,gateway,onDismiss,onHistory}:{event:string;gateway:SchoolGateway;onDismiss:()=>void;onHistory?:()=>void}){
  const [destination,setDestination]=useState<CbtNoticeDestination|null>(null)
  const [failed,setFailed]=useState(false)
  const [reload,setReload]=useState(0)
  const [attempt,setAttempt]=useState<AttemptTransport|null>(null)
  useEffect(()=>{
    const controller=new AbortController()
    setFailed(false)
    void gateway.request("cbt-notice",{event},controller.signal).then(value=>{
      if(controller.signal.aborted)return
      if(value&&typeof value==="object"&&"kind" in value&&value.kind==="catalogue"){onDismiss();return}
      const next=parseCbtNoticeDestination(value)
      if(!next){setFailed(true);return}
      setDestination(next)
    },()=>{if(!controller.signal.aborted)setFailed(true)})
    return()=>controller.abort()
  },[event,gateway,reload,onDismiss])
  if(attempt&&destination?.kind==="set")return <View style={s.flex}>
    <View style={s.padded}><Button label="Back to this set" onPress={()=>setAttempt(null)}/></View>
    <NativeAttempt title={destination.title} transport={attempt} onOpenWebsite={()=>void Linking.openURL(schoolOrigin+"/exam-practice/"+encodeURIComponent(destination.examId)).catch(()=>{})}/>
  </View>
  return <CampusPage>
    <Button label="Back to CBT catalogue" icon="arrow-left" onPress={onDismiss}/>
    {failed?<View style={s.card}>
      <Text style={s.text}>Couldn’t open this CBT notification. The set may have changed, or the connection may be weak.</Text>
      <Button label="Try again" onPress={()=>setReload(n=>n+1)}/>
    </View>:!destination?<UnibixLoader compact label="Opening CBT notification…"/>:<>
      <ScreenHeading overline={destination.code||"TOBIXFUOYE · CBT"} title={destination.title}
        icon={destination.kind==="result"?"clipboard-check-outline":"clipboard-text-outline"}/>
      {destination.kind==="set"?<View style={s.card}>
        <Text style={s.text}>This is the practice set shared in your notification.</Text>
        <Button label="Open this practice set" icon="play-circle-outline" solid onPress={()=>setAttempt(gateway.attempt(destination.examId))}/>
      </View>:<View style={s.card}>
        <Text style={s.text}>Your finalized result</Text>
        <Text accessibilityRole="header" style={s.score}>{destination.correct} / {destination.total} correct</Text>
        {onHistory&&<Button label="See my attempts" icon="history" onPress={onHistory}/>}
      </View>}
    </>}
  </CampusPage>
}
const s=StyleSheet.create({
  flex:{flex:1},padded:{padding:14},
  card:{...surface.highlight,padding:18,gap:10},
  text:{color:colors.ink,fontSize:16,lineHeight:23},
  score:{color:colors.cyan,fontWeight:"900",fontSize:28},
})
