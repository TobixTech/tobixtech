import type {ReactNode} from "react"
import {View,Text,TextInput} from "react-native"
import {colors,type} from "../theme"
import {Button} from "../ui"
import {studyTap} from "../study-progress/haptics"
export function Action({label,onPress,solid,disabled}:{label:string;onPress:()=>void;solid?:boolean;disabled?:boolean}){
 if(["Block or report","End partnership","Back to Campus"].includes(label))return <Pressable accessibilityRole="button" disabled={disabled} onPress={()=>{studyTap();onPress()}} style={{minHeight:44,justifyContent:"center",alignSelf:label==="Back to Campus"?"flex-start":"center"}}><Text style={{...type.small,color:colors.muted}}>{label==="Back to Campus"?"←  ":""}{label}</Text></Pressable>
 return <Button label={label} onPress={()=>{studyTap();onPress()}} solid={solid} disabled={disabled}
   style={{minHeight:44,maxWidth:"100%",borderRadius:15,paddingHorizontal:13,paddingVertical:8}}/>
}
export function Box({children,row,hero,card}:{children:ReactNode;row?:boolean;hero?:boolean;card?:boolean}){
 return <View style={[{gap:12},row&&{flexDirection:"row",flexWrap:"wrap",gap:8},(hero||card)&&{padding:16,borderRadius:22,borderColor:hero?colors.cyan+"55":colors.line,borderWidth:1,backgroundColor:hero?colors.cyanDim:colors.panel}]}>{children}</View>
}
export function Line({children,title,tag,alert,muted}:{children:ReactNode;title?:boolean;tag?:boolean;alert?:boolean;muted?:boolean}){
 return <Text accessibilityLiveRegion={alert?"polite":"none"} accessibilityRole={title?"header":undefined} style={[title?type.section:tag?{...type.small,fontWeight:"800",letterSpacing:1}:muted?type.small:type.body,{color:tag?colors.cyan:alert?colors.warning:muted?colors.muted:colors.ink}]}>{children}</Text>
}
export function Field({label,hint,value,update}:{label:string;hint:string;value:string;update:(v:string)=>void}){
 return <View style={{gap:6}}><Line>{label}</Line><TextInput accessibilityLabel={label} placeholder={hint} value={value} onChangeText={update} placeholderTextColor={colors.muted} style={{...type.body,color:colors.ink,backgroundColor:colors.bg,borderRadius:14,minHeight:56,fontSize:17,padding:14,borderColor:colors.line,borderWidth:1}}/></View>
}
export function PartnerIdentity({name,score,detail}:{name:string;score:number;detail:string}){
 return <View style={{flexDirection:"row",alignItems:"center",gap:12}}>
  <View style={{width:50,height:50,borderRadius:25,alignItems:"center",justifyContent:"center",backgroundColor:"#D1C5FF"}}>
   <Text style={{...type.section,color:"#1D163B"}}>{name.slice(0,1).toUpperCase()}</Text>
  </View>
  <View style={{flex:1,gap:3}}>
   <Text style={{...type.section,color:colors.ink}}>{name}</Text>
   <Text style={{...type.small,color:colors.muted}}>{detail}</Text>
  </View>
  <View style={{gap:6,alignItems:"flex-end"}}>
   <Text style={{fontSize:17,fontWeight:"800",color:colors.cyan}}>{score}%</Text>
   <View style={{height:5,width:54,borderRadius:4,backgroundColor:colors.line}}>
    <View style={{height:5,width:(score+"%") as `${number}%`,borderRadius:4,backgroundColor:colors.cyan}}/>
   </View>
  </View>
 </View>
}

import {Pressable} from "react-native"
import {Icon} from "../ui"
import {CampusScreenMotion,CampusPressSurface,useReduceMotion} from "../campus/screen-motion"
export function Flow({scene,children}:{scene:string;children:ReactNode}){
 return <CampusScreenMotion scene={scene} style={{gap:12}}>{children}</CampusScreenMotion>
}
export function Masthead({summary,refresh,busy}:{summary:string;refresh?:()=>void;busy:boolean}){
 return <View style={{position:"relative",borderRadius:24,padding:19,minHeight:145,overflow:"hidden",borderWidth:1,borderColor:"#276571",backgroundColor:"#0C293E",gap:7}}>
   <View pointerEvents="none" style={{position:"absolute",bottom:-20,right:-23,width:146,height:146,justifyContent:"center",alignItems:"center"}}>
    {[146,118,90].map(n=><View key={n} style={{position:"absolute",width:n,height:n,borderRadius:n/2,borderColor:"#91FFF73D",borderWidth:1,backgroundColor:"#209B991A"}}/>)}
    <View style={{transform:[{rotate:"-30deg"}]}}>
     <View style={{width:55,height:34,borderRadius:20,borderWidth:8,borderColor:"#86FDEF",marginRight:36}}/>
     <View style={{position:"absolute",left:36,width:55,height:34,borderRadius:20,borderWidth:8,borderColor:"#C5ACFF"}}/>
    </View>
    <View style={{position:"absolute",left:25,top:23}}><Icon name="star-four-points" size={16} color="#FFDA94"/></View>
   </View>
   <Text style={{fontSize:11,fontWeight:"800",letterSpacing:1.6,color:"#8BF4F3",marginBottom:7}}>FUOYE  /  STUDY HUB</Text>
   <Text accessibilityRole="header" style={{fontSize:23,fontWeight:"900",letterSpacing:-.6,color:"#F5FAFF",marginRight:60}}>Study Partners</Text>
   <Text style={{...type.small,color:"#D5E7F0",marginRight:83}}>{summary}</Text>
   {refresh&&<Pressable accessibilityRole="button" accessibilityLabel="Refresh" disabled={busy} onPress={refresh} style={{position:"absolute",right:5,top:3,width:44,height:44,alignItems:"center",justifyContent:"center"}}><Icon name="refresh" color="#A5FAF2" size={20}/></Pressable>}
 </View>
}
const icons=["magnify","email-outline","account-multiple-outline","view-grid-outline","tune-variant"] as const
export function ChoiceBar({labels,counts,selected,choose}:{labels:string[];counts:number[];selected:number;choose:(n:number)=>void}){
 const reduced=useReduceMotion()
 return <View style={{flexDirection:"row",padding:4,borderRadius:20,borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel}}>
  {labels.map((label,i)=>{
   const tint=selected===i?colors.cyan:colors.muted
   return <CampusPressSurface key={label} reduced={reduced} accessibilityRole="tab" accessibilityLabel={label+(counts[i]?" "+counts[i]:"")} accessibilityState={{selected:selected===i}} onPress={()=>{studyTap();choose(i)}} style={{flex:1}}
    buttonStyle={{alignItems:"center",justifyContent:"center",paddingVertical:8,minHeight:44,gap:4,borderRadius:15,backgroundColor:selected===i?colors.cyanDim:"transparent"}}>
    {labels.length===5&&<Icon name={icons[i]} color={tint} size={21}/>}
    <Text style={{textAlign:"center",fontWeight:"700",color:tint,fontSize:labels.length===5?11:13}}>{labels.length===5?["Find","Invites","Pairs","Groups","Setup"][i]:label}</Text>
    {!!counts[i]&&<Text style={{position:"absolute",top:0,right:0,minWidth:16,borderRadius:12,backgroundColor:"#D5C5FF",color:"#141832",fontSize:10,textAlign:"center",fontWeight:"800"}}>{counts[i]}</Text>}
   </CampusPressSurface>
  })}
 </View>
}
export function Steps({step}:{step:number}){
 return <View style={{gap:8}}><Line tag>STEP {step+1} OF 3</Line><View style={{flexDirection:"row",gap:5}}>{[0,1,2].map(i=><View key={i} style={{height:4,flex:1,borderRadius:4,backgroundColor:i<=step?colors.cyan:colors.line}}/>)}</View></View>
}
export function Section({title,count}:{title:string;count:number}){
 return <View style={{flexDirection:"row",alignItems:"center",gap:8,marginTop:8}}>
  <Text style={{flex:1,...type.cardTitle,color:colors.ink}}>{title}</Text>
  <Text style={{paddingHorizontal:11,paddingVertical:3,borderRadius:15,backgroundColor:colors.cyanDim,color:colors.cyan,fontWeight:"800"}}>{count}</Text>
 </View>
}

import {ScrollView,AppState} from "react-native"
import {useRef,useEffect} from "react"
export const activeScreen=()=>AppState.currentState==="active"
export function Rail({children}:{children:ReactNode}){
 return <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:8,paddingVertical:4}}>{children}</ScrollView>
}
export function Bubble({mine,name,text}:{mine:boolean;name:string;text:string}){
 const color=mine?"#05202D":colors.ink
 return <View style={{alignSelf:mine?"flex-end":"flex-start",maxWidth:"88%",padding:14,borderRadius:18,borderBottomLeftRadius:mine?18:4,borderBottomRightRadius:mine?4:18,backgroundColor:mine?"#91F4F1":colors.panel,gap:5}}>
 <Text style={{...type.small,fontWeight:"800",color,opacity:.75}}>{name}</Text><Text style={{...type.body,color,lineHeight:23}}>{text}</Text></View>
}
export function Stream({children,size}:{children:ReactNode;size:string}){
 const ref=useRef<import("react").ComponentRef<typeof ScrollView>>(null)
 useEffect(()=>{const id=setTimeout(()=>ref.current?.scrollToEnd({animated:false}),60);return()=>clearTimeout(id)},[size])
 return <ScrollView nestedScrollEnabled ref={ref} style={{maxHeight:320,backgroundColor:colors.bg,borderRadius:20,borderWidth:1,borderColor:colors.line}} contentContainerStyle={{padding:12,gap:12}}>{children}</ScrollView>
}
export function Meter({used}:{used:number}){
 return <View style={{flexDirection:"row",gap:4}}>{Array.from({length:10},(_,i)=><View key={i} style={{height:6,flex:1,borderRadius:4,backgroundColor:i<used?colors.cyan:colors.line}}/>)}</View>
}
