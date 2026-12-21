import {useState,useEffect,useCallback} from "react"
import {AppState,Pressable,Linking,Text,View,Alert,TextInput} from "react-native"
import {colors,surface,type} from "../theme"
import {Button} from "../ui"
import type {SchoolGateway} from "../official/gateway"

type Access={trialDays?:number;level:string;sets:number|null;price:number;months:number;sales:boolean;ai:number|null;expires:string|null;rentals:boolean;payments:{ref:string;status:string;amount:number}[]}
type Visit={id:string;listing:string;status:string;inspection_note:string;quoted_ngn:number;hold_until:string;request?:string;bookingId?:string}
type Inbox={visits:Visit[];messages:Array<{staff:boolean;message:string;visit:string}>}
const copy={...type.body,color:colors.muted}
const heading={...type.section,color:colors.ink}
const panel={...surface.highlight,padding:16,gap:12}
const amount=(v:number)=>"₦"+v.toLocaleString("en-NG")
export function SemesterPass({client,compact=false,home,services}:{client:SchoolGateway;compact?:boolean;home?:()=>void;services?:string}){
 const [value,set]=useState<Access>()
 const [busy,wait]=useState(false)
 const [open,show]=useState(false)
 const [note,say]=useState("")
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
 if(!value)return home?<View style={panel}><Text style={heading}>Your UniBix pass</Text><Button label="Check plan and credits" onPress={home}/></View>:null
 const data=value
 const title=data.level==="Preview"?"Plus · Free preview":data.level==="Trial"?"Plus · "+(data.trialDays?data.trialDays+"-day ":"")+"trial":data.level
 const expiry=data.expires?new Date(data.expires).toLocaleDateString("en-GB",{timeZone:"Africa/Lagos",day:"numeric",month:"short",year:"numeric"}):""
 const pending=data.payments.some(x=>x.status==="pending")
 if(home)return <View style={{...panel,gap:8}}>
  <Text style={{...copy,fontWeight:"700",color:colors.cyan}}>YOUR PLAN</Text>
  <Text style={heading}>UniBix {title}</Text>
  <Text style={copy}>{expiry?"Active through "+expiry+" · No auto-renewal":data.sales?"Daily allowances reset at midnight WAT":"Full guides and open CBT practice. No payment required."}</Text>
  <Text style={{...copy,color:colors.ink}}>{data.sets===null?"Open CBT":data.sets+" CBT sets left"} · {data.ai===null?"Standard AI limits":data.ai+" AI credits left"}</Text>
  {pending&&<Text style={copy}>Unconfirmed checkout · Check status before paying again.</Text>}
  <Pressable accessibilityRole="button" style={{minHeight:44,justifyContent:"center"}} onPress={()=>show(!open)}><Text style={{...copy,color:colors.cyan,fontWeight:"700"}}>{open?"Hide details ↑":"What’s included? ↓"}</Text></Pressable>
  {open&&<>
    <Text style={copy}>Resume unfinished tests and review results without spending a new set. Saved guides stay on your phone.</Text>
    <Button label="My pass and payments" onPress={home}/>
  </>}
 </View>
 async function pay(ref?:string){
   if(busy)return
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
 return <View style={panel}>
  <Text style={heading}>UniBix {title}</Text>
  <Text style={copy}>{data.sets===null?"Complimentary academic access":data.sets+" new CBT sets left today · Resumes are free"}</Text>
  {!compact&&<>
   {pending&&<Text style={copy}>Checkout pending. Confirm the status before paying again.</Text>}
   <Button label={open?"Close pass":"Pass details and credits"} onPress={()=>show(!open)}/>
   {open&&<>
    {data.expires&&<Text style={copy}>Active until {new Date(data.expires).toLocaleDateString()}</Text>}
    <Text style={copy}>{data.ai===null?"Standard AI limits":data.ai+" AI credits left"} · Resets at midnight WAT</Text>
    {data.sales?<Button disabled={busy} solid label={amount(data.price)+" · "+data.months+" months"} onPress={()=>Alert.alert("One-time payment","Continue to KoraPay for "+amount(data.price)+"? No automatic renewal.",[{text:"Cancel"},{text:"Continue",onPress:()=>void pay()}])}/>:<Text style={copy}>No payment needed during the preview.</Text>}
    {data.payments.map(item=><View key={item.ref}>
     <Text selectable style={copy}>{amount(item.amount)} · {item.status} · {item.ref}</Text>
     {item.status==="pending"&&<Button disabled={busy} label="Check payment" onPress={()=>void pay(item.ref)}/>}
    </View>)}
    <Button label="Refresh pass" disabled={busy} onPress={()=>void load().catch(()=>say("Try again later."))}/>
    {!!note&&<Text accessibilityLiveRegion="polite" style={copy}>{note}</Text>}
   </>}
  </>}
 </View>
}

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
