import {useEffect,useRef} from "react"
import {useReduceMotion} from "../campus/screen-motion"
import { Animated,StyleSheet, Text, View } from "react-native"
import { colors, surface, type } from "../theme"

export function StudySkeleton({label,rows=2}:{label:string;rows?:number}){
  const reduce=useReduceMotion(),opacity=useRef(new Animated.Value(1)).current
  useEffect(()=>{
    if(reduce){opacity.setValue(1);return}
    const pulse=(toValue:number)=>Animated.timing(opacity,{toValue,duration:680,useNativeDriver:true,isInteraction:false})
    const loop=Animated.loop(Animated.sequence([pulse(.52),pulse(1)]))
    loop.start()
    return()=>loop.stop()
  },[reduce,opacity])
  return <View accessibilityRole="progressbar" accessibilityLabel={label} style={s.container}>
    <Text style={s.label}>{label}</Text>
    <Animated.View style={{opacity,gap:8}}>{Array.from({length:rows},(_,index)=><View key={index} style={s.card} importantForAccessibility="no-hide-descendants">
      <View style={s.mark}/><View style={s.lines}><View style={s.line}/><View style={[s.line,s.short]}/></View>
    </View>)}</Animated.View>
  </View>
}
const s=StyleSheet.create({
  container:{gap:8},label:{...type.small,color:colors.muted},
  card:{...surface.card,flexDirection:"row",alignItems:"center",gap:12,padding:13},
  mark:{height:38,width:38,borderRadius:13,backgroundColor:colors.panelUp},
  lines:{flex:1,gap:8},line:{height:9,width:"82%",borderRadius:8,backgroundColor:colors.panelUp},short:{width:"53%"},
})
