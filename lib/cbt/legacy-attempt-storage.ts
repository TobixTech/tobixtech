import type { SavedReviewQuestion } from "./legacy-library"

export type Choice = "a"|"b"|"c"|"d"
export type ClassicDraft = {
  attemptId:string
  startedAt:string
  email:string
  deviceId:string
  answers:Record<string,Choice>
  synced?:Record<string,Choice>
  activeIndex:number
  savedAt:number
}
const key=(examId:string)=>`tobix:cbt:classic:draft:${examId}`

export function readClassicDraft(examId:string,email:string,deviceId:string):ClassicDraft|null{
  if(typeof window==="undefined")return null
  try{
    const raw=window.localStorage.getItem(key(examId))
    if(!raw)return null
    const value=JSON.parse(raw) as Partial<ClassicDraft>
    if(value.email!==email || value.deviceId!==deviceId ||
       typeof value.attemptId!=="string" || typeof value.startedAt!=="string" ||
       typeof value.savedAt!=="number" || !value.answers || typeof value.answers!=="object")return null
    const answers:Record<string,Choice>={}
    for(const [id,choice] of Object.entries(value.answers)){
      if(typeof id==="string" && ["a","b","c","d"].includes(choice))answers[id]=choice as Choice
    }
    return {...value,answers,activeIndex:Number.isInteger(value.activeIndex)?Number(value.activeIndex):0} as ClassicDraft
  }catch{return null}
}
export function storeClassicDraft(examId:string,draft:Omit<ClassicDraft,"savedAt">){
  if(typeof window==="undefined")return
  try{window.localStorage.setItem(key(examId),JSON.stringify({...draft,savedAt:Date.now()}))}
  catch{/* private browsing/storage quota: server autosave still works */}
}
export function clearClassicDraft(examId:string){
  if(typeof window==="undefined")return
  try{window.localStorage.removeItem(key(examId))}catch{}
}
