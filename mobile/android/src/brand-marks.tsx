import { Image, StyleSheet, View } from "react-native"

const unibix = require("../assets/unibix-wordmark-dark.png")
const unibixIcon = require("../assets/unibix-launcher-mark.png")
const tobixFuoyeHeader = require("../assets/tobixfuoye-header.png")
const tobixFuoye = require("../assets/tobixfuoye-wordmark.png")

export function UnibixWordmark(){
  return <View accessible accessibilityLabel="Unibix" style={s.unibixPlate}>
    <Image accessible={false} source={unibix} resizeMode="cover" style={s.unibix} />
  </View>
}
export function UnibixMark(){
  return <Image accessible={false} source={unibixIcon} resizeMode="contain" style={s.icon} />
}
export function TobixFuoyeMark({compact=false,darkHeader=false}:{compact?:boolean;darkHeader?:boolean}){
  return <View accessible={darkHeader} accessibilityLabel={darkHeader?"TobixFuoye":undefined} style={[s.campusPlate,compact&&s.compact,darkHeader&&s.darkHeader]} pointerEvents="none">
    <Image accessible={false} source={darkHeader?tobixFuoyeHeader:tobixFuoye} resizeMode="contain" style={s.campus} />
  </View>
}
const s=StyleSheet.create({
  unibixPlate:{alignSelf:"flex-start",width:118,height:61,borderRadius:16,backgroundColor:"#030303",overflow:"hidden"},
  unibix:{width:"100%",height:"100%"},
  icon:{width:31,height:31},
  campusPlate:{alignItems:"center",justifyContent:"center",paddingHorizontal:4,width:76,height:42,backgroundColor:"white",borderRadius:12},
  compact:{width:63,height:34,borderRadius:10},
  darkHeader:{width:78,height:37,borderRadius:22,borderWidth:1,borderColor:"#29434D",backgroundColor:"#091923",paddingHorizontal:8},
  campus:{width:"100%",height:"100%"},
})
