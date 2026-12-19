import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { Modal, Pressable, StyleSheet, Text, View } from "react-native"
import { colors } from "./theme"
import { Icon } from "./ui"
import { router, useRootNavigationState } from "expo-router"
import { PushSettingsCard, usePushNotifications, type PushRoute } from "./push"
import {aiReplyAlertsEnabled,replyDisclosure} from "./push/notification-policy"

type PushState = ReturnType<typeof usePushNotifications>
const PushContext = createContext<PushState | null>(null)
const CampusNoticeContext=createContext<{id:string|null;consume:(id:string)=>void}|null>(null)
export const useCampusNoticeTap=()=>useContext(CampusNoticeContext)

export function PushRuntime({ children }: {children: ReactNode}) {
  const nav = useRootNavigationState()
  const [pending,setPending] = useState<{route:PushRoute;cbtEvent?:string;replyId?:string;noticeId?:string}|null>(null)
  const [noticeId,setNoticeId]=useState<string|null>(null)
  const consume=useCallback((id:string)=>setNoticeId(previous=>previous===id?null:previous),[])
  const selectPush=useCallback((route:PushRoute,cbtEvent?:string,replyId?:string,noticeId?:string)=>setPending({route,cbtEvent,replyId,noticeId}),[])
  const push = usePushNotifications(selectPush,Boolean(nav?.key))
  useEffect(() => {
    if (!nav?.key || !pending) return
    const target = pending.route==="settings" ? "/settings" : "/"
    setPending(null)
    if(pending.route==="cbt")router.navigate({pathname:"/",params:{focus:"cbt",pushAt:String(Date.now()),cbtEvent:pending.cbtEvent??""}})
    else if(pending.route==="tobix-ai")router.navigate({pathname:"/",params:{focus:"tobix-ai",replyId:pending.replyId??""}})
    else if(pending.route==="campus-notice"&&pending.noticeId){setNoticeId(pending.noticeId);router.navigate("/")}
    else if(pending.route==="word-of-the-day")router.navigate("/word-of-the-day")
    else router.navigate(target)
  },[nav?.key,pending])
  return <PushContext.Provider value={push}>
    <CampusNoticeContext.Provider value={{id:noticeId,consume}}>{children}</CampusNoticeContext.Provider>
    {push.launchOffer&&<Modal transparent visible animationType="fade" onRequestClose={()=>push.chooseLaunch(false)}>
      <View style={s.overlay}>
        <View accessibilityViewIsModal style={s.sheet}>
          <View style={s.symbol}><Icon name="bell-outline" size={25} color={colors.cyan}/></View>
          <Text accessibilityRole="header" style={s.title}>Turn on UniBix notifications?</Text>
          <Text style={s.body}>Get study reminders and important campus updates. You can change this any time in Settings.</Text>
          {aiReplyAlertsEnabled&&<Text style={s.body}>{replyDisclosure}</Text>}
          <Pressable accessibilityRole="button" style={s.primary} onPress={()=>push.chooseLaunch(true)}>
            <Text style={s.primaryText}>Enable notifications</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={s.secondary} onPress={()=>push.chooseLaunch(false)}>
            <Text style={s.secondaryText}>Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>}
  </PushContext.Provider>
}
export function useCampusPush(){const x=useContext(PushContext);return {attach:x?.attach,disable:x?.disable,status:x?.status,replyAlerts:x?.replyAlerts===true,launchOffer:x?.launchOffer===true}}
export function PushPanel() {
  const s=useContext(PushContext)
  return s ? <PushSettingsCard {...s}/> : null
}

const s=StyleSheet.create({
  overlay:{flex:1,justifyContent:"center",padding:22,backgroundColor:"rgba(4,9,13,0.78)"},
  sheet:{width:"100%",maxWidth:440,alignSelf:"center",borderRadius:27,borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel,padding:22,gap:12},
  symbol:{width:46,height:46,borderRadius:15,backgroundColor:colors.cyanDim,alignItems:"center",justifyContent:"center"},
  title:{fontSize:23,lineHeight:28,fontWeight:"900",color:colors.ink},
  body:{fontSize:15,lineHeight:22,color:colors.muted,marginBottom:5},
  primary:{backgroundColor:colors.cyan,borderRadius:24,minHeight:47,alignItems:"center",justifyContent:"center",paddingHorizontal:12},
  primaryText:{fontWeight:"800",fontSize:15,color:colors.darkInk},
  secondary:{borderRadius:24,minHeight:45,alignItems:"center",justifyContent:"center",paddingHorizontal:12,borderColor:colors.line,borderWidth:1},
  secondaryText:{fontWeight:"800",fontSize:15,color:colors.ink},
})
