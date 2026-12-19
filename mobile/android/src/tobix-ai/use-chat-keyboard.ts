import { useEffect,useState } from "react"
import { AppState,Keyboard,NativeModules,Platform } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { chatKeyboardPadding,type KeyboardGeometry } from "./keyboard-layout"

const nativeInsets=Platform.OS==="android" ? NativeModules.UnibixChatInsets as {
  readKeyboardOverlap:()=>Promise<KeyboardGeometry|null>
}|undefined : undefined

export function useChatKeyboard(watch:boolean){
  const [geometry,setGeometry]=useState<KeyboardGeometry|null>(null)
  const [visible,setVisible]=useState(false)
  const {bottom}=useSafeAreaInsets()
  useEffect(()=>{
    let live=true, busy=false
    const measure=async()=>{
      if(!nativeInsets || !live || busy || AppState.currentState!=="active")return
      busy=true
      try {
        const next=await nativeInsets.readKeyboardOverlap()
        if(live)setGeometry(previous=>next?.overlap===previous?.overlap && next?.visible===previous?.visible?previous:next)
      } catch {if(live)setGeometry(null)} finally {busy=false}
    }
    const show=Keyboard.addListener("keyboardDidShow",()=>{setVisible(true);void measure()})
    const hide=Keyboard.addListener("keyboardDidHide",()=>{setVisible(false);void measure()})
    const resume=AppState.addEventListener("change",state=>{if(state==="active")void measure()})
    void measure()
    // Gboard or OEM input state can change without a JS keyboard event in edge-to-edge mode.
    const interval=watch||visible||geometry?.visible?setInterval(()=>void measure(),160):null
    return ()=>{live=false;show.remove();hide.remove();resume.remove();if(interval)clearInterval(interval)}
  },[watch,visible,geometry?.visible])
  return { visible:geometry?.visible??visible,padding:chatKeyboardPadding(geometry,bottom),native:!!nativeInsets }
}
