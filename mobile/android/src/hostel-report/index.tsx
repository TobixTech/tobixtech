import { useEffect,useRef,useState } from "react"
import { Pressable,ScrollView,StyleSheet,Text,TextInput,View } from "react-native"
import { colors } from "../theme"
import { Button,Icon } from "../ui"
import { reportDetails,reportReasons,reportTicket,type HostelReportReason,type HostelReportRequest } from "./model"
export type { HostelReportRequest } from "./model"

type Listing={id:string;title:string}
type Props={listing:Listing;request?:HostelReportRequest;onBack:()=>void}
const requestID=()=>globalThis.crypto?.randomUUID?.()??"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{
  const n=Math.floor(Math.random()*16);return(c==="x"?n:(n&3)|8).toString(16)
})

export function HostelReportScreen(props:Props){
  return <ReportForm key={props.listing.id} {...props}/>
}

function ReportForm({listing,request,onBack}:Props){
  const [reason,setReason]=useState<HostelReportReason|null>(null)
  const [details,setDetails]=useState("")
  const [error,setError]=useState("")
  const [ticket,setTicket]=useState("")
  const [busy,setBusy]=useState(false)
  const pending=useRef<AbortController|null>(null)
  const submitted=useRef<{reason:HostelReportReason;description:string;clientId:string}|null>(null)
  useEffect(()=>()=>pending.current?.abort(),[])
  const description=reportDetails(details)

  async function submit(){
    if(!request||!reason||!description||pending.current||ticket)return
    const last=submitted.current
    const clientId=last&&last.reason===reason&&last.description===description?last.clientId:requestID()
    submitted.current={reason,description,clientId}
    const own=new AbortController();pending.current=own
    setBusy(true);setError("")
    try{
      const result=await request("hostel-report-submit",{listing:listing.id,reason,details:description,clientId},own.signal)
      const ref=reportTicket(result)
      if(!ref)throw Error("Couldn’t confirm that the report was sent. You can safely retry.")
      if(own.signal.aborted)return
      setTicket(ref);setDetails("");submitted.current=null
    }catch(e){
      if(!own.signal.aborted)setError(e instanceof Error&&e.message.trim()&&e.message.length<=180?e.message:"Couldn’t send the report. Try again.")
    }finally{
      if(pending.current===own)pending.current=null
      if(!own.signal.aborted)setBusy(false)
    }
  }

  return <View style={s.outer}>
    <View style={s.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to listing" disabled={busy} onPress={onBack} style={s.back}>
        <Icon name="arrow-left" size={23} color={colors.ink}/>
      </Pressable>
      <View style={{flex:1}}><Text style={s.kicker}>ACCOMMODATION</Text><Text accessibilityRole="header" style={s.title}>Report a hostel</Text></View>
      <Icon name="shield-alert-outline" size={25} color={colors.cyan}/>
    </View>
    <ScrollView style={{flex:1}} keyboardShouldPersistTaps="handled" contentContainerStyle={s.stack}>
      <View style={s.card}>
        <Text style={s.heading}>{listing.title}</Text>
        {ticket?<><Text accessibilityRole="alert" style={s.success}>Report sent privately</Text>
          <Text style={s.help}>Only authorized staff can see your report. Keep this reference if you need to follow up.</Text>
          <Text selectable style={s.reference}>{ticket}</Text>
          <Button solid label="Back to listing" onPress={onBack}/>
        </>:<>
          <Text style={s.help}>What went wrong? Your report goes privately to TobixFuoye staff and won’t appear as a rating or review.</Text>
          <Text accessibilityRole="header" style={s.label}>Reason</Text>
          {reportReasons.map(item=><Pressable key={item.key} accessibilityRole="radio" accessibilityState={{selected:item.key===reason,disabled:busy}}
            disabled={busy} onPress={()=>setReason(item.key)} style={[s.choice,item.key===reason&&s.chosen]}>
            <Icon name={item.key===reason?"radiobox-marked":"radiobox-blank"} color={item.key===reason?colors.cyan:colors.muted} size={21}/>
            <Text style={s.label}>{item.label}</Text>
          </Pressable>)}
          <Text style={s.label}>What happened?</Text>
          <TextInput style={s.input} value={details} onChangeText={setDetails} placeholder="Describe the issue…" placeholderTextColor={colors.muted}
            multiline maxLength={800} editable={!busy} accessibilityLabel="Describe the issue"/>
          <Text style={s.help}>{details.length}/800 · Don’t include passwords, bank details, ID numbers, or another person’s contact details.</Text>
          <Text style={s.help}>For an immediate threat, contact campus security or local emergency services rather than waiting for a report to be reviewed.</Text>
          {!request&&<Text accessibilityRole="alert" style={s.error}>Sign in and connect to the internet to send a report.</Text>}
          {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
          <Button solid icon="flag-outline" label={busy?"Sending…":"Send private report"} disabled={busy||!request||!reason||!description} onPress={()=>void submit()}/>
        </>}
      </View>
    </ScrollView>
  </View>
}
const s=StyleSheet.create({
  outer:{flex:1,backgroundColor:colors.bg},
  header:{flexDirection:"row",alignItems:"center",gap:12,paddingHorizontal:15,paddingVertical:12,borderBottomWidth:1,borderBottomColor:colors.line},
  back:{width:46,height:46,borderColor:colors.line,borderWidth:1,borderRadius:14,alignItems:"center",justifyContent:"center",backgroundColor:colors.panel},
  title:{fontSize:25,fontWeight:"900",color:colors.ink},
  kicker:{fontSize:10,fontWeight:"800",letterSpacing:1.7,color:colors.cyan},
  stack:{padding:16,paddingBottom:30},
  card:{padding:14,borderRadius:19,borderColor:colors.line,borderWidth:1,backgroundColor:colors.panel,gap:10},
  heading:{color:colors.ink,fontWeight:"800",fontSize:20},
  label:{color:colors.ink,fontWeight:"600",fontSize:15,flexShrink:1},
  help:{color:colors.muted,fontSize:13,lineHeight:19},
  error:{color:colors.warning,fontSize:14,lineHeight:20},
  choice:{minHeight:46,flexDirection:"row",alignItems:"center",gap:9,paddingHorizontal:10,paddingVertical:8,borderWidth:1,borderColor:colors.line,borderRadius:12},
  chosen:{backgroundColor:colors.cyanDim,borderColor:colors.cyan},
  input:{minHeight:110,borderWidth:1,borderColor:colors.line,borderRadius:12,padding:11,color:colors.ink,textAlignVertical:"top",backgroundColor:colors.panelUp},
  success:{fontSize:18,fontWeight:"800",color:colors.cyan},
  reference:{fontSize:13,color:colors.ink,padding:10,borderRadius:10,backgroundColor:colors.panelUp},
})
