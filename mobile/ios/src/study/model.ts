// Keep the original key and array representation so an upgrade retains downloads.
export const savedGuideKey="unibix:fuoye:study-downloads:v1"
export const studyProgressKey="unibix:fuoye:study-progress:v1"
const cacheLimit=40
const storageLimit=1_500_000 // Stay below Android SQLite cursor-window limits for a single value.
function fitsStorage(raw:string){
 let bytes=0
 for(const c of raw){
  const code=c.codePointAt(0)??0
  bytes+=code<=0x7f?1:code<=0x7ff?2:code<=0xffff?3:4
  if(bytes>storageLimit)return false
 }
 return true
}
const progressLimit=120
export type GuideCard={id:string;title:string;code:string;summary:string}
export type Chapter={title:string;body:string}
export type Guide=GuideCard&{chapters:Chapter[];limited?:boolean}
export type StudyPage={items:GuideCard[];nextOffset:number|null}
export type StudyTransport={
 list(signal:AbortSignal):Promise<GuideCard[]>
 listPage?(search:string,offset:number,signal:AbortSignal):Promise<StudyPage>
 get(id:string,signal:AbortSignal,download?:boolean):Promise<Guide>
}
type RecordLike=Record<string,unknown>
const obj=(v:unknown):v is RecordLike=>v!==null&&typeof v==="object"&&!Array.isArray(v)
const bounded=(v:unknown,min:number,max:number):v is string=>typeof v==="string"&&v.trim().length>=min&&v.length<=max
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const slug=/^[a-z0-9](?:[a-z0-9-]{0,88}[a-z0-9])?$/
export function guideId(x:unknown):x is string{return typeof x==="string"&&(uuid.test(x)||slug.test(x))}
export function parseGuideCard(v:unknown):GuideCard|null{
 if(!obj(v)||!guideId(v.id)||!bounded(v.title,1,250)||!bounded(v.code,1,30)||!bounded(v.summary,0,3000))return null
 return {id:v.id,title:v.title,code:v.code,summary:v.summary}
}
export function parseGuideCards(v:unknown,max=50):GuideCard[]{
 if(!Array.isArray(v)||v.length>max)throw new Error("Invalid guide list")
 const entries=new Map<string,GuideCard>()
 for(const raw of v){const row=parseGuideCard(raw);if(row&&!entries.has(row.id))entries.set(row.id,row)}
 return [...entries.values()]
}
export function parseStudyPage(v:unknown,offset:number):StudyPage{
 if(!obj(v)||v.nextOffset!==null&&(typeof v.nextOffset!=="number"||!Number.isSafeInteger(v.nextOffset)||v.nextOffset<=offset||v.nextOffset>10_000))throw new Error("Invalid Study page")
 return {items:parseGuideCards(v.items,25),nextOffset:v.nextOffset}
}
export function parseStudyGuide(v:unknown):Guide|null{
 const card=parseGuideCard(v)
 if(!card||!obj(v)||!Array.isArray(v.chapters)||v.chapters.length<1||v.chapters.length>100)return null
 const chapters:Chapter[]=[]
 let length=0
 for(const c of v.chapters){
  if(!obj(c)||!bounded(c.title,1,200)||!bounded(c.body,1,20_000))return null
  length+=c.title.length+c.body.length
  if(length>180_000)return null
  chapters.push({title:c.title,body:c.body})
 }
 return {...card,chapters}
}
export function decodeSavedGuides(raw:string|null):Guide[]{
 if(!raw||!fitsStorage(raw))return []
 try{
  const v:unknown=JSON.parse(raw)
  if(!Array.isArray(v))return []
  const seen=new Set<string>()
  return v.slice(0,cacheLimit).flatMap(x=>{
   const g=parseStudyGuide(x)
   if(!g||seen.has(g.id))return []
   seen.add(g.id)
   return [g]
  })
 }catch{return []}
}
export function addSavedGuide(known:Guide[],guide:Guide):Guide[]{
 const entry=parseStudyGuide(guide)
 if(!entry)throw new Error("Invalid study guide")
 const next=[entry,...known.filter(g=>g.id!==entry.id)]
 if(next.length>cacheLimit||!fitsStorage(JSON.stringify(next)))throw new Error("Offline guide limit reached")
 return next
}

export type StudyProgress={id:string;chapter:number;title?:string;chapterCount?:number}
export function decodeStudyProgress(raw:string|null):StudyProgress[]{
 if(!raw||raw.length>25_000)return []
 try{
  const list:unknown=JSON.parse(raw)
  if(!Array.isArray(list))return []
  const found=new Set<string>()
  return list.slice(0,progressLimit).flatMap(i=>{
   if(!obj(i)||!guideId(i.id)||typeof i.chapter!=="number"||!Number.isSafeInteger(i.chapter)||i.chapter<0||i.chapter>99||found.has(i.id))return []
   found.add(i.id)
   const title=bounded(i.title,1,250)?i.title:undefined
   const chapterCount=typeof i.chapterCount==="number"&&Number.isSafeInteger(i.chapterCount)&&i.chapterCount>i.chapter&&i.chapterCount<=100?i.chapterCount:undefined
   return [{id:i.id,chapter:i.chapter,...(title&&chapterCount?{title,chapterCount}:{})}]
  })
 }catch{return []}
}
export function resumeChapter(guide:Guide,progress:StudyProgress[]):number{
 return Math.min(guide.chapters.length-1,progress.find(x=>x.id===guide.id)?.chapter??0)
}
export function rememberChapter(progress:StudyProgress[],guide:Guide,chapter:number):StudyProgress[]{
 if(!Number.isSafeInteger(chapter)||chapter<0||chapter>=guide.chapters.length)return progress
 return [{id:guide.id,chapter,title:guide.title,chapterCount:guide.chapters.length},...progress.filter(x=>x.id!==guide.id)].slice(0,progressLimit)
}
export function studyMatches(guide:GuideCard,input:string){
 const terms=input.toLowerCase().trim().split(/\s+/)
 const text=(guide.code+" "+guide.title+" "+guide.summary).toLowerCase()
 const key=input.replace(/[^a-z0-9]/gi,"").toLowerCase()
 const code=guide.code.replace(/[^a-z0-9]/gi,"").toLowerCase()
 return terms.every(term=>text.includes(term))||!!key&&code.includes(key)
}


function topicText(value:string){
 return " "+value.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()+" "
}

export function matchStudyChapter(chapters:readonly Chapter[],topic:string){
 const context=topicText(topic)
 const matches=chapters.map((chapter,index)=>({name:topicText(chapter.title),index}))
   .filter(({name})=>name.trim().length>=7&&context.includes(name))
 // Only pick a chapter when its title occurs in the question or explanation
 // and no other chapter title also matches.
 return matches.length===1?matches[0].index:undefined
}
