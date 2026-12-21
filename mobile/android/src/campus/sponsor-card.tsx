import type {SchoolGateway} from "../official/gateway"
import { useEffect,useState } from "react"
import { Linking, Pressable, StyleSheet, Text, View } from "react-native"
import { colors } from "../theme"
import { parseCampusSponsor,type CampusSponsor } from "./sponsor-model"
export function CampusSponsorCard({gateway}:{gateway:SchoolGateway}){
 const [ad,setAd]=useState<CampusSponsor>()
 useEffect(()=>{
  const ctrl=new AbortController(), timeout=setTimeout(()=>ctrl.abort(),5000)
  setAd(undefined)
  void gateway.request("plus",{op:"summary"},ctrl.signal).then(raw=>{
    if((raw as {level?:string})?.level!=="Basic")return undefined
    return fetch("https://tobixfuoye.com.ng/api/ads/deliver?slot=home_inline&source=internal",{signal:ctrl.signal,headers:{Accept:"application/json"}})
   .then(async r=>r.ok?parseCampusSponsor(await r.json()):undefined)
  }).then(s=>{if(!ctrl.signal.aborted)setAd(s)}).catch(()=>{}).finally(()=>clearTimeout(timeout))
  return()=>{ctrl.abort();clearTimeout(timeout)}
 },[gateway])
 if(!ad)return null
 const {href}=ad
 return <View style={s.card}>
  <Text style={s.label}>SPONSORED · {ad.sponsor}</Text>
  <Text accessibilityRole="header" style={s.title}>{ad.title}</Text>
  {!!ad.subtitle&&<Text style={s.body}>{ad.subtitle}</Text>}
  {!!href&&<Pressable accessibilityRole="link" style={s.action} onPress={()=>void Linking.openURL(href).catch(()=>{})}><Text style={s.link}>{ad.cta}</Text></Pressable>}
 </View>
}
const s=StyleSheet.create({
 card:{gap:5,padding:14,backgroundColor:colors.panel,borderWidth:1,borderColor:colors.line,borderRadius:20},
 label:{color:colors.muted,fontWeight:"800",fontSize:10,letterSpacing:1},title:{color:colors.ink,fontWeight:"800",fontSize:16},
 body:{color:colors.muted,lineHeight:21},action:{alignSelf:"flex-start",justifyContent:"center",minHeight:44},link:{color:colors.cyan,fontWeight:"800"},
})
