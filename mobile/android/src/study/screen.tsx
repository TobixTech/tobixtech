import { usePlanLimit } from "../account/limit-modal"
import { Reader } from "./reader"
import { useSQLiteContext } from "expo-sqlite"
import { useFocusEffect } from "expo-router"
import { useCallback,useEffect,useRef,useState,type ComponentRef } from "react"
import { Pressable,ScrollView,StyleSheet,Text,TextInput,View } from "react-native"
import { StudySkeleton } from "../study-progress/skeleton"
import {Bookmark} from "../study-progress/bookmarks"
import { useLearningClock,useStudyActivity } from "../study-progress/activity"
import { studyTap } from "../study-progress/haptics"
import { colors, surface, type } from "../theme"
import { Icon } from "../ui"
import { ReadingProgress, ScreenHeading } from "../campus/dashboard"
import { readValue,writeValue } from "../local"
import { addSavedGuide,decodeSavedGuides,decodeStudyProgress,rememberChapter,resumeChapter,matchStudyChapter,savedGuideKey,studyMatches,studyProgressKey,
 type Guide,type GuideCard,type StudyProgress,type StudyTransport } from "./model"

export function StudyLibrary({transport,offlineOnly=false,initialId,initialTopic,initialCourse,ask,practise}:{ask?:(draft:string)=>void;practise?:(code:string)=>void;initialCourse?:string;transport?:StudyTransport;offlineOnly?:boolean;initialId?:string;initialTopic?:string}){
 const showLimit=usePlanLimit()
 const db=useSQLiteContext(), view=useRef<ComponentRef<typeof ScrollView>>(null)
 const [catalog,setCatalog]=useState<GuideCard[]>([]),[saved,setSaved]=useState<Guide[]>([])
 const [mode,setMode]=useState<"library"|"offline">(offlineOnly?"offline":"library")
 const studyActivity=useStudyActivity()
 const [studied,setStudied]=useState<string[]>([])
 const [active,setActive]=useState<Guide|null>(null),[chapter,setChapter]=useState(0)
 useEffect(()=>{
   if(!studyActivity||!active)return
   let live=true
   setStudied([])
   void db.getAllAsync<{event:string}>("SELECT DISTINCT event FROM study_activity WHERE account=? AND event LIKE ?",studyActivity.account,"chapter:"+active.id+":%").then(rows=>{
     if(live)setStudied(rows.map(r=>r.event))
   }).catch(()=>{})
   return()=>{live=false}
 },[db,active?.id,studyActivity?.revision,studyActivity?.account])
 const touch=useLearningClock(!!active)
 const [storageReady,setStorageReady]=useState(false),[storageError,setStorageError]=useState(false)
 const [listing,setListing]=useState(false),[listError,setListError]=useState(false),[next,setNext]=useState<number|null>(null)
 const [opening,setOpening]=useState(false),[saving,setSaving]=useState(false)
 const [message,setMessage]=useState(""),[revision,refresh]=useState(0)
 const [search,setSearch]=useState(initialCourse??""),[remoteSearch,setRemoteSearch]=useState(initialCourse??"")
 const [chaptersOpen,setChaptersOpen]=useState(false)
 const alive=useRef(true),progress=useRef<StudyProgress[]>([])
 const openRequest=useRef<AbortController|null>(null),listRequest=useRef<AbortController|null>(null)
 const saveFlight=useRef(false), progressWrites=useRef(Promise.resolve())
 const isOffline=offlineOnly||mode==="offline"||!transport

 useEffect(()=>{
   alive.current=true
   return()=>{alive.current=false;openRequest.current?.abort();listRequest.current?.abort()}
 },[])
 useFocusEffect(useCallback(()=>{
   let focused=true
   void progressWrites.current.then(()=>Promise.all([readValue(db,savedGuideKey),readValue(db,studyProgressKey)])).then(([guides,chapters])=>{
     if(focused&&!saveFlight.current){
       setSaved(decodeSavedGuides(guides));progress.current=decodeStudyProgress(chapters);setStorageError(false)
     }
   },()=>{if(focused)setStorageError(true)}).finally(()=>{if(focused)setStorageReady(true)})
   return()=>{focused=false}
 },[db]))
 useEffect(()=>{
   if(isOffline||!transport?.listPage)return
   const t=setTimeout(()=>setRemoteSearch(search.trim()),300)
   return()=>clearTimeout(t)
 },[search,transport,isOffline])
 const list=useCallback(async(offset:number)=>{
   if(!transport)return
   listRequest.current?.abort()
   const controller=new AbortController();listRequest.current=controller
   setListing(true);setListError(false)
   const signal=controller.signal
   try{
     const page=transport.listPage?await transport.listPage(remoteSearch,offset,signal):{items:await transport.list(signal),nextOffset:null}
     if(signal.aborted||!alive.current)return
     setCatalog(prev=>{
       if(!offset)return page.items
       const all=new Map(prev.map(row=>[row.id,row]))
       for(const row of page.items)all.set(row.id,row)
       return [...all.values()]
     })
     setNext(page.nextOffset)
   }catch{if(!signal.aborted&&alive.current)setListError(true)}
   finally{if(!signal.aborted&&alive.current)setListing(false)}
 },[transport,remoteSearch])
 useEffect(()=>{
   if(isOffline){setListing(false);return}
   setCatalog([]);setNext(null)
   void list(0)
   return()=>listRequest.current?.abort()
 },[list,isOffline,revision])

 function show(guide:Guide,savedFallback=false,topic?:string){
   const matched=topic?matchStudyChapter(guide.chapters,topic):undefined
   const resumed=matched??resumeChapter(guide,progress.current)
   setActive(guide);setChapter(resumed);setChaptersOpen(!!topic&&matched===undefined)
   saveReadingPosition(guide,resumed)
   setMessage(topic&&matched===undefined?"Choose the chapter that covers this question.":savedFallback?"You’re reading the copy saved on this phone.":"")
   view.current?.scrollTo({y:0,animated:false})
 }
 async function open(row:GuideCard,download=false,topic?:string){
   if(openRequest.current)return
   const cached=saved.find(g=>g.id===row.id)
   if(isOffline){if(cached)show(cached,false,topic);return}
   if(!transport)return
   const controller=new AbortController();openRequest.current=controller
   setOpening(true);setMessage("")
   try{
     const guide=await transport.get(row.id,controller.signal,download)
     if(!controller.signal.aborted&&alive.current){
       if(download)await changeSave(guide,false)
       else show(guide,false,topic)
     }
   }catch{
     if(!controller.signal.aborted&&alive.current){
       if(cached&&!download)show(cached,true,topic)
       else setMessage(download?"Couldn’t download the guide. Check your connection and try again.":"Couldn’t open the guide. Check your connection and try again.")
     }
   }finally{
     if(openRequest.current===controller){openRequest.current=null;if(alive.current)setOpening(false)}
   }
 }
 useEffect(()=>{if(initialId&&storageReady){void open({id:initialId,title:"Shared guide",code:"",summary:""},false,initialTopic)}},[initialId,initialTopic,storageReady])
 function saveReadingPosition(guide:Guide,n:number){
   const nextProgress=rememberChapter(progress.current,guide,n)
   progress.current=nextProgress
   const save=progressWrites.current.then(async()=>{
     if(alive.current)await writeValue(db,studyProgressKey,JSON.stringify(nextProgress))
   })
   progressWrites.current=save.catch(()=>{if(alive.current)setMessage("Couldn’t save your reading position.")})
 }
 function navigateChapter(n:number){
   if(active?.limited&&n>=active.chapters.length&&showLimit){
     showLimit({kind:"study",confirmed:true,download:storageReady&&!storageError&&!saving?()=>void (downloaded?show(saved.find(g=>g.id===active.id)??active):open(active,true)):undefined});return
   }
   if(!active||!active.chapters[n])return
   setChapter(n);setChaptersOpen(false);saveReadingPosition(active,n)
   view.current?.scrollTo({y:0,animated:false})
 }
 async function changeSave(guide:Guide,remove:boolean){
   if(!remove&&guide.limited){setMessage("The full guide couldn’t be downloaded. Your saved copy is unchanged.");return}
   if(saveFlight.current||!storageReady||storageError)return
   saveFlight.current=true;setSaving(true);setMessage("")
   try{
     // Read again in case Settings cleared the downloads while Study stayed mounted.
     const current=decodeSavedGuides(await readValue(db,savedGuideKey))
     if(!alive.current)return
     const downloads=remove?current.filter(g=>g.id!==guide.id):addSavedGuide(current,guide)
     await writeValue(db,savedGuideKey,JSON.stringify(downloads))
     if(alive.current){
       setSaved(downloads)
       if(remove&&isOffline){setActive(null);setChaptersOpen(false)}
       setMessage(remove?"Removed from offline downloads.":"Downloaded. You can read every chapter without internet.")
     }
   }catch(e){
     if(alive.current)setMessage(e instanceof Error&&e.message==="Offline guide limit reached"?
       "Your offline library is full. Remove a download before saving another.":"Couldn’t update downloads. Please try again.")
   }finally{saveFlight.current=false;if(alive.current)setSaving(false)}
 }
 const all=isOffline?saved:catalog
 const rows=all.filter(row=>!isOffline&&transport?.listPage?true:studyMatches(row,search))
 const current=active?.chapters[chapter]
 const downloaded=!!active&&saved.some(g=>g.id===active.id)
 const switchMode=(v:"library"|"offline")=>{
   openRequest.current?.abort();openRequest.current=null;setOpening(false);setMode(v);setSearch("");setRemoteSearch("");setMessage("")
   if(v==="offline"&&!saveFlight.current)void readValue(db,savedGuideKey).then(raw=>{if(alive.current)setSaved(decodeSavedGuides(raw))},()=>{if(alive.current)setStorageError(true)})
 }
 return <ScrollView onTouchStart={touch} ref={view} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
  <ScreenHeading overline="TOBIXFUOYE · STUDY" title={active?.title??(offlineOnly?"Offline study":"Study library")}
   copy={active?undefined:offlineOnly?"Read the guides downloaded on this phone.":"Search the library and download complete guides to read without internet."} icon="book-open-variant"/>
  {active&&current?<>
    <Action label="‹ Back to guides" call={()=>{setActive(null);setMessage("");setChaptersOpen(false)}} disabled={saving}/>
    <View style={s.row}>
      <View style={s.pill}><Text style={s.eyebrow}>{active.code} · {chapter+1} / {active.chapters.length}</Text></View>
      {downloaded&&<View style={s.pill}><Icon name="check-circle-outline" color={colors.cyan} size={15}/><Text style={s.eyebrow}>Saved offline</Text></View>}
    </View>
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>{current.title}</Text>
      <Reader key={active.id+":"+chapter} body={current.body} storage={studyActivity?"notes:"+studyActivity.account+":"+active.id+":"+chapter:undefined}/>
      {ask&&<Action label="Explain this topic with TobixAI" call={()=>ask(("Explain "+current.title+" from "+active.code+" with a worked example and a revision question.").slice(0,400))}/>}
      {practise&&<Action label={"Practise "+active.code+" CBT"} call={()=>practise(active.code)}/>}
    </View>
    {studyActivity&&<Bookmark key={active.id+":"+chapter} id={"chapter:"+active.id+":"+chapter} label={active.code+" · "+current.title} body={current.body}/>}
    {studyActivity&&<Action label={studied.includes("chapter:"+active.id+":"+chapter)?"Studied · Log revision":"Mark chapter studied"} call={()=>{
      void studyActivity.record("chapter:"+active.id+":"+chapter).then(ok=>{
        if(!alive.current)return
        if(ok)studyTap()
        setMessage(ok?"Chapter counted towards today’s goal.":"Couldn’t save study progress. Try again.")
      })
    }}/>}
    <View style={s.row}>
      <Action label="Previous" call={()=>navigateChapter(chapter-1)} disabled={chapter===0}/>
      <Action label={chaptersOpen?"Hide chapters":"Chapters"} call={()=>setChaptersOpen(v=>!v)} selected={chaptersOpen}/>
      <Action label={active.limited&&chapter===active.chapters.length-1&&showLimit?"More chapters":"Next"} call={()=>navigateChapter(chapter+1)} disabled={chapter===active.chapters.length-1&&!(active.limited&&showLimit)}/>
    </View>
    {chaptersOpen&&<View style={s.card}>{active.chapters.map((c,i)=><Action key={i}
      label={(studied.includes("chapter:"+active.id+":"+i)?"✓ ":"")+(i+1)+". "+c.title} call={()=>navigateChapter(i)} selected={chapter===i}/>)}</View>}
    {active.limited&&<Text style={s.eyebrow}>Online preview · Full offline guides remain free.</Text>}
    <Action label={saving?"Saving…":downloaded?"Remove download":"Download for offline"}
     call={()=>void (active.limited&&!downloaded?open(active,true):changeSave(active,downloaded))} disabled={saving||!storageReady||storageError}/>
  </>:<>
    {!offlineOnly&&!!transport&&<View style={s.segments}>
      <Action label="Online library" call={()=>switchMode("library")} selected={!isOffline} segment/>
      <Action label={"Saved offline ("+saved.length+")"} call={()=>switchMode("offline")} selected={isOffline} segment/>
    </View>}
    <View style={s.searchBox}>
      <Icon name="magnify" size={20} color={colors.muted}/>
      <TextInput value={search} onChangeText={setSearch} accessibilityLabel="Search study guides" placeholder={isOffline?"Search downloads":"Search by course code or title"}
       placeholderTextColor={colors.muted} style={s.search} autoCorrect={false} maxLength={80}/>
    </View>
    {(opening||(!isOffline&&listing&&!catalog.length)||(isOffline&&!storageReady))&&
     <StudySkeleton label={opening?"Loading guide…":isOffline?"Reading downloads…":"Loading study guides…"}/>}
    {isOffline&&storageError&&<Text style={s.muted}>Couldn’t read your offline downloads.</Text>}
    {!isOffline&&listError&&<View style={s.card}>
      <Text style={s.muted}>The online library couldn’t load. Downloaded guides are still available offline.</Text>
      <View style={s.row}><Action label="Try again" call={()=>refresh(v=>v+1)}/><Action label="Open downloads" call={()=>switchMode("offline")}/></View>
    </View>}
    {!rows.length&&!opening&&!listing&&!listError&&storageReady&&(!isOffline||!storageError)&&<Text style={s.muted}>
      {search.trim()?"No study guides match this search.":isOffline?"No downloads yet. Open a guide online and choose Download for offline.":"No guides are available yet."}
    </Text>}
    {rows.map(row=>{
      const local=saved.find(g=>g.id===row.id),last=progress.current.find(p=>p.id===row.id)
      const total=local?.chapters.length??last?.chapterCount
      return <View key={row.id} style={s.listCard}>
        <Pressable accessibilityRole="button" disabled={opening} onPress={()=>void open(row)} style={s.itemText}>
          <Text style={s.eyebrow}>{row.code}{local?" · OFFLINE":""}</Text>
          <Text style={s.title}>{row.title}</Text>
          {last&&total?<><Text style={s.muted}>Chapter {last.chapter+1} of {total}</Text>
            <ReadingProgress chapter={last.chapter+1} total={total}/></>:
            !!row.summary&&<Text numberOfLines={2} style={s.muted}>{row.summary}</Text>}
        </Pressable>
        {local?<View accessible accessibilityLabel="Saved offline" style={s.cardIcon}><Icon name="check" size={19} color={colors.cyan}/></View>:
          <Pressable accessibilityRole="button" accessibilityLabel={"Download "+row.title} disabled={opening||saving||!storageReady||storageError}
            style={({pressed})=>[s.cardIcon,pressed&&{opacity:.72}]} onPress={()=>void open(row,true)}>
            <Icon name="download-outline" size={19} color={colors.cyan}/>
          </Pressable>}
      </View>
    })}
    {!isOffline&&next!==null&&<Action label={listing?"Loading more…":"Load more guides"} call={()=>void list(next)} disabled={listing}/>}
  </>}
  {!!message&&<Text accessibilityLiveRegion="polite" style={s.muted}>{message}</Text>}
 </ScrollView>
}
function Action({label,call,disabled=false,selected=false,segment=false}:{label:string;call:()=>void;disabled?:boolean;selected?:boolean;segment?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled,selected}} onPress={call} disabled={disabled}
  style={[s.action,segment&&s.segment,selected&&s.selected,disabled&&{opacity:.5}]}><Text style={s.actionText}>{label}</Text></Pressable>
}
const s=StyleSheet.create({
 content:{width:"100%",maxWidth:640,alignSelf:"center",padding:18,gap:14},
 eyebrow:{color:colors.cyan,fontSize:11,fontWeight:"800",letterSpacing:1.05},
 segments:{flexDirection:"row",gap:5,padding:4,borderRadius:99,backgroundColor:colors.panel,borderWidth:1,borderColor:colors.line},
 segment:{flex:1,minWidth:0,alignSelf:"stretch",alignItems:"center",borderColor:"transparent"},
 searchBox:{...surface.input,minHeight:48,paddingHorizontal:14,flexDirection:"row",alignItems:"center",gap:9},
 search:{flex:1,minHeight:46,color:colors.ink,...type.body},
 cardIcon:{width:44,height:44,borderRadius:22,borderWidth:1,borderColor:colors.line,alignItems:"center",justifyContent:"center"},
 listCard:{flexDirection:"row",alignItems:"center",gap:11,padding:15,...surface.card},
 title:{color:colors.ink,...type.cardTitle},itemText:{flex:1,gap:4},
 muted:{color:colors.muted,lineHeight:21},reading:{color:colors.ink,lineHeight:28,fontSize:17},
 row:{flexDirection:"row",flexWrap:"wrap",gap:8},
 pill:{flexDirection:"row",alignItems:"center",gap:5,borderRadius:99,paddingVertical:7,paddingHorizontal:11,backgroundColor:colors.cyanDim},
 card:{...surface.card,gap:12,padding:17},
 action:{minHeight:44,alignSelf:"flex-start",justifyContent:"center",paddingHorizontal:14,borderRadius:999,borderWidth:1,borderColor:colors.line},
 selected:{borderColor:colors.cyan,backgroundColor:colors.cyanDim},actionText:{color:colors.cyan,fontWeight:"800",textAlign:"center"},
})
