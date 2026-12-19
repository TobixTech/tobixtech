import {type ComponentProps,type ReactNode,useEffect,useRef,useState} from "react"
import {Animated,Text,View} from "react-native"
import {CampusPressSurface,useReduceMotion} from "../campus/screen-motion"
import {colors,type,surface,light} from "../theme"
import {Icon} from "../ui"
import {studyTap} from "../study-progress/haptics"

export function Disclosure({title,label,icon,children,selected,onSelect,tint=colors.cyan,grouped=false}:{
 title:string;label:string;icon:ComponentProps<typeof Icon>["name"];children:ReactNode
 selected?:boolean;onSelect?:()=>void;tint?:string;grouped?:boolean
}){
 const [expanded,set]=useState(false)
 const open=selected??expanded
 const reduced=useReduceMotion()
 const value=useRef(new Animated.Value(0)).current
 useEffect(()=>{
   const toValue=open?1:0
   if(reduced){value.setValue(toValue);return}
   const motion=Animated.spring(value,{toValue,damping:23,stiffness:280,useNativeDriver:true})
   motion.start()
   return()=>motion.stop()
 },[open,reduced,value])
 const accent=light?colors.cyan:tint
 return <View style={grouped?{borderTopColor:colors.line,borderTopWidth:.5}:surface.card}>
  <CampusPressSurface reduced={reduced} accessibilityRole="button" accessibilityState={{expanded:open}}
    onPress={()=>{studyTap();onSelect?onSelect():set(!open)}}
    buttonStyle={{minHeight:68,flexDirection:"row",gap:12,alignItems:"center",paddingHorizontal:14,paddingVertical:12}}>
    <View style={{width:38,height:38,alignItems:"center",justifyContent:"center",borderRadius:14,backgroundColor:accent+"1C"}}><Icon name={icon} size={21} color={accent}/></View>
    <View style={{flex:1,gap:2}}><Text style={{...type.button,color:colors.ink}}>{title}</Text>
      <Text style={{...type.small,color:colors.muted}}>{label}</Text></View>
    <Animated.View style={{transform:[{rotate:value.interpolate({inputRange:[0,1],outputRange:["0deg","90deg"]})}]}}><Icon name="chevron-right" size={21} color={open?accent:colors.muted}/></Animated.View>
  </CampusPressSurface>
  {open&&<Animated.View style={{gap:12,paddingHorizontal:14,paddingBottom:16,opacity:value.interpolate({inputRange:[0,1],outputRange:[.45,1]}),transform:[{translateY:value.interpolate({inputRange:[0,1],outputRange:[-5,0]})}]}}>{children}</Animated.View>}
 </View>
}
