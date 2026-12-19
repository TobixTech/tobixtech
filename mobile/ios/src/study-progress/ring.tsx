import { StyleSheet, Text, View } from "react-native"
import Svg, { Circle } from "react-native-svg"
import { colors } from "../theme"

export function ProgressRing({value,total,size=76,label,caption}:{value:number;total:number;size?:number;label:string;caption?:string}) {
  const fraction=total>0?Math.max(0,Math.min(1,value/total)):0
  const radius=(size-8)/2
  const circumference=2*Math.PI*radius
  return <View style={[styles.frame,{width:size,height:size}]} accessible accessibilityRole="progressbar"
    accessibilityLabel={label} accessibilityValue={{min:0,max:Math.max(1,total),now:Math.min(value,total)}}>
    <Svg width={size} height={size} accessibilityElementsHidden>
      <Circle cx={size/2} cy={size/2} r={radius} stroke={colors.line} strokeWidth={5} fill="none"/>
      {fraction>0&&<Circle cx={size/2} cy={size/2} r={radius} stroke={colors.cyan} strokeWidth={5} fill="none"
        strokeDasharray={circumference} strokeDashoffset={circumference*(1-fraction)} strokeLinecap="round" rotation={-90} origin={size/2}/>}
    </Svg>
    {caption&&<View style={styles.center}><Text style={styles.value}>{caption}</Text></View>}
  </View>
}
const styles=StyleSheet.create({
  frame:{position:"relative",flexShrink:0},center:{...StyleSheet.absoluteFill,alignItems:"center",justifyContent:"center"},
  value:{color:colors.ink,fontSize:16,fontWeight:"900"},
})
