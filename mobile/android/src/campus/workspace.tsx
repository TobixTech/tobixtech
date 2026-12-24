import { CampusSponsorCard } from "./sponsor-card"
import {SemesterPass} from "../account/pass"
import {PlanLimitProvider} from "../account/limit-modal"
import type {StudyAlert} from "../study-partners/alerts"
import {useSessionActions} from "../account/session-actions"
import { DailyWordPopup } from "../daily-word/popup"
import { StudyPartners } from "../study-partners"
import {useSQLiteContext} from "expo-sqlite"
import {readNoticeIds} from "../official/notice-store"
import { useLaunchFeatures } from "./use-launch-features"
import {StudentDashboard} from "../study-progress/profile"
import {LearningVisible,StudyActivityProvider} from "../study-progress/activity"
import { CampusBatchEntry } from "./batch-entry"
import {useHomeFeed} from "./home-feed"
import type {ExamCatalogueRow} from "../cbt/catalogue"
import {useResume} from "./use-resume"
import type {ResumeRow} from "./resume-model"
import {sharedPath,type SharedTarget} from "../share/model"
import {SharedExam} from "../share/exam"
import {useAppUpdates} from "../updates/runtime"
import { useCallback, useEffect, useRef, useState } from "react"
import { AppState, BackHandler, Pressable, StyleSheet, Text, View } from "react-native"
import { useFocusEffect, useIsFocused, router } from "expo-router"
import { ProfileSettings, type ProfileActions } from "../account/profile-settings"
import { NativeDrops } from "../drops/native"
import { OfficialExams, type ExamCatalog } from "../official/exams"
import type { CampusProfile } from "../account/profile-model"
import { NativeAttempt, type AttemptTransport } from "../cbt/screen"
import { CbtNoticeScreen } from "../cbt/notice-screen"
import { WeeklyCbt } from "../cbt/weekly-pilot"
import type { OpenCbtFromPush } from "../cbt/push-destination"
import type { StudyTransport } from "../study/model"
import { StudyLibrary } from "../study/screen"
import { Button, Icon } from "../ui"
import { colors } from "../theme"
import { CampusContentScreen, type CampusContentTransport } from "./content-screen"
import { OfficialNotifications } from "../official/notifications"
import { useCampusNoticeTap, useCampusPush } from "../push-runtime"
import { RoomsV11 } from "./rooms-v11"
import { TalkScreen, type TalkRequest } from "./talk-v11"
import { RoommatesScreen, type RoommatesRequest } from "../roommates"
import { AccommodationPaymentsScreen } from "../accommodation-payments"
import type {ReplyDelivery} from "../tobix-ai/use-reply-delivery"
import { TobixAiScreen, type TobixAiRequest } from "../tobix-ai"
import { OfflineCbtScreen, type OfflineCbtRequest } from "../offline-cbt"
import type { SchoolGateway } from "../official/gateway"
import { CbtHistoryScreen, type CbtHistoryRequest } from "../cbt-history"
import { HostelReportScreen, type HostelReportRequest } from "../hostel-report"
import type { RoomReviewRequest } from "../room-reviews"
import { AppSupportScreen, type AppSupportRequest } from "../app-support"
import { CampusDashboard, CampusDock, CampusHeader, CampusOverview, CampusPage, ScreenHeading } from "./dashboard"
import { campusBack, type CampusView } from "./navigation"
import {homeShortcutIds,type ShortcutId} from "./home-shortcuts"
import { CampusScreenMotion } from "./screen-motion"

type Props={delivery?:ReplyDelivery;onAiChatVisibility?:(value:boolean)=>void;openAiReply?:string;profile:CampusProfile;profileActions:ProfileActions;attempts?:AttemptTransport|null;exams?:ExamCatalog|null;study?:StudyTransport;content?:CampusContentTransport;talk?:TalkRequest;roommates?:RoommatesRequest;payments?:SchoolGateway;tobixAi?:TobixAiRequest;offlineCbt?:OfflineCbtRequest;cbtHistory?:CbtHistoryRequest;openCbtFromPush?:OpenCbtFromPush;openShare?:{target:SharedTarget;at:string};hostelReport?:HostelReportRequest;roomReviews?:RoomReviewRequest;appSupport?:AppSupportRequest}
export function CampusWorkspace(props:Props){
 return <StudyActivityProvider client={props.payments} support={props.appSupport} key={props.profile.email.toLowerCase()} email={props.profile.email}><PlanLimitProvider client={props.payments}><CampusWorkspaceContent {...props}/></PlanLimitProvider></StudyActivityProvider>
}
function CampusWorkspaceContent({profile,profileActions,delivery,onAiChatVisibility,openAiReply,attempts,exams,study,content,talk,roommates,payments,tobixAi,offlineCbt,cbtHistory,openCbtFromPush,openShare,hostelReport,roomReviews,appSupport}:Props){
 useSessionActions(profileActions)
 const isFocused=useIsFocused()
 const {features,checked}=useLaunchFeatures()
 const partners=profile.campus==="fuoye"&&!!payments&&features.studyPartners
 const canUseHousing=features.accommodations
 const seenAi=useRef<string|undefined>(undefined)
 const [openDrops,setOpenDrops]=useState(false)
 const [shortcutModal,setShortcutModal]=useState<"marketplace"|"anonymous-talk"|"weekly-cbt">()
 const [selectedAiReply,setSelectedAiReply]=useState<string>()
 const [shared,setShared]=useState<{target:SharedTarget;at:string}|undefined>(openShare)
 const seenShare=useRef<typeof openShare>(openShare)
 const contentHeld=useAppUpdates()?.contentHeld
 const [alerts,setAlerts]=useState(false)
 const campusNoticeTap=useCampusNoticeTap()
 const {launchOffer}=useCampusPush()
 const [openingNotice,setOpeningNotice]=useState<{id:string;tap:number}>()
 const [view,setView]=useState<CampusView>(openShare?.target.view??"home")
 const home=useHomeFeed(view==="home"&&!contentHeld,exams,content)
 const {rows:resume,online}=useResume(profile.email,view==="home"||view==="cbt",cbtHistory,home.reload,view)
 const [question,seed]=useState("")
 const [picked,pick]=useState<{exam?:ExamCatalogueRow;course?:string;key:number}>({key:0})
 const [resumeOffline,setResumeOffline]=useState<string>()
 const [resumeGuide,setResumeGuide]=useState<{id?:string;course?:string;key:number}>()
 const [opened,setOpened]=useState({cbt:openShare?.target.view==="cbt",study:openShare?.target.view==="study",housing:openShare?.target.view==="housing"})
 const [roommatesFromHousing,setRoommatesFromHousing]=useState(false)
 const housingBackRef=useRef<(()=>boolean)|null>(null)
 const [cbtNotice,setCbtNotice]=useState<OpenCbtFromPush>()
 const dismissCbtNotice=useCallback(()=>setCbtNotice(undefined),[])
 const [historical,setHistorical]=useState<{title:string;id:string;transport:AttemptTransport}|null>(null)
 const [bookingListing,setBookingListing]=useState<{id:string;title:string}|undefined>()
 const [reportListing,setReportListing]=useState<{id:string;title:string}|undefined>()
 const navigate=useCallback((destination:CampusView)=>{
   const housing=destination==="housing"||destination==="housing-payments"||destination==="housing-report"||destination==="roommates"
   const next=housing&&checked&&!canUseHousing?"campus":destination
   setShared(undefined)
   if(next!=="study-partners")setInitialStudy(undefined)
   if(next!=="tobix-ai"){setSelectedAiReply(undefined);seed("")}
   setResumeGuide(undefined);setResumeOffline(undefined)
   if(next!=="cbt-history")setHistorical(null)
   else {
     // The history route owns the resumed timer. Retire any previous catalogue timer.
     setOpened(last=>({...last,cbt:false}))
     pick(prev=>({key:prev.key+1}))
   }
   if(next!=="housing-payments")setBookingListing(undefined)
   if(next!=="housing-report")setReportListing(undefined)
   if(next!=="roommates")setRoommatesFromHousing(false)
   if(next==="cbt"||next==="study"||next==="housing")setOpened(last=>last[next]?last:{...last,[next]:true})
   setView(next)
 },[canUseHousing,checked])
 useEffect(()=>{
   if(checked&&!partners&&view==="study-partners") navigate("campus")
   if(checked&&!canUseHousing&&(view==="housing"||view==="housing-payments"||view==="housing-report"||view==="roommates")) navigate("campus")
 },[canUseHousing,checked,view,navigate,partners])
 useEffect(()=>{
   if(openCbtFromPush&&!openShare){setCbtNotice(openCbtFromPush.event?openCbtFromPush:undefined);setAlerts(false);navigate("cbt")}
 },[navigate,openCbtFromPush,openShare])
 useEffect(()=>{
   if(!openShare||seenShare.current===openShare||contentHeld)return
   seenShare.current=openShare
   setCbtNotice(undefined);setAlerts(false);navigate(openShare.target.view);setShared(openShare)
 },[navigate,openShare,contentHeld])
 useEffect(()=>{
   if(!openAiReply||!delivery?.available||seenAi.current===openAiReply||contentHeld)return
   if(delivery.job?.id!==openAiReply&&delivery.receipt?.replyId!==openAiReply)return
   seenAi.current=openAiReply
   setSelectedAiReply(openAiReply);setAlerts(false);navigate("tobix-ai")
 },[openAiReply,delivery?.available,delivery?.job?.id,delivery?.receipt?.replyId,contentHeld,navigate])
 useEffect(()=>{
   if(!campusNoticeTap?.id||!content||contentHeld)return
   const id=campusNoticeTap.id
   navigate("campus");setOpeningNotice({id,tap:Date.now()});setAlerts(true)
   campusNoticeTap.consume(id)
 },[campusNoticeTap,content,contentHeld,navigate])
 useFocusEffect(useCallback(()=>{
   const listener=BackHandler.addEventListener("hardwareBackPress",()=>{
     if(alerts){setAlerts(false);return true}
     if(view==="cbt"&&cbtNotice){dismissCbtNotice();return true}
     if(shared?.target.id||shared?.target.code){setShared(undefined);return true}
     if(view==="housing"&&housingBackRef.current?.())return true
     if(view==="cbt-history"&&historical){setHistorical(null);return true}
     const back=view==="roommates"&&roommatesFromHousing?"housing":campusBack(view)
     if(!back)return false
     navigate(back);return true
   })
   return()=>listener.remove()
 },[view,navigate,alerts,historical,roommatesFromHousing,cbtNotice,dismissCbtNotice,shared]))
 function onResume(row:ResumeRow){
   if(row.kind==="guide"){navigate("study");setResumeGuide({id:row.id,key:Date.now()});return}
   if(row.kind==="offline"){navigate("offline-cbt");setResumeOffline(row.id);return}
   if(payments){navigate("cbt-history");setHistorical({title:row.title,id:row.id,transport:payments.attempt(row.examId,row.id)})}
 }
 const showCbtNotice=view==="cbt"&&!!cbtNotice?.event&&!!payments
 const sharedExam=view==="cbt"&&shared?.target.view==="cbt"&&(shared.target.id||shared.target.code)?shared:undefined
 const showCatalogue=view==="cbt"&&!showCbtNotice&&!sharedExam
 const subview=view==="talk"||view==="news"||view==="housing"
 const resumableExam=payments?resume.find(row=>row.kind==="cbt"):undefined
 const cbtTools=(offlineCbt||cbtHistory)?<View style={s.cbtTools}>
   {offlineCbt&&<Button label="Offline practice" onPress={()=>navigate("offline-cbt")} style={s.cbtTool}/>}
   {cbtHistory&&<Button label="My attempts" onPress={()=>navigate("cbt-history")} style={s.cbtTool}/>}
 </View>:null
 const database=useSQLiteContext()
 const [unread,count]=useState(0)
 const [partnerItems,setItems]=useState<StudyAlert[]>([])
 const [initialStudy,setInitialStudy]=useState<StudyAlert>()
 const [pending,notify]=useState(0)
 useEffect(()=>{
   if(!partners||!payments||(view==="study-partners"&&!alerts)){notify(0);setItems([]);return}
   const c=new AbortController()
   let loading=false,channel="",stop:(()=>void)|undefined
   let timerId:ReturnType<typeof setTimeout>|undefined
   async function refresh(){
     if(loading||!payments||AppState.currentState!=="active"||!isFocused)return
     loading=true
     try{
       const x=await payments.partners({action:"inbox"},c.signal) as {invites:number;groups:number;plans:number;alerts?:StudyAlert[];channel?:string}
       if(c.signal.aborted)return
       if(x.channel&&x.channel!==channel){
         stop?.();channel=x.channel
         stop=payments.watchStudy(channel,()=>{
           if(!timerId)timerId=setTimeout(()=>{timerId=undefined;void refresh()},500)
         })
       }
       setItems(Array.isArray(x.alerts)?x.alerts:[])
       const n=x.invites+x.groups+(Array.isArray(x.alerts)?x.alerts.length:x.plans)
       if(Number.isInteger(n)&&n>=0&&!c.signal.aborted)notify(n)
     }catch{if(!c.signal.aborted){notify(0);setItems([])}}
     finally{loading=false}
   }
   void refresh()
   const timer=setInterval(()=>void refresh(),120000)
   const sub=AppState.addEventListener("change",state=>{if(state==="active")void refresh()})
   return()=>{c.abort();clearTimeout(timerId);stop?.();clearInterval(timer);sub.remove()}
 },[partners,payments,view==="study-partners",isFocused,alerts])
 useEffect(()=>{
   let active=true
   if(!alerts&&home.feed)void readNoticeIds(database,profile.email.trim().toLowerCase()).then(ids=>{
     if(active)count(home.feed?.news.filter(n=>!ids.has(n.id)).length??0)
   }).catch(()=>{})
   return()=>{active=false}
 },[database,home.feed,alerts,profile.email])
 const openWeeklyDrops=features.drops?()=>{setOpenDrops(true);navigate("profile")}:undefined
 const openSettings=()=>router.push("/settings")
 const shortcuts=homeShortcutIds({
   ai:!!tobixAi,history:!!cbtHistory,offline:!!offlineCbt,talk:!!(talk||content),news:!!content,
   partners,housing:canUseHousing&&!!content,roommates:!!roommates,rentals:!!payments,
   weekly:!!payments&&features.weeklyCbt,market:!!payments&&profile.campus==="fuoye"&&features.marketplace,
   anonymous:!!payments&&profile.campus==="fuoye"&&features.anonymousTalk,
   drops:!!payments&&profile.campus==="fuoye"&&features.drops,
 })
 const openShortcut=(id:ShortcutId)=>{
   if(!shortcuts.includes(id)||contentHeld)return
   if(id==="drops"){openWeeklyDrops?.();return}
   if(id==="marketplace"||id==="anonymous-talk"||id==="weekly-cbt"){setShortcutModal(id);return}
   navigate(id)
 }
 const modalAllowed=!!shortcutModal&&shortcuts.includes(shortcutModal)&&!contentHeld&&(view==="home"||view==="campus")
 useEffect(()=>{
   if(shortcutModal&&!modalAllowed)setShortcutModal(undefined)
 },[shortcutModal,modalAllowed])
 if(view==="tobix-ai"&&tobixAi) return <TobixAiScreen question={question} key={profile.email.trim().toLowerCase()} accountEmail={profile.email} memoryProfile={{displayName:profile.displayName,campus:profile.campus}} request={tobixAi} creditSource={payments} delivery={delivery} onChatVisibility={onAiChatVisibility} selectedReplyId={selectedAiReply}
   housingAvailable={canUseHousing} onBack={()=>navigate("campus")} onOpenSection={section=>navigate(section==="rooms"?"housing":section)}
   onOpenResource={path=>{
     const target=sharedPath(path)
     if(contentHeld||!target||(target.view==="cbt"?!exams:target.view==="study"?!study:true))return false
     setCbtNotice(undefined);setAlerts(false);navigate(target.view)
     if(target.id||target.code)setShared({target,at:String(Date.now())})
     return true
   }}/>
 return <>
   <DailyWordPopup active={isFocused&&view==="home"&&!alerts&&!launchOffer&&!contentHeld&&!shared}/>
   <CampusHeader unread={unread+(partners?pending:0)} onSettings={openSettings} onNotifications={content?()=>{setOpeningNotice(undefined);setAlerts(true)}:undefined}/>
   {alerts&&content&&<OfficialNotifications partnerCount={partners?pending:0} studyAlerts={partners?partnerItems:[]} onPartners={item=>{setAlerts(false);setInitialStudy(item);navigate("study-partners")}} openingNotice={openingNotice} transport={content} accountKey={profile.email.trim().toLowerCase()} onBack={()=>setAlerts(false)}/>}
   <LearningVisible.Provider value={isFocused&&!alerts}><CampusScreenMotion scene={view} visible={!alerts} accessibilityElementsHidden={alerts} importantForAccessibility={alerts?"no-hide-descendants":"auto"} style={alerts?s.hidden:s.content}>
     {(view==="campus"||subview)&&<View style={s.campusTop}>
       <ScreenHeading overline="TOBIXFUOYE" title="Campus"/>
       <View accessibilityRole="tabbar" style={s.segment}>
       {([["news","News"],["housing","Rooms"],["talk","Community"]] as const).filter(([id])=>id!=="housing"||canUseHousing).map(([id,label])=><Pressable key={id} accessibilityRole="tab" accessibilityState={{selected:view===id}} onPress={()=>navigate(id)} style={[s.segmentButton,view===id&&s.segmentActive]}><Text style={view===id?s.segmentOn:s.segmentLabel}>{label}</Text></Pressable>)}
       </View>
     </View>}
     {view==="home"&&<CampusDashboard pass={payments&&<SemesterPass key={profile.email} client={payments} home/>}
       shortcuts={shortcuts} onShortcut={openShortcut} home={home} online={online}
       onExam={exam=>{setCbtNotice(undefined);pick(prev=>({exam,key:prev.key+1}));navigate("cbt")}}
       onNews={id=>{setOpeningNotice({id,tap:Date.now()});setAlerts(true)}} displayName={profile.displayName} onNavigate={navigate} resume={resume} onResume={onResume}/>}
     {!alerts&&modalAllowed&&payments&&shortcutModal&&(shortcutModal==="weekly-cbt"?
       <WeeklyCbt gateway={payments} account={profile.email} direct onDismiss={()=>setShortcutModal(undefined)} onOpenDrops={openWeeklyDrops}/>:
       <CampusBatchEntry gateway={payments} feature={shortcutModal} direct onDismiss={()=>setShortcutModal(undefined)}/>)}
     {!alerts&&!contentHeld&&profile.campus==="fuoye"&&payments&&features.anonymousTalk&&view==="talk"&&<CampusBatchEntry key="anon" gateway={payments} feature="anonymous-talk"/>}
     {view==="study-partners"&&partners&&payments&&<StudyPartners key={String(initialStudy?.id)+String(initialStudy?.pane)} initialAlert={initialStudy} gateway={payments} back={()=>navigate("campus")} open={(course,learn)=>{
       const query=course.replace(/([A-Z])([0-9])/,"$1 $2")
       navigate(learn?"study":"cbt")
       if(learn)setResumeGuide({course:query,key:Date.now()})
       else {setCbtNotice(undefined);pick(prev=>({key:prev.key+1,course:query}))}
     }}/>}
     {view==="campus"&&<CampusOverview sponsor={payments&&<CampusSponsorCard gateway={payments}/>} shortcuts={shortcuts} onShortcut={openShortcut}/>}
     {showCatalogue&&!exams&&cbtTools}
     {showCatalogue&&!exams&&payments&&features.weeklyCbt&&<WeeklyCbt gateway={payments} account={profile.email} onOpenDrops={openWeeklyDrops}/>}
     {cbtNotice?.event&&payments&&<View accessibilityElementsHidden={!showCbtNotice} importantForAccessibility={showCbtNotice?"auto":"no-hide-descendants"} style={showCbtNotice?s.content:s.hidden}><CbtNoticeScreen key={cbtNotice.at} event={cbtNotice.event} gateway={payments} onDismiss={dismissCbtNotice}
       onHistory={cbtHistory?()=>{dismissCbtNotice();navigate("cbt-history")}:undefined}/></View>}
     {sharedExam&&exams&&<SharedExam key={sharedExam.at} target={sharedExam.target} catalog={exams} close={()=>setShared(undefined)}/>}
     {opened.cbt&&!sharedExam&&(attempts||exams)&&<View accessibilityElementsHidden={!showCatalogue} importantForAccessibility={showCatalogue?"auto":"no-hide-descendants"} style={showCatalogue?s.content:s.hidden}><LearningVisible.Provider value={showCatalogue&&isFocused&&!alerts}>{exams?<OfficialExams key={picked.key} initialCourse={picked.course} initial={picked.exam} catalog={exams} account={profile.email} offline={offlineCbt} tools={<>{payments&&showCatalogue&&<SemesterPass compact client={payments}/>}{cbtTools}</>}
       resume={resumableExam?{title:resumableExam.title,onPress:()=>onResume(resumableExam)}:undefined} extra={payments&&features.weeklyCbt?<WeeklyCbt gateway={payments} account={profile.email} onOpenDrops={openWeeklyDrops}/>:null}/>:attempts?<NativeAttempt transport={attempts}/>:null}</LearningVisible.Provider></View>}
     {opened.study&&study&&<View accessibilityElementsHidden={view!=="study"} importantForAccessibility={view==="study"?"auto":"no-hide-descendants"} style={view==="study"?s.content:s.hidden}><LearningVisible.Provider value={view==="study"&&isFocused&&!alerts}><StudyLibrary ask={tobixAi?draft=>{navigate("tobix-ai");seed(draft)}:undefined} practise={exams?code=>{navigate("cbt");setCbtNotice(undefined);pick(prev=>({key:prev.key+1,course:code}))}:undefined} initialCourse={resumeGuide?.course} key={shared?.target.view==="study"?shared.at:resumeGuide?.key??"study"} transport={study} initialId={shared?.target.view==="study"?shared.target.id:resumeGuide?.id}/></LearningVisible.Provider></View>}
     {view==="talk"&&talk&&<TalkScreen key={shared?.target.view==="talk"?shared.at:"talk"} initialSlug={shared?.target.view==="talk"?shared.target.id:undefined} request={talk} onBackSection={()=>navigate("campus")}/>}
     {canUseHousing&&opened.housing&&content&&<View accessibilityElementsHidden={view!=="housing"} importantForAccessibility={view==="housing"?"auto":"no-hide-descendants"} style={view==="housing"?s.content:s.hidden}><RoomsV11 backRef={housingBackRef} active={view==="housing"&&!alerts} transport={content} onBackSection={()=>navigate("campus")}
       onPayments={payments?()=>{setBookingListing(undefined);navigate("housing-payments")}:undefined}
       onRoommates={roommates?()=>{setRoommatesFromHousing(true);navigate("roommates")}:undefined}
       onRequestBooking={payments?listing=>{setBookingListing(listing);navigate("housing-payments")}:undefined}
       onReport={hostelReport?listing=>{setReportListing(listing);navigate("housing-report")}:undefined} reviewRequest={roomReviews}/></View>}
     {canUseHousing&&view==="roommates"&&roommates&&<RoommatesScreen request={roommates} onBack={()=>navigate(roommatesFromHousing?"housing":"campus")}/>}
     {canUseHousing&&view==="housing-payments"&&payments&&<AccommodationPaymentsScreen gateway={payments} listing={bookingListing} onBack={()=>navigate("housing")}/>}
     {canUseHousing&&view==="housing-report"&&hostelReport&&reportListing&&<HostelReportScreen listing={reportListing} request={hostelReport} onBack={()=>navigate("housing")}/>}
     {view==="app-support"&&appSupport&&<AppSupportScreen request={appSupport} onBack={()=>navigate("profile")}/>}
     {view==="offline-cbt"&&offlineCbt&&<OfflineCbtScreen accountKey={profile.email} request={offlineCbt} initialPackId={resumeOffline} onBack={()=>navigate("cbt")}/>}
     {view==="cbt-history"&&cbtHistory&&(historical?<View style={s.content}>
       <View style={s.cbtTools}><Button label="Back to my attempts" onPress={()=>setHistorical(null)}/></View>
       <NativeAttempt key={historical.id} title={historical.title} transport={historical.transport} resumeExisting/>
     </View>:<CbtHistoryScreen request={cbtHistory} onBack={()=>navigate("cbt")} onResume={row=>{
       if(payments)setHistorical({title:row.title,id:row.attemptId,transport:payments.attempt(row.examId,row.attemptId)})
     }}/>)}
     {content&&(view==="news"||(view==="talk"&&!talk))&&<CampusContentScreen key={view} section={view} transport={content} onBackSection={()=>navigate("campus")}/>}
     {view==="profile"&&<CampusPage>
       <StudentDashboard editName={<ProfileSettings profile={profile} actions={profileActions}/>} partners={partners} profile={profile} history={cbtHistory?()=>navigate("cbt-history"):undefined}/>
       {payments&&<SemesterPass client={payments} key={profile.email}/>}
       {features.drops&&profile.campus==="fuoye"&&payments&&<NativeDrops gateway={payments} openRequested={openDrops} onOpenHandled={()=>setOpenDrops(false)}/>}
       {appSupport&&<Pressable style={({pressed})=>[s.settings,pressed&&{opacity:.72}]} accessibilityRole="button" onPress={()=>navigate("app-support")}>
         <View style={s.settingsIcon}><Icon size={22} name="help-circle-outline" color={colors.cyan}/></View>
         <View style={s.settingsBody}><Text style={s.settingsTitle}>Review &amp; Support</Text><Text style={s.settingsCopy}>Rate UniBix or get help with an issue</Text></View>
         <Icon size={22} name="chevron-right" color={colors.muted}/>
       </Pressable>}
       <Pressable style={({pressed})=>[s.settings,pressed&&{opacity:.72}]} accessibilityRole="button" onPress={openSettings}>
         <View style={s.settingsIcon}><Icon size={22} name="cog-outline" color={colors.cyan}/></View>
         <View style={s.settingsBody}><Text style={s.settingsTitle}>Settings</Text><Text style={s.settingsCopy}>Notifications, downloads and about</Text></View>
         <Icon size={22} name="chevron-right" color={colors.muted}/>
       </Pressable>
     </CampusPage>}
   </CampusScreenMotion></LearningVisible.Provider>
   {!alerts&&<CampusDock view={view} onNavigate={navigate}/>}
 </>
}
const s=StyleSheet.create({
 campusTop:{width:"100%",maxWidth:640,alignSelf:"center",paddingHorizontal:18,paddingTop:12,paddingBottom:3,gap:10},
 segment:{flexDirection:"row",padding:4,gap:4,borderRadius:24,borderWidth:1,borderColor:colors.line,backgroundColor:colors.panel,width:"100%"},
 segmentButton:{flex:1,alignItems:"center",justifyContent:"center",minHeight:44,borderRadius:20},segmentActive:{backgroundColor:colors.cyanDim},segmentLabel:{color:colors.muted,fontWeight:"700"},segmentOn:{color:colors.cyan,fontWeight:"800"},
 cbtTools:{flexDirection:"row",flexWrap:"wrap",gap:8},cbtTool:{minHeight:44,paddingVertical:6},
 content:{flex:1},hidden:{display:"none"},
 settings:{flexDirection:"row",gap:11,alignItems:"center",borderRadius:22,borderColor:colors.line,borderWidth:1,padding:12,backgroundColor:colors.panel,minHeight:64},
 settingsIcon:{width:40,height:40,borderRadius:15,backgroundColor:colors.cyanDim,alignItems:"center",justifyContent:"center"},
 settingsBody:{flex:1},settingsTitle:{color:colors.ink,fontSize:15,fontWeight:"800"},settingsCopy:{color:colors.muted,fontSize:12,marginTop:3},
})
