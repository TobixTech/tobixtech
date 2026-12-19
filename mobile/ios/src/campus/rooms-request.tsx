import { useEffect, useRef, useState } from "react"
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native"
import { Button } from "../ui"
import { colors, surface } from "../theme"
import { prepareRoomRequest, roomRequestAmenities, roomRequestEndpoint, roomRequestTypes, roomRequestWindows, type RoomRequestDraft } from "./rooms-model"

const initial:RoomRequestDraft={name:"",phone:"",area:"",min:"",max:"",roomType:"any",occupants:1,moveIn:"flexible",roommates:false,amenities:[],notes:""}

export function RoomRequestForm({onDone,onSendingChange}:{onDone:()=>void;onSendingChange?:(busy:boolean)=>void}){
  const [draft,setDraft]=useState(initial)
  const [notice,setNotice]=useState("")
  const [state,setState]=useState<"form"|"sending"|"received"|"unknown">("form")
  const flight=useRef<AbortController|null>(null)
  useEffect(()=>()=>{const controller=flight.current;flight.current=null;controller?.abort()},[])
  const update=<K extends keyof RoomRequestDraft,>(key:K,value:RoomRequestDraft[K])=>setDraft(d=>({...d,[key]:value}))
  const send=async()=>{
    if(flight.current||state!=="form")return
    let body:ReturnType<typeof prepareRoomRequest>
    try{body=prepareRoomRequest(draft)}catch(e){setNotice(e instanceof Error?e.message:"Check your details.");return}
    const controller=new AbortController()
    flight.current=controller
    const timer=setTimeout(()=>controller.abort(),12000)
    onSendingChange?.(true);setState("sending");setNotice("")
    try{
      const response=await fetch(roomRequestEndpoint,{method:"POST",headers:{"Content-Type":"application/json"},redirect:"error",signal:controller.signal,body:JSON.stringify(body)})
      if(flight.current!==controller)return
      if(response.status===400||response.status===422||response.status===429){
        setState("form")
        setNotice(response.status===429?"Too many requests. Wait before trying again.":"The website didn’t accept these details. Check the form.")
        return
      }
      const data=await response.json()
      if(flight.current!==controller)return
      if(!response.ok||data?.ok!==true||typeof data.id!=="string"||!data.id.trim())throw Error("Request not confirmed")
      setDraft(initial);setState("received")
    }catch{
      if(flight.current!==controller)return
      setState("unknown");setNotice("We couldn’t confirm whether your request arrived. Contact TobixFuoye support before sending it again.")
    }finally{clearTimeout(timer);if(flight.current===controller){flight.current=null;onSendingChange?.(false)}}
  }
  const choice=(label:string,selected:boolean,onPress:()=>void)=><Pressable key={label} disabled={state==="sending"} accessibilityRole="button" accessibilityState={{selected}} style={[s.chip,selected&&s.on]} onPress={onPress}><Text style={selected?s.link:s.copy}>{label}</Text></Pressable>
  const input=(label:string,key:"name"|"phone"|"area"|"min"|"max"|"notes",maxLength:number,keyboardType?:"phone-pad"|"number-pad")=>
    <View style={s.field}><Text style={s.copy}>{label}</Text><TextInput accessibilityLabel={label} editable={state!=="sending"} value={draft[key]} maxLength={maxLength} keyboardType={keyboardType} multiline={key==="notes"}
      onChangeText={value=>update(key,key==="min"||key==="max"?value.replace(/[^0-9]/g,""):value)} style={[s.input,key==="notes"&&s.notes]}/></View>
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.heading}>Request a room</Text>
    {state==="received"?<>
      <Text accessibilityLiveRegion="polite" style={s.copy}>TobixFuoye received your request. This is not a booking, and you haven’t been charged.</Text>
      <Button label="Back to rooms" onPress={onDone} solid/>
    </>:state==="unknown"?<>
      <Text accessibilityRole="alert" style={s.copy}>{notice}</Text><Button label="Back to rooms" onPress={onDone}/>
    </>:<>
      <Text style={s.copy}>If nothing fits, send your preferences and WhatsApp number to TobixFuoye so the housing team can contact you about a match. This does not reserve a room or take payment.</Text>
      {input("Full name","name",120)}{input("WhatsApp number","phone",24,"phone-pad")}
      {input("Preferred area or campus","area",160)}
      {input("Minimum yearly budget (₦), optional","min",8,"number-pad")}
      {input("Maximum yearly budget (₦)","max",8,"number-pad")}
      <Text style={s.label}>Room type</Text><View style={s.row}>{roomRequestTypes.map(([id,label])=>choice(label,draft.roomType===id,()=>update("roomType",id)))}</View>
      <Text style={s.label}>People staying</Text><View style={s.row}>{[1,2,3,4].map(n=>choice(String(n),draft.occupants===n,()=>update("occupants",n)))}</View>
      <Text style={s.label}>Move-in</Text><View style={s.row}>{roomRequestWindows.map(([id,label])=>choice(label,draft.moveIn===id,()=>update("moveIn",id)))}</View>
      <Text style={s.label}>Must-haves</Text><View style={s.row}>{roomRequestAmenities.map(([id,label])=>choice(label,draft.amenities.includes(id),()=>setDraft(d=>({...d,amenities:d.amenities.includes(id)?d.amenities.filter(x=>x!==id):[...d.amenities,id]}))))}</View>
      {choice("Open to a roommate",draft.roommates,()=>update("roommates",!draft.roommates))}
      {input("Other details (optional)","notes",1000)}
      {!!notice&&<Text accessibilityRole="alert" style={s.link}>{notice}</Text>}
      <Button label={state==="sending"?"Sending…":"Send request · no payment"} disabled={state==="sending"} onPress={()=>void send()} solid/>
      <Button label="Cancel" onPress={onDone} disabled={state==="sending"}/>
    </>}
  </View>
}
const s=StyleSheet.create({
  card:{...surface.card,padding:16,gap:12},row:{flexDirection:"row",flexWrap:"wrap",gap:6},field:{gap:4},
  heading:{fontSize:21,fontWeight:"800",color:colors.ink},copy:{color:colors.muted,lineHeight:22},
  label:{color:colors.ink,fontWeight:"700"},link:{color:colors.cyan,fontWeight:"700"},
  chip:{minHeight:44,borderWidth:1,borderColor:colors.line,borderRadius:23,justifyContent:"center",paddingHorizontal:12,alignSelf:"flex-start"},
  on:{backgroundColor:colors.cyanDim,borderColor:colors.cyan},
  input:{borderColor:colors.line,borderWidth:1,borderRadius:15,minHeight:48,color:colors.ink,backgroundColor:colors.bg,paddingHorizontal:13},
  notes:{minHeight:85,textAlignVertical:"top",paddingTop:10},
})
