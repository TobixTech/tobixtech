import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from "react"
import {Alert,Pressable,Text} from "react-native"
import {router} from "expo-router"
import type {ProfileActions} from "./profile-settings"
import {colors,light,type} from "../theme"
import {Icon} from "../ui"

type Register=(actions:ProfileActions)=>()=>void
const RegisterContext=createContext<Register|null>(null)
const SessionContext=createContext<ProfileActions|null>(null)
export function SessionActionsProvider({children}:{children:ReactNode}){
 const [active,set]=useState<ProfileActions|null>(null)
 const register=useCallback((actions:ProfileActions)=>{
   set(actions)
   return ()=>set(current=>current===actions?null:current)
 },[])
 return <RegisterContext.Provider value={register}><SessionContext.Provider value={active}>{children}</SessionContext.Provider></RegisterContext.Provider>
}
export function useSessionActions(actions:ProfileActions){
 const register=useContext(RegisterContext)
 useEffect(()=>register?.(actions),[register,actions])
}
export function SignOut(){
 const actions=useContext(SessionContext)
 const current=useRef(actions)
 current.current=actions
 const busy=useRef(false)
 const [working,set]=useState(false)
 if(!actions)return null
 const tint=light?"#AB2342":"#FFA5B3"
 const confirm=()=>Alert.alert("Sign out of UniBix?","You’ll return to the campus picker. Saved guides and offline CBT packs will be removed from this phone. Your account stays intact.",[
   {text:"Cancel",style:"cancel"},
   {text:"Sign out",style:"destructive",onPress:async()=>{
     if(busy.current||current.current!==actions)return
     busy.current=true;set(true)
     try{await actions.signOutAndClearCampus()
       if(router.canDismiss())router.dismissAll()
       else router.replace("/")
     }catch{Alert.alert("Couldn’t confirm sign out","Check your connection and account before leaving this phone.")}
     finally{busy.current=false;set(false)}
   }}
 ])
 return <Pressable accessibilityRole="button" onPress={confirm} disabled={working} style={({pressed})=>({opacity:pressed||working?.6:1,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:9,minHeight:54,marginTop:8,borderRadius:18,borderColor:tint+"55",borderWidth:1,backgroundColor:colors.panel})}>
  <Icon name="logout" color={tint} size={19}/><Text style={{...type.button,color:tint}}>{working?"Signing out…":"Sign out"}</Text>
 </Pressable>
}
