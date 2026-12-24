import {ActivityIndicator,Pressable,StyleSheet,Text,View} from "react-native"
import {SafeAreaView} from "react-native-safe-area-context"
import {CampusDock,CampusHeader,CampusPage} from "./dashboard"
import {startupTabs,type StartupPhase} from "./startup-model"
import {StudySkeleton} from "../study-progress/skeleton"
import {Button,Icon} from "../ui"
import {colors,surface,type} from "../theme"

type Props={phase:StartupPhase;sharedCbt?:boolean;hasCbt?:boolean;hasGuides?:boolean;onCbt?:()=>void;onGuides?:()=>void;onRetry?:()=>void;onSignIn?:()=>void}
export function CampusStartupShell({phase,sharedCbt=false,hasCbt=false,hasGuides=false,onCbt,onGuides,onRetry,onSignIn}:Props){
 const loading=phase==="loading"
 const cbt=hasCbt&&!!onCbt, guides=hasGuides&&!!onGuides
 const status=loading?(sharedCbt?"Opening shared CBT…":"Connecting…"):phase==="offline"?"Offline mode":"Connection interrupted"
 return <SafeAreaView style={s.safe}>
   <CampusHeader/>
   <CampusPage>
     <View style={s.heading}>
       <Text style={s.eyebrow}>TODAY</Text>
       {loading?<View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.greetingSkeleton}/>:<Text accessibilityRole="header" style={s.title}>Your study space</Text>}
     </View>
     <View style={s.status} accessible accessibilityLiveRegion="polite">
       {loading?<ActivityIndicator color={colors.cyan} size="small"/>:<Icon name={phase==="offline"?"cloud-off-outline":"cloud-outline"} color={colors.cyan} size={20}/>}
       <View style={s.text}><Text style={s.statusTitle}>{status}</Text>
         <Text style={s.caption}>{loading?"Getting your dashboard ready.":phase==="offline"?"Study with your saved content. Online tools will return when you reconnect.":"Your connection is taking longer than expected. Try again or use saved content."}</Text>
       </View>
     </View>
     {loading?<>
       <Text accessibilityRole="header" style={s.section}>Quick access</Text>
       <View style={s.grid} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{[0,1,2,3,4,5].map(i=><View key={i} style={s.tile}><View style={s.iconSkeleton}/><View style={s.labelSkeleton}/></View>)}</View>
       <Text accessibilityRole="header" style={s.section}>Continue learning</Text>
       <View style={s.hero} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><View style={s.shortLine}/><View style={s.longLine}/><View style={s.longLine}/><View style={s.buttonSkeleton}/></View>
       <StudySkeleton label="Getting your study activity ready…" rows={2}/>
     </>:<>
       <Text accessibilityRole="header" style={s.section}>Available on this device</Text>
       <View style={s.group}>
         <SavedRow icon="clipboard-text-outline" title="Offline CBT" subtitle={cbt?"Practise your downloaded questions":"No saved CBT available"} action={cbt?onCbt:undefined}/>
         <View style={s.divider}/>
         <SavedRow icon="book-open-variant" title="Downloaded guides" subtitle={guides?"Keep reading without data":"No downloaded guides available"} action={guides?onGuides:undefined}/>
       </View>
       <View style={s.hero}><Text accessibilityRole="header" style={s.section}>Back online</Text><Text style={s.caption}>Reconnect to load your account details, campus tools and new study material.</Text>
         {onRetry&&<Button solid label="Reconnect" onPress={onRetry}/>}
         {onSignIn&&<Button label="Go to sign-in" onPress={onSignIn}/>}
       </View>
     </>}
   </CampusPage>
   <CampusDock view="home" enabledTabs={startupTabs(phase,cbt,guides)} onNavigate={view=>{if(loading)return;if(view==="cbt"&&cbt)onCbt?.();else if(view==="study"&&guides)onGuides?.();else if(view==="profile")onSignIn?.()}}/>
 </SafeAreaView>
}
function SavedRow({icon,title,subtitle,action}:{icon:"clipboard-text-outline"|"book-open-variant";title:string;subtitle:string;action?:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled:!action}} disabled={!action} onPress={action} style={({pressed})=>[s.row,pressed&&{opacity:.7},!action&&{opacity:.58}]}>
   <View style={s.savedIcon}><Icon name={icon} color={colors.cyan} size={22}/></View><View style={s.text}><Text style={s.statusTitle}>{title}</Text><Text style={s.caption}>{subtitle}</Text></View>{action&&<Icon name="chevron-right" color={colors.muted} size={20}/>}
 </Pressable>
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:colors.bg},heading:{gap:8},eyebrow:{color:colors.cyan,fontSize:10,letterSpacing:1.6,fontWeight:"900"},title:{...type.screen,color:colors.ink},
 greetingSkeleton:{width:"72%",height:30,borderRadius:9,backgroundColor:colors.panelUp},
 status:{flexDirection:"row",alignItems:"center",gap:10,padding:12,...surface.card},text:{flex:1,minWidth:0,gap:4},statusTitle:{...type.cardTitle,color:colors.ink},caption:{...type.small,color:colors.muted},
 section:{...type.section,color:colors.ink},grid:{flexDirection:"row",flexWrap:"wrap",gap:8},tile:{flexBasis:"31%",minHeight:82,alignItems:"center",justifyContent:"center",gap:8,...surface.card},iconSkeleton:{width:34,height:34,borderRadius:12,backgroundColor:colors.panelUp},labelSkeleton:{height:9,width:"63%",borderRadius:5,backgroundColor:colors.panelUp},
 hero:{...surface.highlight,padding:13,gap:10},shortLine:{width:"40%",height:10,borderRadius:5,backgroundColor:colors.panelUp},longLine:{width:"84%",height:13,borderRadius:6,backgroundColor:colors.panelUp},buttonSkeleton:{height:45,borderRadius:24,backgroundColor:colors.panelUp,marginTop:6},
 group:{...surface.card,overflow:"hidden"},row:{flexDirection:"row",gap:11,minHeight:65,padding:12,alignItems:"center"},savedIcon:{width:40,height:40,borderRadius:13,backgroundColor:colors.cyanDim,alignItems:"center",justifyContent:"center"},divider:{height:StyleSheet.hairlineWidth,backgroundColor:colors.line}
})
