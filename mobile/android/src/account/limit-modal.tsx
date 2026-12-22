import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from "react"
import {ActivityIndicator,Modal,Pressable,ScrollView,StyleSheet,Text,View} from "react-native"
import {colors,surface,type} from "../theme"
import {Icon,Button} from "../ui"
import type {SchoolGateway} from "../official/gateway"
import {SemesterPass} from "./pass"
import {limitPresentation,type LimitKind,type LimitPresentation} from "./limit-model"
type Intent={kind:LimitKind;confirmed?:boolean;download?:()=>void}
const LimitContext=createContext<((intent:Intent)=>void)|undefined>(undefined)
export const usePlanLimit=()=>useContext(LimitContext)
export function PlanLimitProvider({client,children}:{client?:SchoolGateway;children:ReactNode}){
 const [intent,setIntent]=useState<Intent>()
 const [copy,setCopy]=useState<LimitPresentation>()
 const [openPlan,setOpenPlan]=useState(false)
 const generation=useRef(0)
 const open=useCallback((next:Intent)=>{
  const id=++generation.current
  setIntent(next);setCopy(undefined)
  if(!client){setCopy(limitPresentation(next.kind,null,next.confirmed));return}
  void client.request("plus",{op:"access"}).then(value=>{
   if(id===generation.current)setCopy(limitPresentation(next.kind,value,next.confirmed))
  }).catch(()=>{if(id===generation.current)setCopy(limitPresentation(next.kind,null,next.confirmed))})
 },[client])
 const close=useCallback(()=>{++generation.current;setIntent(undefined);setCopy(undefined)},[])
 useEffect(()=>()=>{++generation.current},[])
 return <LimitContext.Provider value={open}>
  {children}
  <Modal visible={!!intent} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
   <View style={s.overlay}>
    <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill}/>
    <View accessibilityViewIsModal style={s.sheet}>
     <ScrollView bounces={false} contentContainerStyle={s.body}>
      <View style={s.row}><View style={s.icon}><Icon name={copy?.icon??"star-circle-outline"} color={colors.cyan} size={26}/></View><Text style={s.kicker}>YOUR STUDY ACCESS</Text><Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={s.close}><Icon name="close" size={22} color={colors.ink}/></Pressable></View>
      {copy?<><Text accessibilityRole="header" style={s.title}>{copy.title}</Text><Text style={s.description}>{copy.description}</Text>
       {!!copy.cta&&!!client&&<Button solid label={copy.cta} onPress={()=>{close();setOpenPlan(true)}}/>}
       {intent?.download&&<Button label="Download full guide free" onPress={()=>{const download=intent.download;close();download?.()}}/>}
       <Button label="Not now" onPress={close}/>
      </>:<><ActivityIndicator color={colors.cyan}/><Text style={s.description}>Checking your current plan…</Text><Button label="Close" onPress={close}/></>}
     </ScrollView>
    </View>
   </View>
  </Modal>
  {client&&openPlan&&<SemesterPass client={client} openedFromLimit onDismiss={()=>setOpenPlan(false)}/>}
 </LimitContext.Provider>
}
const s=StyleSheet.create({
 overlay:{flex:1,justifyContent:"center",alignItems:"center",padding:22,backgroundColor:"rgba(0,0,0,0.62)"},
 sheet:{...surface.card,width:"100%",maxWidth:420,maxHeight:"82%",overflow:"hidden"},
 body:{padding:20,gap:13},row:{flexDirection:"row",alignItems:"center",gap:10},icon:{width:48,height:48,borderRadius:16,alignItems:"center",justifyContent:"center",backgroundColor:colors.cyanDim},
 kicker:{...type.small,color:colors.cyan,letterSpacing:1.1,fontWeight:"800",flex:1},close:{width:44,height:44,alignItems:"center",justifyContent:"center"},
 title:{fontSize:23,lineHeight:29,fontWeight:"900",color:colors.ink},description:{...type.body,color:colors.muted,marginBottom:3}
})
