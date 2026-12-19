import {useEffect,useRef,useState} from "react"
import {Animated,StyleSheet,Text,View} from "react-native"
import {useReduceMotion} from "../campus/screen-motion"
import {colors,surface,type} from "../theme"
import {studyTap} from "./haptics"

export function Count({value}:{value:number}){
 const reduce=useReduceMotion()
 const [shown,setShown]=useState(value)
 useEffect(()=>{
   if(reduce){setShown(value);return}
   let n=0
   const timer=setInterval(()=>{
     n++
     setShown(Math.round(value*(1-(1-n/14)**3)))
     if(n>=14)clearInterval(timer)
   },30)
   return()=>clearInterval(timer)
 },[value,reduce])
 return <Text accessibilityLabel={String(value)}>{shown.toLocaleString("en-NG")}</Text>
}
export function Celebration({names}:{names:string[]}){
 const progress=useRef(new Animated.Value(0)).current
 const reduce=useReduceMotion()
 useEffect(()=>{studyTap()},[])
 useEffect(()=>{
   if(reduce)return
   const animation=Animated.timing(progress,{toValue:1,duration:1350,useNativeDriver:true})
   animation.start()
   return()=>animation.stop()
 },[reduce,progress])
 return <View style={{...surface.highlight,overflow:"hidden",padding:16,gap:4}}>
   <Text style={{...type.small,color:colors.cyan}}>Achievement unlocked</Text>
   <Text accessibilityLiveRegion="polite" style={{...type.section,color:colors.ink}}>{names.join(" · ")}</Text>
   {!reduce&&<View pointerEvents="none" style={StyleSheet.absoluteFill}>
     {Array.from({length:18},(_,i)=><Animated.View key={i} style={{position:"absolute",left:(i*5+5)+"%" as `${number}%`,width:4,height:9,
       backgroundColor:i%2?colors.cyan:colors.warning,opacity:progress.interpolate({inputRange:[0,.7,1],outputRange:[1,.85,0]}),
       transform:[{translateY:progress.interpolate({inputRange:[0,1],outputRange:[-10-20*(i%5),150]})},
         {rotate:progress.interpolate({inputRange:[0,1],outputRange:["0deg",i%2?"270deg":"-300deg"]})}]}}/>)}
   </View>}
 </View>
}
