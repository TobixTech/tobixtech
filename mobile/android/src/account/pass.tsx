import {useState,useEffect,useCallback} from "react"
import {AppState,Pressable,Linking,Text,View,Alert,TextInput,Modal,ScrollView,StyleSheet} from "react-native"
import {SafeAreaView} from "react-native-safe-area-context"
import {colors,surface,type} from "../theme"
import {Button,Icon} from "../ui"
import type {SchoolGateway} from "../official/gateway"

type Access={trialDays?:number;level:string;sets:number|null;price:number;months:number;sales:boolean;ai:number|null;expires:string|null;rentals:boolean;payments:{ref:string;status:string;amount:number}[]}
type Visit={id:string;listing:string;status:string;inspection_note:string;quoted_ngn:number;hold_until:string;request?:string;bookingId?:string}
type Inbox={visits:Visit[];messages:Array<{staff:boolean;message:string;visit:string}>}
const copy={...type.body,color:colors.muted}
const heading={...type.section,color:colors.ink}
const panel={...surface.highlight,padding:16,gap:12}
const amount=(v:number)=>"₦"+v.toLocaleString("en-NG")
export function SemesterPass({client,compact=false,home,services,openedFromLimit=false,onDismiss}:{client:SchoolGateway;compact?:boolean;home?:boolean;services?:string;openedFromLimit?:boolean;onDismiss?:()=>void}){
 const [value,set]=useState<Access>()
 const [busy,wait]=useState(false)
 const [open,show]=useState(openedFromLimit)
 const [note,say]=useState("")
 const [reference,setReference]=useState<string>()
 const load=useCallback(async()=>{
   const a=await client.request("plus",{op:"access"}) as Access
   if(a&&["Preview","Plus","Trial","Basic"].includes(a.level)&&Array.isArray(a.payments))set(a)
 },[client])
 useEffect(()=>{
   const check=()=>void load().catch(()=>set(undefined))
   check()
   const sub=AppState.addEventListener("change",state=>{if(state==="active")check()})
   return ()=>sub.remove()
 },[load])
 const data=value
 const title=data?.level==="Preview"?"Free preview":data?.level==="Trial"?(data.trialDays?data.trialDays+"-day trial":"Free trial"):data?.level==="Plus"?"Active":data?.level||"My plan"
 const brand=data?.level==="Basic"?"UniBix Basic":"UniBix Plus"
 const expiry=data?.expires?new Date(data.expires).toLocaleDateString("en-GB",{timeZone:"Africa/Lagos",day:"numeric",month:"short",year:"numeric"}):""
 const pending=data?.payments.some(x=>x.status==="pending")??false
 const access=data?.sets===null?"Full study access":data?data.sets+" CBT sets left today":"Plan and usage"
 const close=()=>{show(false);setReference(undefined);onDismiss?.()}
 async function pay(ref?:string){
   if(busy||!data)return
   wait(true);say("")
   try{
     if(ref){
       const status=await client.request("plus",{op:"verify",ref}) as {paid:boolean}
       say(status.paid?"Your pass is active.":"Still pending. Check again before paying twice.")
     }else{
       const order=await client.request("plus",{op:"checkout",price:data.price,months:data.months}) as {url:string}
       if(!/^https:\/\/checkout\.korapay\.com\/[A-Za-z0-9_-]{8,220}\/pay\/?$/.test(order.url))throw Error()
       await Linking.openURL(order.url)
       say("Return here after paying and check payment status.")
     }
     await load()
   }catch{say("Couldn’t verify payment. Refresh before trying again.")}
   finally{wait(false)}
 }
 const openPlan=()=>{show(true);if(!data)void load().catch(()=>say("Couldn’t load your plan. Please try again."))}
 return <>
  {openedFromLimit?null:home?<Pressable accessibilityRole="button" accessibilityLabel="Open UniBix plan" onPress={openPlan} style={({pressed})=>[plan.badge,pressed&&plan.pressed]}>
    <Icon name="star-circle-outline" size={16} color={colors.cyan}/><Text style={plan.badgeText}>{data?(data.level==="Basic"?title:"Plus · "+title):"My plan"}</Text><Icon name="chevron-right" size={16} color={colors.cyan}/>
  </Pressable>:<Pressable accessibilityRole="button" accessibilityLabel="Open UniBix plan and credits" onPress={openPlan} style={({pressed})=>[plan.row,compact&&plan.compact,pressed&&plan.pressed]}>
    <View style={plan.icon}><Icon name="star-circle-outline" size={22} color={colors.cyan}/></View>
    <View style={plan.rowText}><Text style={plan.rowTitle}>{brand}</Text><Text style={plan.sub}>{title} · {access}</Text></View>
    <Icon name="chevron-right" size={22} color={colors.muted}/>
  </Pressable>}
  <Modal visible={open} onRequestClose={close} animationType="slide">
   <SafeAreaView style={plan.screen}>
    <View style={plan.header}>
     <Pressable accessibilityRole="button" accessibilityLabel="Back to UniBix" onPress={close} style={plan.back}><Icon name="arrow-left" size={22} color={colors.ink}/></Pressable>
     <Text accessibilityRole="header" style={plan.headerTitle}>Your plan</Text>
     <Pressable accessibilityRole="button" accessibilityLabel="Refresh plan" disabled={busy} onPress={()=>void load().catch(()=>say("Couldn’t refresh your plan."))} style={plan.back}><Icon name="refresh" size={21} color={colors.cyan}/></Pressable>
    </View>
    <ScrollView contentContainerStyle={plan.content} showsVerticalScrollIndicator={false}>
     {data?<><View style={plan.hero}>
      <View style={plan.heroTop}><View style={plan.icon}><Icon name="star-circle-outline" size={24} color={colors.cyan}/></View><View style={{flex:1}}><Text style={plan.eyebrow}>{brand.toUpperCase()}</Text><Text style={plan.heroTitle}>{title}</Text></View></View>
      <Text style={plan.sub}>{data.level==="Preview"?"Enjoy complimentary academic access. No payment needed.":expiry?"Access active until "+expiry:access}</Text>
     </View>
     <Text style={plan.label}>YOUR USAGE</Text>
     <View style={plan.usage}>
      <View style={plan.metric}><Icon name="clipboard-text-outline" size={18} color={colors.cyan}/><Text style={plan.metricValue}>{data.sets===null?"Open":data.sets}</Text><Text style={plan.sub}>CBT practice</Text></View>
      <View style={plan.divider}/>
      <View style={plan.metric}><Icon name="robot-outline" size={18} color={colors.cyan}/><Text style={plan.metricValue}>{data.ai===null?"Standard":data.ai}</Text><Text style={plan.sub}>AI credits left</Text></View>
     </View>
     <Text style={plan.reset}>AI credits reset at midnight WAT.</Text>
     {data.sales&&!pending&&(data.level==="Basic"||data.level==="Trial")&&<Button disabled={busy} solid label={amount(data.price)+" · "+data.months+" months"} onPress={()=>Alert.alert("One-time payment","Continue to KoraPay for "+amount(data.price)+"? No automatic renewal.",[{text:"Cancel"},{text:"Continue",onPress:()=>void pay()}])}/>}
     {data.payments.length>0&&<><Text style={plan.label}>PAYMENT HISTORY</Text><View style={plan.history}>
      {data.payments.map((item,index)=><View key={item.ref} style={[plan.transaction,index>0&&plan.transactionDivider]}>
       <View style={plan.transactionTop}><View style={{flex:1}}><Text style={plan.rowTitle}>{amount(item.amount)}</Text><Text style={{...type.small,color:item.status==="pending"?colors.warning:colors.muted}}>{item.status==="pending"?"Awaiting confirmation":item.status}</Text></View>
        {item.status==="pending"&&<Pressable disabled={busy} onPress={()=>void pay(item.ref)} accessibilityRole="button" style={plan.action}><Text style={plan.actionText}>Check status</Text></Pressable>}
       </View>
       <Pressable accessibilityRole="button" accessibilityState={{expanded:reference===item.ref}} onPress={()=>setReference(reference===item.ref?undefined:item.ref)} style={{flexDirection:"row",alignItems:"center",gap:5,minHeight:44}}><Text style={plan.actionText}>{reference===item.ref?"Hide reference":"Transaction details"}</Text><Icon name={reference===item.ref?"chevron-up":"chevron-down"} color={colors.muted} size={16}/></Pressable>
       {reference===item.ref&&<Text selectable style={plan.reference}>{item.ref}</Text>}
      </View>)}
     </View>{pending&&<Text style={plan.reset}>Check a pending payment before paying again.</Text>}</>}
     </>:<View style={plan.hero}><Text style={plan.rowTitle}>Plan temporarily unavailable</Text><Text style={plan.sub}>Reconnect and tap refresh to view your access and credits.</Text></View>}
     {!!note&&<Text accessibilityLiveRegion="polite" style={plan.sub}>{note}</Text>}
    </ScrollView>
   </SafeAreaView>
  </Modal>
 </>

}

const plan=StyleSheet.create({
 screen:{flex:1,backgroundColor:colors.bg},header:{flexDirection:"row",alignItems:"center",paddingHorizontal:16,paddingVertical:8,gap:12,borderBottomWidth:1,borderBottomColor:colors.line},headerTitle:{...type.section,color:colors.ink,flex:1},back:{width:44,height:44,borderRadius:15,alignItems:"center",justifyContent:"center",backgroundColor:colors.panel},
 content:{padding:18,gap:14,paddingBottom:32},row:{...surface.card,minHeight:68,padding:12,flexDirection:"row",alignItems:"center",gap:12},compact:{minHeight:56,padding:8},rowText:{flex:1,minWidth:0},rowTitle:{...type.body,fontWeight:"800",color:colors.ink},sub:{...type.small,color:colors.muted},icon:{height:42,width:42,borderRadius:14,backgroundColor:colors.cyanDim,alignItems:"center",justifyContent:"center"},pressed:{opacity:.72},badge:{flexDirection:"row",alignItems:"center",gap:5,alignSelf:"flex-start",minHeight:44,paddingHorizontal:11,borderRadius:99,backgroundColor:colors.cyanDim},badgeText:{...type.small,color:colors.cyan,fontWeight:"800",flexShrink:1},
 hero:{...surface.highlight,padding:16,gap:10},heroTop:{flexDirection:"row",alignItems:"center",gap:12},eyebrow:{...type.small,fontWeight:"800",letterSpacing:1.2,color:colors.cyan},heroTitle:{...type.section,color:colors.ink},label:{...type.small,fontWeight:"800",color:colors.muted,letterSpacing:1.2,marginTop:6},usage:{...surface.card,flexDirection:"row",paddingVertical:15},metric:{flex:1,paddingHorizontal:16,gap:4},metricValue:{fontSize:23,fontWeight:"800",color:colors.ink},divider:{width:1,backgroundColor:colors.line},reset:{...type.small,color:colors.muted},
 history:{...surface.card,overflow:"hidden"},transaction:{paddingHorizontal:14,paddingTop:12},transactionDivider:{borderTopWidth:1,borderTopColor:colors.line},transactionTop:{flexDirection:"row",alignItems:"center",gap:10},action:{minHeight:44,borderRadius:12,backgroundColor:colors.cyanDim,paddingHorizontal:10,justifyContent:"center"},actionText:{...type.small,fontWeight:"700",color:colors.cyan},reference:{...type.small,color:colors.muted,paddingBottom:12}
})

export function ManagedVisit({client,listing,children,onOpenBooking}:{onOpenBooking:(id:string)=>void;client:SchoolGateway;listing:string;children:React.ReactNode}){
 const [enabled,set]=useState<boolean>()
 const [failed,retry]=useState(0)
 const [inbox,update]=useState<Inbox>()
 const [message,draft]=useState("")
 const [note,say]=useState("")
 const [busy,wait]=useState(false)
 async function run(op="visits",body:Record<string,unknown>={}){
  wait(true);say("")
  try{
   if(op!=="visits")await client.request("plus",{op,...body})
   const result=await client.request("plus",{op:"visits"}) as Inbox
   if(!Array.isArray(result.visits)||!Array.isArray(result.messages))throw Error()
   update(result)
   if(op==="message")draft("")
  }catch{say("Couldn’t refresh your enquiry. Try again.")}
  finally{wait(false)}
 }
 useEffect(()=>{
   let active=true
   void client.request("plus",{op:"access"}).then(raw=>{
     if(!active)return
     const live=(raw as Access)?.rentals===true
     set(live)
     if(live)void run()
   }).catch(()=>{if(active)say("Couldn’t check rental availability. Please reconnect.")})
   return ()=>{active=false}
 },[client,listing,failed])
 if(enabled===undefined)return <View style={panel}><Text style={copy}>{note||"Checking rental options…"}</Text>{!!note&&<Button label="Retry" onPress={()=>{say("");retry(n=>n+1)}}/>}</View>
 if(enabled===false)return <>{children}</>
 const row=inbox?.visits.find(v=>v.listing===listing)
 const step=(next:string)=>void run("step",{visit:row?.id,next,price:row?.quoted_ngn})
 return <View style={panel}>
  <Text style={heading}>Check availability</Text>
  <Text style={copy}>Tobix talks to the agent. Availability alone does not reserve your room. Never pay through chat.</Text>
  {inbox&&!row&&<>
   <Text style={copy}>Who will inspect the property?</Text>
   {["student","representative","video"].map((mode,i)=><Button key={mode} disabled={busy} label={["I’ll attend","My representative","Tobix video inspection"][i]} onPress={()=>void run("visit",{listing,mode})}/>)}
  </>}
  {row&&<>
   <Text style={heading}>{row.status==="held"?(Date.parse(row.hold_until)>Date.now()?"Held until "+new Date(row.hold_until).toLocaleString():"Hold expired"):row.status}</Text>
   {row.bookingId?<Button label="Review charges and payment" onPress={()=>onOpenBooking(row.bookingId!)}/>:row.request?<Text style={copy}>Staff review · {row.request}</Text>:row.status==="held"&&Date.parse(row.hold_until)>Date.now()&&<Button label="Request rental approval" disabled={busy} onPress={()=>void run("request-code",{visit:row.id,price:row.quoted_ngn})}/>}
   <Text style={copy}>{({enquiry:"Send your availability request below.",checking:"Tobix is checking with the agent. No room has been reserved.",available:"Ready to rent within 48 hours? Arrange an inspection.",inspection:"Agree on an inspection time with Tobix in this chat.",inspected:"Review the inspection notes and yearly rent before approving.",approved:"Wait for Tobix to confirm an exclusive hold.",held:"Staff approval is required before payment."} as Record<string,string>)[row.status]}</Text>
   {!!row.inspection_note&&<Text style={copy}>Annual rent before fees · {row.inspection_note} · {amount(row.quoted_ngn)}</Text>}
   {inbox?.messages.filter(m=>m.visit===row.id).map((m,i)=><Text key={i} style={copy}>{m.staff?"Tobix":"You"} · {m.message}</Text>)}
   <TextInput accessibilityLabel="Message Tobix" placeholder="Ask about this hostel" placeholderTextColor={colors.muted} value={message} onChangeText={draft} maxLength={1200} style={{...surface.input,padding:12,color:colors.ink}}/>
   <Button label="Send message" disabled={busy||!message.trim()} onPress={()=>void run("message",{visit:row.id,message})}/>
   {row.status==="enquiry"&&<Button label="Ask Tobix to check availability" disabled={busy} onPress={()=>step("checking")}/>}
   {row.status==="available"&&<Button label="Proceed with rental" disabled={busy} onPress={()=>Alert.alert("Ready within 48 hours?","Tobix can now arrange your inspection. This does not reserve the room.",[{text:"Later"},{text:"Yes",onPress:()=>step("inspection")}])}/>}
   {row.status==="inspected"&&<Button label={"Approve inspection and "+amount(row.quoted_ngn)} disabled={busy} onPress={()=>step("approved")}/>}
  </>}
  {!!note&&<Text style={copy}>{note}</Text>}
  {enabled&&<Button label="Refresh enquiry" disabled={busy} onPress={()=>void run()}/>}
 </View>
}
