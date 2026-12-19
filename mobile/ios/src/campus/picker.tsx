import { useEffect, useRef, useState, type ReactNode } from "react"
import { useSQLiteContext } from "expo-sqlite"
import { AccessibilityInfo, Animated, Modal, Pressable, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { readValue, writeValue } from "../local"
import { colors } from "../theme"
import { TobixFuoyeMark, UnibixWordmark } from "../brand-marks"
import { CampusWelcome } from "../official/welcome"
import { campuses, campusStorageKey, usableCampus, type Campus } from "./model"

const STEP=76
const accent="#88E6EF"
const wheelCampuses=[campuses[1],campuses[0],campuses[2]]
const startOffset={x:0,y:STEP}

export function CampusGate({children,sharedCbt=false}:{children:ReactNode;sharedCbt?:boolean}) {
  const db=useSQLiteContext()
  const [ready,setReady]=useState(false)
  const [current,setCurrent]=useState<Campus|null>(null)
  const [choice,setChoice]=useState<Campus|null>(null)
  const [saving,setSaving]=useState(false)
  const [warning,setWarning]=useState("")
  useEffect(()=>{
    let active = true
    readValue(db,campusStorageKey).then(v=>{if(active)setCurrent(usableCampus(v))})
      .catch(()=>{if(active)setWarning("Couldn’t restore the saved campus. You can choose it again.")})
      .finally(()=>{if(active)setReady(true)})
    return()=>{active=false}
  },[db])
  async function confirm(){
    if(!choice||!usableCampus(choice.id)||saving)return
    setWarning("")
    setSaving(true)
    try {
      await writeValue(db,campusStorageKey,choice.id)
      setCurrent(choice)
      setChoice(null)
    } catch {
      setWarning("Couldn’t save the campus. Please try again.")
    } finally {setSaving(false)}
  }
  if (!ready) return <SafeAreaView style={s.base}><View style={{paddingHorizontal:20,paddingTop:28}}><CampusWelcome restoring sharedCbt={sharedCbt}/></View></SafeAreaView>
  if (current) return <>{children}</>
  return <SafeAreaView style={s.base}>
    <View pointerEvents="none" style={s.orb}/>
    <View style={s.content}>
      <UnibixWordmark />
      <Text accessibilityRole="header" style={s.title}>Choose your campus</Text>
      <Text style={s.copy}>Pick your school. Unibix will open it for you next time.</Text>
      <CampusWheel onChoose={setChoice}/>
      {!!warning && !choice && <Text style={s.warning} accessibilityLiveRegion="polite">{warning}</Text>}
      <Pressable accessibilityRole="button" onPress={()=>setChoice(usableCampus("fuoye"))} style={s.primary}>
        <Text style={s.primaryText}>Continue to FUOYE</Text>
      </Pressable>
    </View>
    <Modal visible={!!choice} animationType="fade" transparent onRequestClose={()=>{if(!saving)setChoice(null)}}>
      <View style={s.scrim}>
        <View accessibilityViewIsModal style={s.modal}>
          <Text style={s.mark}>YOUR CAMPUS</Text>
          <Text accessibilityRole="header" style={s.modalTitle}>Welcome to {choice?.name}</Text>
          <Text style={s.copy}>Unibix will remember your school and open it next time.</Text>
          {!!warning && <Text style={s.warning} accessibilityLiveRegion="polite">{warning}</Text>}
          <Pressable accessibilityRole="button" accessibilityState={{disabled:saving}} disabled={saving} onPress={()=>void confirm()} style={s.primary}>
            <Text style={s.primaryText}>{saving?"Opening…":"Continue to FUOYE"}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={saving} onPress={()=>setChoice(null)} style={s.secondary}>
            <Text style={s.secondaryText}>Back to schools</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  </SafeAreaView>
}

function CampusWheel({onChoose}:{onChoose:(campus:Campus)=>void}) {
  const x=useRef(new Animated.Value(STEP)).current
  const [reduce,setReduce]=useState(true)
  useEffect(()=>{
    let active=true
    AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(active)setReduce(value)}).catch(()=>{})
    const sub=AccessibilityInfo.addEventListener("reduceMotionChanged",setReduce)
    return()=>{active=false;sub.remove()}
  },[])
  return <Animated.ScrollView
    accessibilityLabel="School picker"
    style={s.wheel}
    contentOffset={startOffset}
    removeClippedSubviews={false}
    contentContainerStyle={s.wheelInner}
    showsVerticalScrollIndicator={false}
    snapToInterval={reduce?undefined:STEP}
    decelerationRate={reduce?"normal":"fast"}
    onScroll={Animated.event([{nativeEvent:{contentOffset:{y:x}}}],{useNativeDriver:true})}
    scrollEventThrottle={16}>
    {wheelCampuses.map((c,i)=>{
      const range=[(i-1)*STEP,i*STEP,(i+1)*STEP]
      const scale=x.interpolate({inputRange:range,outputRange:[.91,1,.91],extrapolate:"clamp"})
      const opacity=x.interpolate({inputRange:range,outputRange:[.76,1,.76],extrapolate:"clamp"})
      const tilt=x.interpolate({inputRange:range,outputRange:["22deg","0deg","-22deg"],extrapolate:"clamp"})
      return <Animated.View key={c.id} style={[s.slot,!reduce&&{transform:[{perspective:850},{rotateX:tilt},{scale}],opacity}]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={c.available?c.name:`${c.name}, not available in this beta`}
          accessibilityState={{disabled:!c.available}}
          disabled={!c.available}
          onPress={()=>onChoose(c)}
          style={({pressed})=>[s.card,c.available&&s.live,pressed&&s.pressed]}>
          <View pointerEvents="none" style={s.glassReflect} />
          {c.id==="fuoye"?<TobixFuoyeMark compact/>:<View style={s.badge}><Text style={s.badgeText}>{c.initials}</Text></View>}
          <View style={s.details}><Text style={s.name}>{c.name}</Text><Text style={s.caption}>{c.label}</Text></View>
          <Text style={s.arrow}>{c.available?"›":"·"}</Text>
        </Pressable>
      </Animated.View>
    })}
  </Animated.ScrollView>
}

const s=StyleSheet.create({
  base:{flex:1,backgroundColor:"#081219",overflow:"hidden"},
  loading:{flex:1,backgroundColor:colors.bg,alignItems:"center",justifyContent:"center"},
  orb:{position:"absolute",top:-168,right:-170,width:404,height:404,borderRadius:202,backgroundColor:"rgba(88,191,209,.037)"},
  content:{flex:1,width:"100%",alignSelf:"center",maxWidth:520,paddingHorizontal:22,paddingTop:19,gap:10},
  mark:{color:accent,letterSpacing:5,fontSize:12,fontWeight:"900"},
  title:{color:"#F2FCFF",fontSize:35,fontWeight:"900",letterSpacing:-1.25},
  copy:{color:"#B5D0DE",fontSize:15,lineHeight:23},
  caption:{color:"#ABC5D3",fontSize:13,lineHeight:19},
  wheel:{flexGrow:0,height:STEP*3,marginTop:6},
  wheelInner:{paddingVertical:STEP},
  slot:{height:STEP,paddingVertical:3},
  card:{flex:1,flexDirection:"row",padding:13,alignItems:"center",gap:13,backgroundColor:"rgba(90,133,149,.14)",borderRadius:26,borderWidth:1,borderColor:"rgba(159,214,225,.17)",overflow:"hidden"},
  live:{backgroundColor:"rgba(57,114,128,.32)",borderColor:"rgba(128,229,237,.57)"},
  glassReflect:{position:"absolute",top:0,left:0,right:0,height:18,backgroundColor:"rgba(193,238,246,.045)"},
  pressed:{opacity:.82},
  badge:{width:46,height:46,borderRadius:16,backgroundColor:"#23536A",alignItems:"center",justifyContent:"center"},
  badgeText:{color:accent,fontSize:15,fontWeight:"900"},
  details:{flex:1},
  name:{color:"#EFF9FE",fontSize:17,fontWeight:"800"},
  arrow:{color:accent,fontSize:29,lineHeight:32},
  scrim:{flex:1,justifyContent:"center",padding:24,backgroundColor:"#010912C7"},
  modal:{width:"100%",maxWidth:470,alignSelf:"center",borderRadius:26,padding:22,borderWidth:1,borderColor:"#40839A",backgroundColor:"#132E40",gap:12},
  modalTitle:{color:"#F1FBFF",fontSize:27,fontWeight:"900",letterSpacing:-.4},
  primary:{minHeight:54,justifyContent:"center",borderRadius:999,backgroundColor:accent,paddingHorizontal:20,paddingVertical:12,alignItems:"center",marginTop:5},
  primaryText:{color:"#051A21",fontWeight:"900",fontSize:15},
  secondary:{minHeight:44,alignItems:"center",justifyContent:"center"},
  secondaryText:{color:"#C6E3EF",fontWeight:"700"},
  warning:{color:colors.warning,lineHeight:20},
})
