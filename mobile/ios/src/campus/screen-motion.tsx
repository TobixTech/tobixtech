import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react"
import { AccessibilityInfo, Animated, Easing, Pressable, View, type StyleProp, type ViewStyle } from "react-native"

export function useReduceMotion(){
 const [reduceMotion,setReduceMotion]=useState(true)
 useEffect(()=>{
  let mounted=true
  let changed=false
  const sub=AccessibilityInfo.addEventListener("reduceMotionChanged",value=>{changed=true;setReduceMotion(value)})
  void AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(mounted&&!changed)setReduceMotion(value)},()=>{})
  return()=>{mounted=false;sub.remove()}
 },[])
 return reduceMotion
}

/** Animate the pane, not its identity, so backing out of a child screen preserves state. */
export function CampusScreenMotion({scene,visible=true,style,children,...props}:ComponentProps<typeof View>&{scene:string;visible?:boolean}){
 const reduceMotion=useReduceMotion()
 const progress=useRef(new Animated.Value(1)).current
 const previous=useRef(scene)
 useEffect(()=>{
  const changed=previous.current!==scene
  previous.current=scene
  if(!visible||reduceMotion||!changed){progress.setValue(1);return}
  progress.setValue(0)
  const motion=Animated.timing(progress,{toValue:1,duration:185,easing:Easing.out(Easing.cubic),useNativeDriver:true,isInteraction:false})
  motion.start()
  return()=>motion.stop()
 },[progress,reduceMotion,scene,visible])
 return <Animated.View {...props} style={[style,{opacity:progress.interpolate({inputRange:[0,1],outputRange:[0.88,1]}),
  transform:[{translateY:progress.interpolate({inputRange:[0,1],outputRange:[6,0]})}]}]}>{children}</Animated.View>
}

/** A tiny press response on primary surfaces; do not animate with Reduce Motion on. */
export function CampusPressSurface({style,buttonStyle,reduced,children,...props}:Omit<ComponentProps<typeof Pressable>,"style"|"children"|"onPressIn"|"onPressOut">&{
 style?:StyleProp<ViewStyle>;buttonStyle?:StyleProp<ViewStyle>;reduced:boolean;children:ReactNode
}){
 const scale=useRef(new Animated.Value(1)).current
 useEffect(()=>{if(reduced)scale.setValue(1);return()=>scale.stopAnimation()},[reduced,scale])
 const move=(toValue:number)=>{if(!reduced)Animated.spring(scale,{toValue,stiffness:450,damping:27,mass:.65,useNativeDriver:true,isInteraction:false}).start()}
 return <Animated.View style={[style,{transform:[{scale}]}]}>
  <Pressable {...props} style={({pressed})=>[buttonStyle,pressed&&{opacity:.84}]} onPressIn={()=>move(.975)} onPressOut={()=>move(1)}>
   {children}
  </Pressable>
 </Animated.View>
}
