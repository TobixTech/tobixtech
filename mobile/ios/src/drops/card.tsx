import { useRef,useState } from "react"
import * as Application from "expo-application"
import * as WebBrowser from "expo-web-browser"
import { Platform,StyleSheet,Text,View } from "react-native"
import { Button,Icon } from "../ui"
import { colors } from "../theme"
import { useAppUpdates } from "../updates/runtime"

export const dropsInboxUrl="https://tobixfuoye.com.ng/drops"
export function DropsCard(){
  const [busy,setBusy]=useState(false),[error,setError]=useState(false)
  const [demo,setDemo]=useState(false)
  const test=Application.applicationId==="com.tobixtech.unibix.test"
  const flight=useRef(false)
  const enabled=Application.applicationId==="com.tobixtech.unibix"
  const protection=useAppUpdates()?.setProtected
  async function open(){
    if(flight.current||!enabled)return
    flight.current=true;setBusy(true);setError(false)
    protection?.("fuoye-drops-claim",true)
    try{
      if(Platform.OS==="web"){
        if(typeof window==="undefined")throw new Error()
        const url=new URL(dropsInboxUrl)
        window.location.assign(url.href)
      }else{
        await WebBrowser.openBrowserAsync(dropsInboxUrl,{presentationStyle:WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,toolbarColor:colors.panel})
      }
    }catch{setError(true)}
    finally{flight.current=false;setBusy(false);protection?.("fuoye-drops-claim",false)}
  }
  return <View style={s.card}>
    <View style={s.row}><View style={s.icon}><Icon name="gift-outline" color={colors.cyan} size={23}/></View>
      <Text accessibilityRole="header" style={s.title}>TobixFuoye Drops</Text></View>
    <Text style={s.copy}>{enabled?"View and claim any gift assigned to your existing TobixFuoye account. The secure inbox may ask you to verify your email.":"The Drops inbox isn’t connected to this build."}</Text>
    {error&&<Text accessibilityRole="alert" style={s.copy}>Couldn’t open the Drops inbox. Try again.</Text>}
    {test&&<Button label={demo?"Hide sample Drop":"Preview a sample Drop"} onPress={()=>setDemo(value=>!value)}/>}
    {test&&demo&&<View style={s.card}><Text style={s.title}>Sample Drop · Mobile data</Text><Text style={s.copy}>This example shows how a gift will appear. Nothing is awarded or claimed in the test app.</Text></View>}
    {enabled&&<Button label={busy?"Opening…":"Open my Drops"} disabled={busy} onPress={()=>void open()}/>}
  </View>
}
const s=StyleSheet.create({
  card:{borderRadius:22,padding:14,borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel,gap:9},
  row:{flexDirection:"row",alignItems:"center",gap:10},
  icon:{width:40,height:40,borderRadius:15,alignItems:"center",justifyContent:"center",backgroundColor:colors.cyanDim},
  title:{color:colors.ink,fontWeight:"800",fontSize:17},copy:{color:colors.muted,fontSize:13,lineHeight:19},
})
