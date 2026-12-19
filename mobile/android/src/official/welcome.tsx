import {Image,StyleSheet,Text,View} from "react-native"
import {colors} from "../theme"
import {Icon} from "../ui"
const mark=require("../../assets/unibix-notification.png")

export function CampusWelcome({restoring,sharedCbt}:{restoring:boolean;sharedCbt:boolean}){
 return <View style={s.hero}>
   <View style={s.brand}><View style={s.mark}><Image source={mark} accessible={false} style={s.glyph}/></View><Text style={s.brandName}>UniBix</Text></View>
   <View style={s.badge}><View style={s.dot}/><Text style={s.kicker}>FUOYE CAMPUS</Text></View>
   <Text accessibilityRole="header" style={s.heading}>{sharedCbt?"Open your shared CBT":"Your campus in one place."}</Text>
   <Text style={s.copy}>{sharedCbt?"This link will stay open while you reconnect or sign in.":"Practise CBT, read your guides and keep up with campus."}</Text>
   {restoring&&<View style={s.status} accessible accessibilityLiveRegion="polite" accessibilityLabel={sharedCbt?"Connecting to shared CBT":"Connecting to your campus"}>
      <Icon name={sharedCbt?"clipboard-text-outline":"cloud-outline"} color={colors.cyan} size={20}/>
      <Text style={s.statusText}>{sharedCbt?"Connecting to this CBT…":"Connecting to your campus…"}</Text>
    </View>}
 </View>
}
const s=StyleSheet.create({
 hero:{borderColor:"#1F3B47",borderWidth:1,borderRadius:32,backgroundColor:colors.panel,padding:24,gap:13},
 brand:{flexDirection:"row",gap:10,alignItems:"center",marginBottom:7},
 mark:{alignItems:"center",justifyContent:"center",height:46,width:46,borderRadius:16,backgroundColor:colors.cyanDim},
 glyph:{height:26,width:26,tintColor:colors.cyan},
 brandName:{color:colors.ink,fontWeight:"900",fontSize:28,letterSpacing:-0.8},
 badge:{alignSelf:"flex-start",flexDirection:"row",alignItems:"center",gap:7},
 dot:{width:7,height:7,borderRadius:8,backgroundColor:colors.cyan},
 kicker:{color:colors.cyan,fontWeight:"800",fontSize:11,letterSpacing:1.65},
 heading:{color:colors.ink,fontSize:35,fontWeight:"900",letterSpacing:-1.24,lineHeight:41},
 copy:{color:colors.muted,fontSize:15,lineHeight:23},
 status:{flexDirection:"row",alignItems:"center",gap:10,paddingTop:14,marginTop:2,borderTopWidth:1,borderColor:"#274752"},
 statusText:{flex:1,fontSize:14,color:colors.ink,fontWeight:"700"},
})
