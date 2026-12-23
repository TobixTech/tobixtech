import {greeting} from "../study-progress/insights"
import {StudySkeleton} from "../study-progress/skeleton"
import {recommendations,type useHomeFeed} from "./home-feed"
import type {HistoryRow} from "../cbt-history"
import type {ExamCatalogueRow} from "../cbt/catalogue"
import {StudyHome} from "../study-progress/home"
import { studyTap } from "../study-progress/haptics"
import type {ResumeRow} from "./resume-model"
import type {ShortcutId} from "./home-shortcuts"
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react"
import { Linking,RefreshControl,Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { TobixFuoyeMark, UnibixMark } from "../brand-marks"
import { Icon } from "../ui"
import { colors, light, radius, surface, type } from "../theme"

import { CampusPressSurface, useReduceMotion } from "./screen-motion"
import { campusTabs, tabForView, tabOffset, type CampusView, type CampusTab } from "./navigation"

type Symbol=ComponentProps<typeof Icon>["name"]
const navLabels={home:"Home",cbt:"CBT",study:"Study",campus:"Campus",profile:"Me"} as const
const navIcons={home:"home-variant-outline",cbt:"clipboard-text-outline",study:"book-open-variant",campus:"school-outline",profile:"account-outline"} satisfies Record<keyof typeof navLabels,Symbol>

export function CampusHeader({onSettings,onNotifications,unread=0}:{unread?:number;onSettings?:()=>void;onNotifications?:()=>void}){
 return <View style={s.head}>
   <View style={s.headerMark}><UnibixMark/></View>
   <Text style={[s.headText,s.brand]}>UniBix</Text>
   <TobixFuoyeMark compact darkHeader/>
   {onNotifications&&<Pressable onPress={onNotifications} accessibilityRole="button" accessibilityLabel={"Notifications, "+unread+" unread"} style={({pressed})=>[s.iconButton,pressed&&s.pressed]}><Icon name="bell-outline" size={20} color={colors.cyan}/>{unread>0&&<Text style={{position:"absolute",top:-4,right:-3,backgroundColor:colors.cyan,color:colors.darkInk,borderRadius:10,fontWeight:"800",fontSize:11,paddingHorizontal:5}}>{unread>99?"99+":unread}</Text>}</Pressable>}
   <Pressable onPress={onSettings} disabled={!onSettings} accessibilityState={{disabled:!onSettings}} accessibilityRole="button" accessibilityLabel="UniBix settings" style={({pressed})=>[s.iconButton,pressed&&s.pressed,!onSettings&&{opacity:.45}]}><Icon name="cog-outline" size={20} color={colors.ink}/></Pressable>
 </View>
}
export function ScreenHeading({overline,title,copy,icon}:{overline:string;title:string;copy?:string;icon?:Symbol}){
 return <View style={s.headingRow}><View style={s.headText}>
   <Text style={s.eyebrow}>{overline}</Text><Text accessibilityRole="header" style={s.heading}>{title}</Text>
   {!!copy&&<Text style={s.copy}>{copy}</Text>}
 </View>{icon&&<View style={s.symbol}><Icon name={icon} size={24} color={colors.cyan}/></View>}</View>
}
export function CampusPage({children}:{children:ReactNode}){
 return <ScrollView style={s.scroll} contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>{children}</ScrollView>
}
const shortcutLabels:Record<ShortcutId,{label:string;icon:Symbol;tint:string}>={
 "tobix-ai":{label:"TobixAI",icon:"robot-outline",tint:colors.cyan},
 "cbt-history":{label:"My attempts",icon:"history",tint:colors.cyan},
 "offline-cbt":{label:"Offline CBT",icon:"download-outline",tint:"#89DEC9"},
 "talk":{label:"Tobix Talk",icon:"forum-outline",tint:"#A4B8F9"},
 "news":{label:"School updates",icon:"newspaper-variant-outline",tint:"#89DEC9"},
 "study-partners":{label:"Study partners",icon:"account-group-outline",tint:colors.cyan},
 "housing":{label:"Accommodation",icon:"home-search-outline",tint:"#EBC597"},
 "roommates":{label:"Roommates",icon:"account-multiple-outline",tint:"#A4B8F9"},
 "housing-payments":{label:"My rentals",icon:"credit-card-outline",tint:"#EBC597"},
 "weekly-cbt":{label:"Weekly CBT",icon:"trophy-outline",tint:colors.warning},
 "marketplace":{label:"Marketplace",icon:"shopping-outline",tint:"#EBC597"},
 "anonymous-talk":{label:"Anonymous talk",icon:"incognito",tint:"#A4B8F9"},
 "drops":{label:"Drops",icon:"gift-outline",tint:colors.warning},
}
function ShortcutGrid({ids,onOpen}:{ids:ShortcutId[];onOpen:(id:ShortcutId)=>void}){
 return <View style={s.shortcutGrid}>{ids.map(id=>{
  const item=shortcutLabels[id]
  return <Pressable key={id} accessibilityRole="button" accessibilityLabel={item.label} onPress={()=>{studyTap();onOpen(id)}} style={({pressed})=>[s.shortcut,pressed&&s.pressed]}>
   <View style={s.shortcutIcon}><Icon name={item.icon} size={22} color={light?colors.cyan:item.tint}/></View>
   <Text style={s.shortcutLabel}>{item.label}</Text>
  </Pressable>
 })}</View>
}
export function CampusDashboard({pass,shortcuts,onShortcut,home,online=[],onExam,onNews,displayName,onNavigate,resume=[],onResume}:{
 pass?:ReactNode;shortcuts:ShortcutId[];onShortcut:(id:ShortcutId)=>void;home:ReturnType<typeof useHomeFeed>;online?:HistoryRow[];onExam:(exam?:ExamCatalogueRow)=>void;onNews:(id:string)=>void;displayName:string;onNavigate:(view:CampusView)=>void;resume?:ResumeRow[];onResume?:(row:ResumeRow)=>void}){
 const reduceMotion=useReduceMotion()
 const shortName=(displayName.trim().split(/\s+/)[0]||"student").slice(0,25)
 const primary=onResume&&(resume.find(row=>row.kind==="cbt")??resume.find(row=>row.kind==="guide")??resume.find(row=>row.kind==="offline"&&row.started))
 const next=onResume?resume.filter(row=>row!==primary):[]
 const [hour,setHour]=useState(()=>new Date().getHours())
 useEffect(()=>{const t=setInterval(()=>setHour(new Date().getHours()),60000);return()=>clearInterval(t)},[])
 const recommended=recommendations(online,home.feed?.exams??[])
 const latest=home.feed?.exams.filter(e=>!recommended.includes(e)).slice(0,3)??[]
 const examRow=(exam:ExamCatalogueRow,i:number)=><CampusRow key={exam.id} title={exam.code+" · "+exam.title} body={exam.questions+" questions · "+exam.minutes+" min"+(exam.visual?" · Web":"")} icon="clipboard-text-outline" tint={colors.cyan} divider={i>0}
   onPress={()=>exam.visual?void Linking.openURL("https://tobixfuoye.com.ng/uni/cbt/"+encodeURIComponent(exam.id)).catch(()=>onNavigate("cbt")):onExam(exam)}/>
 return <ScrollView style={s.scroll} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"
   refreshControl={<RefreshControl refreshing={home.busy&&home.reload>0} onRefresh={home.refresh} colors={[colors.cyan]} tintColor={colors.cyan}/>}>
   <View style={s.homeHeading}>
     <Text style={s.eyebrow}>{new Date().toLocaleDateString("en-NG",{weekday:"long",day:"numeric",month:"short"})}</Text>
     <Text accessibilityRole="header" style={s.greeting}>{greeting(hour)+", "+shortName}</Text>
     {pass}
   </View>
   {shortcuts.length>0&&<><View style={s.sectionRow}><Text accessibilityRole="header" style={s.sectionTitle}>Quick access</Text><Pressable accessibilityRole="button" onPress={()=>onNavigate("campus")} style={s.inlineLink}><Text style={s.inlineLinkText}>All campus tools</Text><Icon name="chevron-right" size={16} color={colors.cyan}/></Pressable></View><ShortcutGrid ids={shortcuts} onOpen={onShortcut}/></>}
   <View style={s.hero}>
     <Text style={s.eyebrow}>{primary?"CONTINUE LEARNING":"EXAM PRACTICE"}</Text>
     <Text accessibilityRole="header" style={s.heroTitle}>{primary?.title??"Ready to practise?"}</Text>
     <Text style={s.heroCopy}>{primary?.kind==="guide"?"Chapter "+primary.chapter+" of "+primary.total:primary?.label??"Start a timed CBT or review your attempts."}</Text>
     {primary?.kind==="guide"&&<ReadingProgress chapter={primary.chapter} total={primary.total}/>}
     <CampusPressSurface reduced={reduceMotion} style={s.heroButtonFrame} buttonStyle={s.heroButton} accessibilityRole="button"
       onPress={()=>{studyTap();if(primary&&onResume)onResume(primary);else onNavigate("cbt")}}>
       <Text style={s.heroAction}>{primary?.kind==="guide"?"Continue reading":primary?"Resume practice":"Open CBT"}</Text>
     </CampusPressSurface>
   </View>
   {next.length>0&&<View style={s.group}>
     {next.map((row,i)=><CampusRow key={row.kind+row.id} title={row.title} body={row.label} icon={row.kind==="guide"?"book-open-outline":row.kind==="offline"?"download-outline":"timer-outline"} tint={colors.cyan} divider={i>0} onPress={()=>onResume?.(row)}/>)}
   </View>}
   <StudyHome/>
   {!home.feed&&home.busy&&<StudySkeleton label="Finding new exams…" rows={1}/>}
   {!!recommended.length&&<><Text style={s.sectionTitle}>More from your courses</Text><View style={s.group}>{recommended.map(examRow)}</View></>}
   {!!latest.length&&<><Text style={s.sectionTitle}>Latest CBT sets</Text><View style={s.group}>{latest.map(examRow)}</View></>}
   {!!home.feed?.news.length&&<><Text style={s.sectionTitle}>Campus announcements</Text><View style={s.group}>
     {home.feed.news.slice(0,3).map((n,i)=><CampusRow key={n.id} title={n.title} body={n.label||"Read announcement"} icon="bullhorn-outline" tint={colors.cyan} divider={i>0} onPress={()=>onNews(n.id)}/>)}
   </View></>}
   {home.feed?.failed&&<Text style={s.small}>Some updates are unavailable. Pull down to refresh.</Text>}
 </ScrollView>
}

export function ReadingProgress({chapter,total}:{chapter:number;total:number}){
 const value=Math.min(chapter,total)
 return <View accessibilityRole="progressbar" accessibilityLabel="Reading position" accessibilityValue={{min:0,max:total,now:value}} style={s.progress}>
   <View style={[s.progressFill,{width:`${value/total*100}%`}]}/>
 </View>
}
export function CampusOverview({sponsor,shortcuts,onShortcut}:{
 sponsor?:ReactNode;shortcuts:ShortcutId[];onShortcut:(id:ShortcutId)=>void
}){
 const groups:{title:string;ids:ShortcutId[]}[]=[
  {title:"Study together",ids:["tobix-ai","study-partners","weekly-cbt"]},
  {title:"Campus life",ids:["news","talk","anonymous-talk","marketplace","drops"]},
  {title:"Housing",ids:["housing","roommates","housing-payments"]},
 ]
 return <CampusPage>
   {groups.map(group=>{
    const ids=group.ids.filter(id=>shortcuts.includes(id))
    return ids.length?<View key={group.title} style={{gap:9}}><Text accessibilityRole="header" style={s.sectionTitle}>{group.title}</Text><ShortcutGrid ids={ids} onOpen={onShortcut}/></View>:null
   })}
   {sponsor}
 </CampusPage>
}
function CampusRow({title,body,icon,tint,divider,onPress}:{title:string;body:string;icon:Symbol;tint:string;divider:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>[s.row,divider&&s.divider,pressed&&s.pressed]}>
   <View style={s.symbolSmall}><Icon name={icon} size={21} color={tint}/></View>
   <View style={s.headText}><Text style={s.cardTitle}>{title}</Text><Text style={s.small}>{body}</Text></View>
   <Icon name="chevron-right" size={22} color={colors.muted}/>
 </Pressable>
}
export function CampusDock({view,onNavigate,enabledTabs}:{view:CampusView;onNavigate:(view:CampusView)=>void;enabledTabs?:readonly CampusTab[]}){
 const [width,setWidth]=useState(0), reduce=useReduceMotion()
 const x=useRef(new Animated.Value(0)).current
 const active=tabForView(view)
 useEffect(()=>{
   const next=tabOffset(active,width)
   if(reduce){x.setValue(next);return}
   const motion=Animated.timing(x,{toValue:next,duration:190,easing:Easing.out(Easing.cubic),useNativeDriver:true})
   motion.start()
   return()=>motion.stop()
 },[x,width,active,reduce])
 return <View style={s.dockFrame}>
   <View accessibilityRole="tabbar" style={s.dock} onLayout={e=>setWidth(e.nativeEvent.layout.width)}>
     {width>0&&<Animated.View pointerEvents="none" style={[s.indicator,{width:width/campusTabs.length,transform:[{translateX:x}]}]}><View style={s.indicatorFill}/></Animated.View>}
     {campusTabs.map(tab=><Pressable key={tab} accessibilityRole="tab" accessibilityLabel={navLabels[tab]} aria-selected={active===tab} disabled={!!enabledTabs&&!enabledTabs.includes(tab)} accessibilityState={{selected:active===tab,disabled:!!enabledTabs&&!enabledTabs.includes(tab)}} onPress={()=>{if(enabledTabs&&!enabledTabs.includes(tab))return;if(active!==tab)studyTap();onNavigate(tab)}} style={({pressed})=>[s.tab,pressed&&s.pressed,enabledTabs&&!enabledTabs.includes(tab)&&{opacity:.45}]}>
       <Icon name={navIcons[tab]} size={21} color={active===tab?colors.cyan:colors.muted}/>
       <Text style={[s.tabLabel,active===tab&&s.tabSelected]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.82}>{navLabels[tab]}</Text>
     </Pressable>)}
   </View>
 </View>
}
const s=StyleSheet.create({
 head:{width:"100%",maxWidth:660,alignSelf:"center",flexDirection:"row",alignItems:"center",gap:7,paddingHorizontal:16,paddingVertical:9},
 headText:{flex:1,minWidth:0,gap:3}, brand:{color:colors.ink,...type.cardTitle},headerMark:{width:38,height:38,borderRadius:15,alignItems:"center",justifyContent:"center",backgroundColor:colors.panel},
 iconButton:{width:44,height:44,borderRadius:radius.control,backgroundColor:colors.panel,borderWidth:1,borderColor:colors.line,alignItems:"center",justifyContent:"center"},
 scroll:{flex:1},page:{width:"100%",maxWidth:640,alignSelf:"center",paddingHorizontal:19,paddingTop:18,paddingBottom:18,gap:15},
 homeHeading:{gap:4},greeting:{...type.screen,fontSize:26,lineHeight:33,color:colors.ink},
 sectionRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:5},
 inlineLink:{minHeight:44,flexDirection:"row",alignItems:"center",gap:2},inlineLinkText:{...type.small,color:colors.cyan,fontWeight:"700"},
 shortcutGrid:{flexDirection:"row",flexWrap:"wrap",gap:8},
 shortcut:{flexBasis:"31%",flexGrow:0,minHeight:84,paddingVertical:9,paddingHorizontal:5,alignItems:"center",justifyContent:"center",gap:5,backgroundColor:colors.panel,borderRadius:radius.control},
 shortcutIcon:{width:34,height:34,borderRadius:12,backgroundColor:colors.cyanDim,alignItems:"center",justifyContent:"center"},
 shortcutLabel:{...type.small,fontWeight:"700",textAlign:"center",color:colors.ink},
 headingRow:{flexDirection:"row",alignItems:"center",gap:10},eyebrow:{color:colors.cyan,fontSize:10,letterSpacing:1.6,fontWeight:"900"},
 heading:{color:colors.ink,...type.screen},copy:{color:colors.muted,...type.body},
 hero:{...surface.highlight,padding:12,gap:5},
 heroTitle:{color:colors.ink,...type.section},heroCopy:{color:colors.muted,...type.small},
 heroButtonFrame:{marginTop:5,alignSelf:"stretch"},heroButton:{minHeight:45,borderRadius:99,paddingHorizontal:14,backgroundColor:colors.cyan,alignItems:"center",justifyContent:"center"},
 heroAction:{color:colors.darkInk,...type.button,textAlign:"center"},
 sectionTitle:{color:colors.ink,...type.section},
 
 progress:{height:5,marginVertical:3,borderRadius:99,overflow:"hidden",backgroundColor:colors.line},
 progressFill:{height:5,borderRadius:99,backgroundColor:colors.cyan},
 symbol:{width:47,height:47,borderRadius:17,alignItems:"center",justifyContent:"center",backgroundColor:colors.cyanDim},
 symbolSmall:{width:37,height:37,borderRadius:13,alignItems:"center",justifyContent:"center",backgroundColor:colors.cyanDim},
 cardTitle:{color:colors.ink,...type.cardTitle},small:{color:colors.muted,...type.small},
 group:{...surface.card,overflow:"hidden"},
 row:{flexDirection:"row",alignItems:"center",minHeight:65,paddingHorizontal:12,paddingVertical:10,gap:11},
 divider:{borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:colors.line},pressed:{opacity:.72},
 dockFrame:{paddingHorizontal:14,paddingTop:7,paddingBottom:8,width:"100%",maxWidth:655,alignSelf:"center",backgroundColor:colors.bg},
 dock:{height:62,borderRadius:32,position:"relative",flexDirection:"row",backgroundColor:colors.panel,borderWidth:1,borderColor:colors.line,borderTopColor:"#4B6D77",elevation:5,overflow:"hidden"},
 indicator:{position:"absolute",left:0,top:4,bottom:4,alignItems:"center",justifyContent:"center"},
 indicatorFill:{width:47,height:47,borderRadius:24,backgroundColor:"rgba(80,180,191,.16)",borderColor:"#336573",borderWidth:1,alignItems:"center"},
 tab:{flex:1,minWidth:0,justifyContent:"center",alignItems:"center",gap:3,paddingHorizontal:3},
 tabLabel:{fontSize:11,color:colors.muted,fontWeight:"700"},tabSelected:{color:colors.cyan,fontWeight:"900"},
})
