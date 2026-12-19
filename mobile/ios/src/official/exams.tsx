import {ExamActions} from "../share/exam-actions"
import type {OfflineCbtRequest} from "../offline-cbt/model"
import { useEffect,useRef,useState,type ReactNode } from "react"
import { FlatList,Linking,Modal,Pressable,StyleSheet,Text,TextInput,View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { StudyLibrary } from "../study/screen"
import type { StudyTransport } from "../study/model"
import { StudySkeleton } from "../study-progress/skeleton"
import { Button,Icon } from "../ui"
import { colors, surface, type } from "../theme"
import {useReduceMotion} from "../campus/screen-motion"
import { ScreenHeading } from "../campus/dashboard"
import type { AttemptTransport } from "../cbt/screen"
import { NativeAttempt } from "../cbt/screen"
import { appendCatalogue,type ExamCataloguePage,type ExamCatalogueQuery,type ExamCatalogueRow,type ExamCatalogueSort } from "../cbt/catalogue"
import type { SchoolExam } from "./gateway"
import { schoolOrigin } from "./gateway"

export type ExamCatalog={list:(signal:AbortSignal)=>Promise<SchoolExam[]>;page?:(query:ExamCatalogueQuery,signal:AbortSignal)=>Promise<ExamCataloguePage>;attempt:(id:string)=>AttemptTransport;study?:StudyTransport}
type DisplayExam=SchoolExam|ExamCatalogueRow
const safeText=(value:string)=>value.replace(/[^\p{L}\p{N} &'.-]/gu,"")
const sorts:ReadonlyArray<{id:ExamCatalogueSort;label:string}>=[{id:"newest",label:"Newest"},{id:"course",label:"A–Z"},{id:"questions",label:"Most questions"}]
export function OfficialExams({catalog,account,offline,tools,resume,extra,initial,initialCourse}:{initialCourse?:string;initial?:ExamCatalogueRow;catalog:ExamCatalog;account?:string;offline?:OfflineCbtRequest;tools?:ReactNode;resume?:{title:string;onPress:()=>void};extra?:ReactNode}){
  const reduce=useReduceMotion()
  const [guide,setGuide]=useState<{id:string;topic?:string}|null>(null)
  const [rows,setRows]=useState<DisplayExam[]|null>(null),[choice,setChoice]=useState<{exam:DisplayExam;transport:AttemptTransport}|null>(()=>initial?{exam:initial,transport:catalog.attempt(initial.id)}:null)
  const [failed,setFailed]=useState(false),[moreFailed,setMoreFailed]=useState(false),[tryCount,retry]=useState(0)
  const [search,setSearch]=useState(initialCourse??""),[department,setDepartment]=useState(""),[level,setLevel]=useState(""),[semester,setSemester]=useState("")
  const [sort,setSort]=useState<ExamCatalogueSort>("newest"),[filters,setFilters]=useState(false)
  const [next,setNext]=useState<number|null>(null),[loadingMore,setLoadingMore]=useState(false)
  const current=useRef<AbortController|null>(null),more=useRef<AbortController|null>(null)
  const remote=!!catalog.page
  const showList=!choice
  useEffect(()=>{
    if(!showList&&initial&&!rows)return
    const ctrl=new AbortController()
    current.current=ctrl
    more.current?.abort();more.current=null
    setFailed(false);setMoreFailed(false);setRows(null);setNext(null);setLoadingMore(false)
    const timer=setTimeout(()=>{
      const req=catalog.page?catalog.page({search,department,level,semester,sort},ctrl.signal):catalog.list(ctrl.signal).then(rows=>({rows,nextOffset:null}))
      void req.then(v=>{if(!ctrl.signal.aborted){setRows(v.rows);setNext(v.nextOffset)}},()=>{if(!ctrl.signal.aborted)setFailed(true)})
    },remote?240:0)
    return()=>{ctrl.abort();clearTimeout(timer);more.current?.abort()}
  },[catalog,tryCount,initial&&showList,remote,remote?search:"",department,level,semester,sort])
  async function loadMore(){
    if(next===null||!catalog.page||more.current||current.current?.signal.aborted)return
    const ctrl=new AbortController()
    more.current=ctrl;setLoadingMore(true);setMoreFailed(false)
    try{
      const page=await catalog.page({search,department,level,semester,sort,offset:next},ctrl.signal)
      if(!ctrl.signal.aborted){
        if(page.nextOffset!==null&&page.nextOffset<=next)throw new Error("Invalid catalogue offset")
        setRows(previous=>appendCatalogue(previous??[],page.rows));setNext(page.nextOffset)
      }
    }catch{if(!ctrl.signal.aborted)setMoreFailed(true)}
    finally{if(more.current===ctrl){more.current=null;setLoadingMore(false)}}
  }
  const openSite=(id="")=>void Linking.openURL(schoolOrigin+"/exam-practice"+(id?"/exams/"+encodeURIComponent(id):"")).catch(()=>{})
  const guideButtons=(exam:DisplayExam,topic?:string)=>{
    if(!catalog.study||!("studyGuides" in exam)||!exam.studyGuides?.length)return undefined
    const guides=exam.studyGuides
    return <View style={s.stack}>{guides.map(guide=><Button key={guide.id} icon="book-open-outline" style={s.secondary} label={topic?(guides.length===1?"Study this topic":"Study topic in "+guide.title):guides.length===1?"Read study guide":guide.title} onPress={()=>setGuide({id:guide.id,topic})}/>)}</View>
  }
  const reader=catalog.study&&guide?<Modal animationType={reduce?"none":"slide"} visible onRequestClose={()=>setGuide(null)}>
    <SafeAreaView style={s.reader}>
      <View style={s.back}><Button label="Back to CBT" onPress={()=>setGuide(null)}/></View>
      <StudyLibrary key={guide.id} transport={catalog.study} initialId={guide.id} initialTopic={guide.topic}/>
    </SafeAreaView>
  </Modal>:null
  if(choice)return <View style={s.flex}>
    <View style={s.back}><Button label="Back to exam catalogue" onPress={()=>setChoice(null)}/></View>
    <NativeAttempt key={choice.exam.id} transport={choice.transport} title={choice.exam.title} onOpenWebsite={()=>openSite(choice.exam.id)} studyActions={guideButtons(choice.exam)} reviewStudy={catalog.study&&"studyGuides" in choice.exam&&choice.exam.studyGuides?.length?{transport:catalog.study,guides:choice.exam.studyGuides,open:(id,topic)=>setGuide({id,topic})}:undefined} renderStudyTopic={(_,topic)=>guideButtons(choice.exam,topic)}/>
    {reader}
  </View>
  const key=search.trim().toLowerCase().replace(/\s+/g,"")
  const visible=remote?rows:(rows??[]).filter(r=>(r.code+r.title).toLowerCase().replace(/\s+/g,"").includes(key))
  return <><FlatList data={visible??[]} keyExtractor={exam=>exam.id} keyboardShouldPersistTaps="handled" initialNumToRender={8} contentContainerStyle={s.list}
    ListHeaderComponent={<View style={s.stack}>
      <ScreenHeading overline="CBT" title="Exam practice"/>
      {tools}
      {extra}
      <View style={s.searchBox}><Icon name="magnify" size={20} color={colors.muted}/>
        <TextInput accessibilityLabel="Search exam sets" autoCorrect={false} value={search} maxLength={75} onChangeText={v=>setSearch(safeText(v))} placeholder="Search course code or name" style={s.searchInput} placeholderTextColor={colors.muted}/>
      </View>
      {remote&&<>
        <View style={s.wrap}>
          {sorts.map(x=><Pill key={x.id} active={sort===x.id} label={x.label} onPress={()=>setSort(x.id)}/>)}
          <Pill active={filters||!!(department||level||semester)} label={filters?"Hide filters":"Filters"} onPress={()=>setFilters(f=>!f)}/>
        </View>
        {filters&&<View style={s.filter}>
          <TextInput accessibilityLabel="Department filter" value={department} onChangeText={v=>setDepartment(safeText(v))} maxLength={75} placeholder="Department, e.g. Accounting" style={s.search} placeholderTextColor={colors.muted}/>
          <Text style={s.code}>LEVEL</Text><View style={s.wrap}>{["","100","200","300","400","500","600"].map(v=><Pill key={v} label={v||"All"} active={v===level} onPress={()=>setLevel(v)}/>)}</View>
          <Text style={s.code}>SEMESTER</Text><View style={s.wrap}>{["","first","second"].map(v=><Pill key={v} label={v==="first"?"First":v==="second"?"Second":"All semesters"} active={v===semester} onPress={()=>setSemester(v)}/>)}</View>
          {!!(department||level||semester)&&<Pill label="Clear filters" onPress={()=>{setDepartment("");setLevel("");setSemester("")}}/>}
        </View>}
      </>}
      {resume&&<View style={s.resume}><View style={s.resumeText}>
        <Text style={s.code}>RESUME ATTEMPT</Text><Text style={s.title}>{resume.title}</Text>
      </View><Button solid label="Resume" onPress={resume.onPress} style={s.secondary}/></View>}
      {!!visible?.length&&<Text style={s.muted}>{visible.length} {visible.length===1?"set":"sets"}{next!==null?" loaded":""}</Text>}
    </View>}
    renderItem={({item:exam})=>{
      const primary=<Button solid={!exam.frozen} style={s.secondary} label={exam.frozen?"Resume existing attempt":exam.visual?"Open figures on TobixFuoye":"Open exam"} onPress={()=>exam.visual?openSite(exam.id):setChoice({exam,transport:catalog.attempt(exam.id)})}/>
      return <View style={s.card}>
        <View style={s.wrap}>
          <Text style={s.code}>{exam.code}{"level" in exam&&exam.level?" · "+exam.level+" LEVEL":""}</Text>
          {exam.frozen&&<Text style={s.frozen}>FROZEN</Text>}
        </View>
        <Text style={s.title}>{exam.title}</Text>
        {"questions" in exam&&<Text style={s.muted}>{[exam.questions+" questions",exam.minutes>0?exam.minutes+" min":null,exam.semester?exam.semester[0].toUpperCase()+exam.semester.slice(1)+" semester":null].filter(Boolean).join(" · ")}</Text>}
        {"department" in exam&&!!exam.department&&<Text style={s.muted}>{exam.department}</Text>}
        {exam.frozen&&<Text style={s.muted}>No new attempts. You can resume an existing attempt.</Text>}
        {account?<ExamActions key={exam.id} examId={exam.id} courseCode={exam.code} account={account} request={offline} primary={primary}/>:primary}
        {guideButtons(exam)}
      </View>
    }}
    ListEmptyComponent={failed?<View style={s.stack}><Text style={s.muted}>Couldn’t load the exam catalogue.</Text><Button label="Try again" onPress={()=>retry(n=>n+1)}/></View>:rows===null?<StudySkeleton label="Loading exam practice…" rows={3}/>:<Text style={s.muted}>No published sets match this search.</Text>}
    ListFooterComponent={<View style={s.stack}>
      {moreFailed&&<Text style={s.muted}>Couldn’t load more sets. Try again when connected.</Text>}
      {next!==null&&<Button label={loadingMore?"Loading…":moreFailed?"Retry loading more":"Load more sets"} disabled={loadingMore} onPress={()=>void loadMore()}/>}
      <Button label="See exam practice on TobixFuoye" onPress={()=>openSite()}/>
    </View>}
  />{reader}</>
}
function Pill({label,active=false,onPress}:{label:string;active?:boolean;onPress:()=>void}){
  return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={[s.pill,active&&s.selected]}>
    <Text style={[s.pillText,active&&s.selectedText]}>{label}</Text>
  </Pressable>
}
const s=StyleSheet.create({
  reader:{flex:1,backgroundColor:colors.bg},flex:{flex:1},back:{paddingHorizontal:18,paddingTop:8},list:{width:"100%",maxWidth:620,alignSelf:"center",padding:18,gap:12},
  stack:{gap:12},wrap:{flexDirection:"row",flexWrap:"wrap",gap:7,alignItems:"center"},
  searchBox:{...surface.input,minHeight:46,paddingHorizontal:14,flexDirection:"row",alignItems:"center",gap:9},searchInput:{flex:1,minHeight:44,color:colors.ink},
  resume:{...surface.highlight,padding:13,flexDirection:"row",alignItems:"center",gap:10},resumeText:{flex:1,gap:5},
  secondary:{minHeight:44,paddingVertical:6},
  filter:{padding:12,borderRadius:20,borderWidth:1,borderColor:colors.line,gap:8},
  pill:{minHeight:44,borderRadius:999,paddingHorizontal:13,justifyContent:"center",borderColor:colors.line,borderWidth:1,alignSelf:"flex-start"},
  pillText:{color:colors.ink,fontWeight:"700"},selected:{backgroundColor:colors.cyanDim,borderColor:colors.cyan},selectedText:{color:colors.cyan},
  search:{minHeight:48,borderRadius:22,borderWidth:1,borderColor:colors.line,paddingHorizontal:15,color:colors.ink,backgroundColor:colors.panel},
  card:{...surface.card,padding:17,gap:9},
  frozen:{color:colors.warning,fontWeight:"800",fontSize:11},code:{color:colors.cyan,fontWeight:"800"},title:{color:colors.ink,...type.cardTitle},muted:{color:colors.muted,lineHeight:21},
})
