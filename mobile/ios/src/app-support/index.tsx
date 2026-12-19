import { useCallback, useEffect, useRef, useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { ScreenHeading } from "../campus/dashboard"
import { colors } from "../theme"
import { Button, Icon } from "../ui"
import { UnibixLoader } from "../unibix-loader"
import { categories, cleanSupportText, parseSupportOverview, parseSupportReply, supportStateLabel,
  type AppSupportCategory, type AppSupportRequest, type SupportItem } from "./model"
export type {AppSupportRequest} from "./model"

type Screen = "review"|"ticket"|"mine"

export function AppSupportScreen({request,onBack}:{request:AppSupportRequest;onBack:()=>void}) {
  const [screen,setScreen]=useState<Screen>("review")
  const [rating,setRating]=useState(0),[review,setReview]=useState("")
  const [category,setCategory]=useState<AppSupportCategory>("technical")
  const [subject,setSubject]=useState(""),[message,setMessage]=useState("")
  const [items,setItems]=useState<SupportItem[]>([])
  const [reading,setReading]=useState(false),[sending,setSending]=useState(false)
  const [status,setStatus]=useState("")
  const [detail,setDetail]=useState<SupportItem|null>(null)
  const listFlight=useRef<AbortController|null>(null),submitFlight=useRef<AbortController|null>(null)
  const life=useRef(false)
  useEffect(()=>{life.current=true;return()=>{life.current=false;listFlight.current?.abort();submitFlight.current?.abort()}},[])
  const refresh=useCallback(async()=>{
    listFlight.current?.abort()
    const job=new AbortController()
    listFlight.current=job
    setReading(true)
    try{
      const overview=parseSupportOverview(await request("app-support-overview",{},job.signal))
      if(!overview)throw Error("Invalid support response")
      if(!job.signal.aborted&&life.current){setItems(overview);setDetail(before=>overview.find(i=>i.id===before?.id)??null)}
    }catch{
      if(!job.signal.aborted&&life.current){setStatus("Couldn’t refresh. Check your connection and try again.")}
    }finally{
      if(listFlight.current===job){listFlight.current=null;if(life.current)setReading(false)}
    }
  },[request])
  useEffect(()=>{if(screen==="mine")void refresh();return()=>listFlight.current?.abort()},[screen,refresh])

  async function submit(isReview:boolean){
    if(submitFlight.current)return
    const clean=cleanSupportText(isReview?review:message,isReview?0:12,isReview?1000:1600)
    const title=cleanSupportText(subject,3,90,false)
    if(clean===null||(isReview?rating<1||rating>5:title===null)){
      setStatus(isReview?"Choose a rating from 1 to 5.":"Add a subject and at least 12 characters about what happened.");return
    }
    const job=new AbortController()
    submitFlight.current=job
    setSending(true);setStatus("")
    try{
      const body=isReview?{p_rating:rating,p_message:clean}:{p_category:category,p_subject:title,p_message:clean}
      const result=parseSupportReply(await request(isReview?"app-support-review":"app-support-ticket",body,job.signal))
      if(!result)throw Error("Invalid support response")
      if(!job.signal.aborted&&life.current){
        if(isReview){setRating(0);setReview("");setStatus("Thanks. Your private review was received.")}
        else {setSubject("");setMessage("");setStatus("Your request was received. Check My support for replies.");setScreen("mine")}
      }
    }catch(error){
      if(!job.signal.aborted&&life.current){
        const isRateLimited=error&&typeof error==="object"&&"status" in error&&error.status===429
        setStatus(isRateLimited?"You’ve reached the submission limit. Please try again later.":"Couldn’t confirm submission. Your text is still here, so you can try again.")
      }
    }finally{
      if(submitFlight.current===job){submitFlight.current=null;if(life.current)setSending(false)}
    }
  }

  function change(next:Screen){
    if(sending)return
    setStatus("");setDetail(null);setScreen(next)
  }

  const tabs=[["review","Rate UniBix"],["ticket","Get support"],["mine","My support"]] as const
  return <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Button icon="arrow-left" label={detail?"Back to submissions":"Go back"} onPress={()=>detail?setDetail(null):onBack()} disabled={sending} style={s.back}/>
    <ScreenHeading overline="UNIBIX" title="Review & Support" copy="Your reviews and support messages go to the UniBix team. They aren’t posted publicly." icon="message-text-outline"/>
    {!detail&&<View accessibilityRole="tabbar" style={s.tabs}>{tabs.map(([key,label])=><Pressable key={key}
      accessibilityRole="tab" accessibilityState={{selected:screen===key,disabled:sending}} disabled={sending} onPress={()=>change(key)}
      style={[s.tab,screen===key&&s.selected]}><Text style={screen===key?s.chosen:s.help}>{label}</Text></Pressable>)}</View>}
    {screen==="review"&&<View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>How’s UniBix working for you?</Text>
      <View style={s.stars}>{[1,2,3,4,5].map(n=><Pressable key={n} disabled={sending} accessibilityRole="radio" accessibilityLabel={`${n} of 5 stars`}
        accessibilityState={{checked:rating===n,disabled:sending}} style={s.star} onPress={()=>setRating(n)}>
        <Icon name={rating>=n?"star":"star-outline"} size={26} color={rating>=n?colors.warning:colors.muted}/>
      </Pressable>)}</View>
      <TextInput accessibilityLabel="Optional review feedback" value={review} onChangeText={setReview} editable={!sending}
        multiline maxLength={1000} style={[s.input,s.multiline]} placeholder="What’s working? What could be better?" placeholderTextColor={colors.muted}/>
      <Button label={sending?"Sending…":"Send private review"} icon="star-outline" solid disabled={sending||!rating} onPress={()=>void submit(true)}/>
    </View>}
    {screen==="ticket"&&<View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>What do you need help with?</Text>
      <View style={s.chips}>{categories.map(entry=><Pressable key={entry.key} accessibilityRole="radio"
        accessibilityState={{checked:category===entry.key,disabled:sending}} disabled={sending} onPress={()=>setCategory(entry.key)}
        style={[s.chip,category===entry.key&&s.selected]}>
        <Text style={category===entry.key?s.chosen:s.help}>{entry.label}</Text></Pressable>)}</View>
      <TextInput accessibilityLabel="Support subject" placeholder="Subject" placeholderTextColor={colors.muted} value={subject}
        onChangeText={setSubject} editable={!sending} maxLength={90} style={s.input}/>
      <TextInput accessibilityLabel="Support message" placeholder="Tell us what happened" placeholderTextColor={colors.muted}
        value={message} onChangeText={setMessage} editable={!sending} multiline maxLength={1600} style={[s.input,s.multiline]}/>
      <Text style={s.help}>Don’t include passwords, verification codes, bank details or card numbers.</Text>
      <Button label={sending?"Sending…":"Send support request"} icon="send-outline" solid
        disabled={sending||subject.trim().length<3||message.trim().length<12} onPress={()=>void submit(false)}/>
    </View>}
    {screen==="mine"&&!detail&&<>
      <Button label="Refresh submissions" icon="refresh" disabled={reading} onPress={()=>{setStatus("");void refresh()}}/>
      {reading&&<UnibixLoader compact label="Loading your support inbox…"/>}
      {!reading&&!items.length&&!status&&<Text style={s.help}>Your latest support requests and private reviews will appear here.</Text>}
      {items.map(item=><Pressable key={item.id} accessibilityRole="button" onPress={()=>setDetail(item)} style={s.card}>
        <Text style={s.title}>{item.subject??`Your ${item.rating}-star review`}</Text>
        <Text style={s.help}>{supportStateLabel(item.status)}{item.reply?" · Reply available":""} · {new Date(item.createdAt).toLocaleDateString()}</Text>
      </Pressable>)}
    </>}
    {screen==="mine"&&detail&&<View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>{detail.subject??`Your ${detail.rating}-star review`}</Text>
      <Text style={s.chosen}>{supportStateLabel(detail.status)}</Text>
      {!!detail.message&&<Text selectable style={s.copy}>{detail.message}</Text>}
      {detail.reply&&<View style={s.response}><Text style={s.title}>UniBix support</Text><Text selectable style={s.copy}>{detail.reply}</Text></View>}
    </View>}
    {!!status&&<Text accessibilityLiveRegion="polite" style={s.copy}>{status}</Text>}
  </ScrollView>
}
const s=StyleSheet.create({
  content:{alignSelf:"center",width:"100%",maxWidth:640,padding:20,paddingBottom:34,gap:12},
  back:{alignSelf:"flex-start",minHeight:44}, tabs:{flexDirection:"row",gap:5,padding:4,backgroundColor:colors.panel,borderRadius:17,borderWidth:1,borderColor:colors.line},
  tab:{flex:1,minHeight:44,justifyContent:"center",alignItems:"center",paddingHorizontal:4,borderRadius:12},
  selected:{backgroundColor:colors.cyanDim}, chosen:{color:colors.cyan,fontSize:13,fontWeight:"800",textAlign:"center"},
  help:{color:colors.muted,fontSize:13,lineHeight:18}, copy:{color:colors.ink,fontSize:15,lineHeight:21},
  card:{backgroundColor:colors.panel,borderWidth:1,borderColor:colors.line,borderRadius:20,padding:15,gap:12},
  title:{color:colors.ink,fontSize:17,fontWeight:"800"}, stars:{flexDirection:"row",justifyContent:"flex-start",gap:2,flexWrap:"wrap"},
  star:{width:44,height:44,alignItems:"center",justifyContent:"center"},
  input:{minHeight:48,borderColor:colors.line,borderWidth:1,borderRadius:13,padding:12,color:colors.ink,backgroundColor:colors.bg},
  multiline:{minHeight:104,textAlignVertical:"top"},
  chips:{flexDirection:"row",flexWrap:"wrap",gap:6},
  chip:{minHeight:44,borderRadius:99,paddingHorizontal:11,alignItems:"center",justifyContent:"center",borderColor:colors.line,borderWidth:1},
  response:{backgroundColor:colors.bg,padding:12,borderRadius:13,gap:7},
})
