import { RichText } from "../ui-rich-text"
import { useEffect, useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { colors, surface, type } from "../theme"
import { Icon } from "../ui"
import { UnibixLoader } from "../unibix-loader"
import { ScreenHeading } from "./dashboard"

export const sectionNames = {talk:"Talk to Tobix",news:"School news",housing:"Accommodation"} as const
export type CampusSection=keyof typeof sectionNames
export type CampusSummary={id:string;title:string;summary:string;label?:string}
export type CampusDetail=CampusSummary&{body:string;officialSource?:string}
export type CampusContentTransport={
  list(section:CampusSection,signal:AbortSignal):Promise<CampusSummary[]>
  detail(section:CampusSection,id:string,signal:AbortSignal):Promise<CampusDetail>
}

export function CampusContentScreen({section,transport,onBackSection}:{section:CampusSection;transport:CampusContentTransport;onBackSection?:()=>void}) {
  const [search,setSearch]=useState("")
  const [selected,setSelected]=useState<string|null>(null)
  const [rows,setRows]=useState<CampusSummary[]>([])
  const [detail,setDetail]=useState<CampusDetail|null>(null)
  const [state,setState]=useState<"loading"|"ready"|"error">("loading")
  const [tryAgain,setTryAgain]=useState(0)

  useEffect(()=>{setSelected(null);setRows([]);setDetail(null)},[section])
  useEffect(()=>{
    const c=new AbortController()
    setState("loading");setDetail(null)
    const operation=selected?transport.detail(section,selected,c.signal):transport.list(section,c.signal)
    void operation.then(x=>{
      if(c.signal.aborted)return
      if(Array.isArray(x))setRows(x);else setDetail(x)
      setState("ready")
    },()=>{if(!c.signal.aborted)setState("error")})
    return()=>c.abort()
  },[section,selected,transport,tryAgain])

  const visibleRows=section==="housing"&&search.trim()?rows.filter(row=>[row.title,row.summary,row.label].some(text=>text?.toLowerCase().includes(search.trim().toLowerCase()))):rows
  return <ScrollView contentContainerStyle={s.body}>
    {(selected||onBackSection)&&<Pressable style={s.back} accessibilityRole="button" accessibilityLabel={selected?"Back to "+sectionNames[section]:"Back to campus"} onPress={selected?()=>setSelected(null):onBackSection}><Icon name="arrow-left" color={colors.cyan} size={17}/><Text style={s.link}>{selected?sectionNames[section]:"Around campus"}</Text></Pressable>}
    <ScreenHeading overline={detail?sectionNames[section].toUpperCase():"TOBIXFUOYE"} title={detail?.title??sectionNames[section]} icon={section==="talk"?"forum-outline":section==="news"?"newspaper-variant-outline":"home-search-outline"}/>
    {state==="loading"&&<UnibixLoader compact variant={section==="housing"?"media":"list"} label={section==="housing"?"Finding rooms…":section==="news"?"Loading campus news…":"Loading campus conversations…"} />}
    {state==="error"&&<View style={s.card}><Text style={s.muted}>Couldn’t load this page. Check your connection and try again.</Text>
      <Pressable style={s.back} accessibilityRole="button" onPress={()=>setTryAgain(n=>n+1)}><Text style={s.link}>Try again</Text></Pressable></View>}
    {state==="ready"&&selected&&detail&&<View style={s.card}>
      {!!detail.label&&<Text style={s.kicker}>{detail.label}</Text>}
      <RichText selectable text={detail.body} style={s.copy}/></View>}
    {state==="ready"&&!selected&&!rows.length&&<Text style={s.muted}>Nothing published here yet.</Text>}
    {state==="ready"&&!selected&&section==="housing"&&rows.length>0&&<TextInput value={search} onChangeText={setSearch} accessibilityLabel="Search rooms" placeholder="Search rooms by area or type" placeholderTextColor={colors.muted} style={s.search}/>}
    {state==="ready"&&!selected&&rows.length>0&&visibleRows.length===0&&<Text style={s.muted}>No rooms match your search.</Text>}
    {state==="ready"&&!selected&&visibleRows.map(row=><Pressable key={row.id} style={({pressed})=>[s.card,s.listRow,pressed&&{opacity:.72}]} accessibilityRole="button" onPress={()=>setSelected(row.id)}>
      <View style={{flex:1,gap:6}}>
      {!!row.label&&<Text style={s.kicker}>{row.label}</Text>}
      <Text style={s.title}>{row.title}</Text><Text numberOfLines={3} style={s.muted}>{row.summary}</Text>
      </View><Icon name="chevron-right" size={22} color={colors.muted}/>
    </Pressable>)}
  </ScrollView>
}
const s=StyleSheet.create({
  body:{width:"100%",maxWidth:620,alignSelf:"center",padding:18,gap:12},
  search:{minHeight:48,borderRadius:22,borderWidth:1,borderColor:colors.line,paddingHorizontal:15,color:colors.ink,backgroundColor:colors.panel},
  heading:{color:colors.ink,fontSize:28,fontWeight:"900"},
  kicker:{color:colors.cyan,fontSize:11,fontWeight:"800",letterSpacing:.9},
  title:{color:colors.ink,...type.cardTitle},
  muted:{color:colors.muted,lineHeight:22},
  copy:{color:colors.ink,fontSize:15,lineHeight:25},
  card:{...surface.card,padding:17,gap:9},
  listRow:{flexDirection:"row",alignItems:"center",gap:10},
  back:{minHeight:44,flexDirection:"row",gap:7,alignItems:"center",alignSelf:"flex-start"},
  link:{color:colors.cyan,fontWeight:"800"},
})
