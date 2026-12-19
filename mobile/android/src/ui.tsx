import type { ComponentProps } from "react"
import { MaterialCommunityIcons } from "@expo/vector-icons"
import { Pressable, Text, View, type StyleProp, type ViewStyle } from "react-native"
import { router } from "expo-router"
import { colors, radius, type } from "./theme"
import { TobixFuoyeMark, UnibixMark } from "./brand-marks"

export const Icon = MaterialCommunityIcons
export function Brand({back=false, title="TobixFuoye"}: {back?:boolean;title?:string}) {
  return <View style={{flexDirection:"row",alignItems:"center",gap:12,flex:1}}>
    {back ? <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace("/")} style={({pressed})=>({opacity:pressed?.72:1,width:44,height:44,borderRadius:15,backgroundColor:colors.panel,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:colors.line})}><Icon name="arrow-left" size={23} color={colors.ink}/></Pressable>
    : <TobixFuoyeMark compact/>}
    <View style={{flexShrink:1}}>
      <Text accessibilityRole="header" style={{...type.cardTitle,color:colors.ink}}>{title}</Text>
      <Text style={{fontWeight:"700",fontSize:10,color:colors.muted,letterSpacing:1.4}}>{back?"UNIBIX · FUOYE":"FUOYE CAMPUS · UNIBIX"}</Text>
    </View>
    {!back&&<UnibixMark/>}
  </View>
}

export function Button({label,onPress,icon,solid=false,disabled=false,style}:{
  label:string;onPress:()=>void;icon?:ComponentProps<typeof Icon>["name"];solid?:boolean;disabled?:boolean;style?:StyleProp<ViewStyle>
}) {
  let tint=solid?colors.darkInk:colors.ink
  return <Pressable disabled={disabled} accessibilityRole="button" accessibilityState={{disabled}} onPress={onPress} style={({pressed})=>[
    {minHeight:52,paddingHorizontal:15,paddingVertical:11,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:9,borderRadius:radius.pill,
      backgroundColor:solid?colors.cyan:colors.panel,borderWidth:1,borderColor:solid?colors.cyan:colors.line,opacity:disabled?.48:pressed?.76:1},
    style,
  ]}>{icon&&<Icon name={icon} size={20} color={tint}/>}<Text style={{color:tint,...type.button,flexShrink:1}}>{label}</Text></Pressable>
}
