import * as Application from "expo-application"
import * as Notifications from "expo-notifications"
import { useSQLiteContext } from "expo-sqlite"
import { usePathname } from "expo-router"
import { createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode } from "react"
import { AppState,Linking,Modal,Platform,ScrollView,StyleSheet,Text,View } from "react-native"
import { readValue,writeValue } from "../local"
import { colors } from "../theme"
import { Button,Icon } from "../ui"
import { approvedEndpoint,decideUpdate,parseFeed,reminderDue, type Release } from "./policy"

const packageId = Application.applicationId ?? ""
const build = Number(Application.nativeBuildVersion ?? 0)
const endpoint = Platform.OS==="android" ? approvedEndpoint(process.env.EXPO_PUBLIC_UNIBIX_RELEASE_FEED ?? ("https://tobixfuoye.com.ng/api/unibix/releases/"+packageId),packageId) : null
const modalKey="unibix.releasePrompt.v1:"+packageId
const noteKey="unibix.releaseNotification.v1:"+packageId
const updatesChannel="unibix-app-updates"
type State={contentHeld:boolean;busy:boolean;message:string;check:()=>void;demo?:()=>void;setProtected:(key:string,value:boolean)=>void}
const Context=createContext<State|null>(null)
export const useAppUpdates=()=>useContext(Context)

export function AppUpdateProvider({children}:{children:ReactNode}){
  const db=useSQLiteContext(), path=usePathname()
  const [demo,setDemo]=useState(false)
  const [holds,setHolds]=useState<string[]>([])
  const setProtected=useCallback((key:string,value:boolean)=>{
    setHolds(prev=>value?(prev.includes(key)?prev:[...prev,key]):prev.filter(v=>v!==key))
  },[])
  const [busy,setBusy]=useState(false),[message,setMessage]=useState("")
  const [shown,setShown]=useState<Release|null>(null)
  const [snapshot,setSnapshot]=useState<{release:Release|null;serverNow:number;received:number}|null>(null)
  const [tick,setTick]=useState(0), [manual,setManual]=useState(0)
  const seen=useRef("")
  const flight=useRef<AbortController|null>(null)
  const queued=useRef(false)
  const last=useRef(0)
  const mounted=useRef(false)
  const protectedFlow=holds.length>0||path==="/cbt"||path==="/drops"
  const check=useCallback((requested=false)=>{
    if(!endpoint||!build){
      if(requested)setMessage("Updates aren’t configured for this build.")
      return
    }
    if(flight.current){if(requested)queued.current=true;return}
    const wall=Date.now()
    if(!requested&&wall-last.current<10_000)return
    last.current=wall
    const req=new AbortController()
    flight.current=req;setBusy(true)
    const timeout=setTimeout(()=>req.abort(),6500)
    void (async()=>{
      try{
        const response=await fetch(endpoint+"?check="+wall,{signal:req.signal,redirect:"error",headers:{Accept:"application/json","Cache-Control":"no-cache"}})
        // Disallow redirect destinations even on fetch implementations that ignore redirect mode.
        if(!response.ok || (response.url && new URL(response.url).origin+new URL(response.url).pathname!==endpoint))throw new Error()
        const text=await response.text()
        if(text.length>16_384)throw new Error()
        const serverNow=Date.parse(response.headers.get("Date")??"")
        const release=parseFeed(JSON.parse(text),packageId,serverNow)
        if(!mounted.current || req.signal.aborted)return
        setSnapshot({release,serverNow,received:globalThis.performance.now()})
        if(requested||queued.current){
          const decision=decideUpdate(release,build,serverNow)
          setMessage(decision?"An update is available.":"You’re on the latest available build.")
          if(decision)setManual(n=>n+1)
        }else setMessage("")
      }catch{
        if(mounted.current){
          setSnapshot(null);setShown(null)
          if(requested||queued.current)setMessage("Couldn’t check for updates. Try again when connected.")
        }
      }finally{
        clearTimeout(timeout)
        if(flight.current===req){flight.current=null;queued.current=false;if(mounted.current)setBusy(false)}
      }
    })()
  },[])
  useEffect(()=>{
    mounted.current=true
    if(!endpoint||!build)return()=>{mounted.current=false}
    // A fresh check after foregrounding can remove a withdrawn mandatory release.
    const sub=AppState.addEventListener("change",state=>{if(state==="active"){last.current=0;check()}})
    check()
    const interval=setInterval(()=>{if(AppState.currentState==="active"){setTick(n=>n+1);check()}},60_000)
    return()=>{mounted.current=false;sub.remove();clearInterval(interval);flight.current?.abort();flight.current=null;last.current=0}
  },[check])
  const age=snapshot?globalThis.performance.now()-snapshot.received:Infinity
  const time=snapshot?snapshot.serverNow+Math.max(0,age):0
  const decision=snapshot&&age<120_000?decideUpdate(snapshot.release,build,time):null
  const release=decision?.release
  const mandatory=decision?.mandatory??false
  const days=decision?.days??0
  useEffect(()=>{
    if(!release || protectedFlow){setShown(null);return}
    if(mandatory){setShown(release);return}
    let alive=true
    void readValue(db,modalKey).catch(()=>null).then(previous=>{
      if(!alive)return
      const key=release.build+":"+days
      if(manual|| (seen.current!==key && reminderDue(previous,release.build,time))){
        seen.current=key
        setShown(release);setManual(0)
        void writeValue(db,modalKey,release.build+":"+time).catch(()=>{})
      }
    })
    return()=>{alive=false}
  },[release,mandatory,days,protectedFlow,manual,tick,db])
  useEffect(()=>{
    if(!release||mandatory||!days||protectedFlow)return
    let alive=true
    void (async()=>{
      if(await readValue(db,noteKey)===String(release.build))return
      if(!(await Notifications.getPermissionsAsync()).granted||!alive)return
      await Notifications.setNotificationChannelAsync(updatesChannel,{name:"App updates",importance:Notifications.AndroidImportance.DEFAULT})
      if(!alive)return
      await Notifications.scheduleNotificationAsync({
        identifier:"unibix-app-update-"+release.build,
        content:{title:"Unibix update available",body:"Open Unibix to see what’s new and install the update."},
        trigger:{channelId:updatesChannel},
      })
      await writeValue(db,noteKey,String(release.build))
    })().catch(()=>{})
    return()=>{alive=false}
  },[release,mandatory,days,protectedFlow,db])
  const [openError,setOpenError]=useState(false)
  const visible=(!!decision&&shown?.build===release?.build||demo)&&!protectedFlow
  const close=()=>{if(demo)setDemo(false);else if(!mandatory)setShown(null)}
  useEffect(()=>{if(!visible)setOpenError(false)},[visible])
  return <Context.Provider value={{contentHeld:holds.length>0,busy,message,check:()=>check(true),demo:packageId==="com.tobixtech.unibix.test"?()=>setDemo(true):undefined,setProtected}}>{children}
    {visible&&(decision||demo)&&<Modal transparent animationType="fade" visible onRequestClose={close}>
      <View style={s.shade} accessibilityViewIsModal>
        <ScrollView bounces={false} contentContainerStyle={s.center}>
          <View style={s.card}>
            <Icon name="download-box-outline" size={29} color={colors.cyan}/>
            <Text accessibilityRole="header" style={s.title}>{demo?"Update reminder preview":mandatory?"Update required":"Unibix update available"}</Text>
            <Text style={s.copy}>{demo?"Your app is 2 days out of date. This is a preview, not a real update.":decision?.message}</Text>
            {!demo&&<Text style={s.version}>Version {decision?.release.version}</Text>}
            {!demo&&!!decision?.release.notes&&<Text style={s.copy}>{decision.release.notes}</Text>}
            {openError&&<Text accessibilityRole="alert" style={s.copy}>Couldn’t open the update link. Try again or recheck availability.</Text>}
            {demo?<Button solid label="Done" onPress={close}/>:decision&&<Button solid label="Update now" onPress={()=>void Linking.openURL(decision.release.url).catch(()=>setOpenError(true))}/>}
            {!demo&&(!mandatory?<Button label="Later" onPress={close}/>:<Button label={busy?"Checking…":"Recheck availability"} disabled={busy} onPress={()=>check(true)}/>)}
          </View>
        </ScrollView>
      </View>
    </Modal>}
  </Context.Provider>
}
const s=StyleSheet.create({
  shade:{flex:1,backgroundColor:"#000b"},center:{flexGrow:1,justifyContent:"center",alignItems:"center",padding:20},
  card:{width:"100%",maxWidth:440,padding:20,backgroundColor:colors.panel,borderColor:colors.line,borderWidth:1,borderRadius:27,gap:12},
  title:{fontSize:25,fontWeight:"900",color:colors.ink},copy:{fontSize:15,lineHeight:22,color:colors.muted},version:{fontSize:13,fontWeight:"800",color:colors.cyan},
})
