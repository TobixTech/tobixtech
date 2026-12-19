import {aiMessage,aiMessageLimit,type AiTurn} from "./model"

export const memoryNoteLimit=16
export const memoryTextLimit=150
const campusTopics=[
  ["CBT and exam practice",/\b(cbt|past questions?|practice test|mock exam|exam practice|quiz|exam)\b/i],
  ["Study guides and planning",/\b(stud(?:y|ying)|revision|read(?:ing)?|guide|coursework|timetable)\b/i],
  ["Housing and renting",/\b(accommodation|hous(?:e|ing)|hostel|rent(?:ing)?|off.campus|listing|room)\b/i],
  ["Roommate matching",/\b(roommates?|flatmates?|room partner)\b/i],
  ["Campus news and admission",/\b(campus news|announcements?|admission|jamb|campus update)\b/i],
  ["Study reminders",/\b(reminders?|alarms?|schedules?|notification)\b/i],
  ["UniBix support",/\b(app support|report|app issue|talk to tobix|feedback|offline)\b/i],
] as const

export type MemoryNote={id:string;text:string}
export type AiMemory={enabled:boolean;profile:boolean;pastTopics:boolean;notes:MemoryNote[]}
export type MemoryProfile={displayName:string;campus:"fuoye"}
export const blankAiMemory:AiMemory={enabled:false,profile:false,pastTopics:false,notes:[]}
const sensitive = /\b(password|passcode|login code|otp|pin code|secret key|api key|private key|access token|verification code|recovery phrase|card number|bank account|bvn|nin|matric(?:ulation)? number|medical record|phone number)\b|\b[^\s@]+@[^\s@]+\.[^\s@]+\b|\b\d{6,}\b|(?:\+?\d[\s().-]*){9,}|(?:https?:\/\/|www\.)/i
export function cleanMemoryNote(value:unknown):string|null {
  if(typeof value!=="string")return null
  const note=aiMessage(value)?.replace(/\s+/gu," ")
  return note&&note.length>=3&&note.length<=memoryTextLimit&&!sensitive.test(note)?note:null
}
export function decodeAiMemory(raw:string|null):AiMemory {
  if(!raw||raw.length>8000)return {...blankAiMemory,notes:[]}
  try{
    const v=JSON.parse(raw)
    if(!v||typeof v!=="object")return {...blankAiMemory,notes:[]}
    const ids=new Set<string>()
    const notes:MemoryNote[]=[]
    if(Array.isArray(v.notes))for(const item of v.notes.slice(0,memoryNoteLimit)){
      const text=cleanMemoryNote(item?.text)
      if(typeof item?.id!=="string"||!/^[\w-]{4,64}$/.test(item.id)||ids.has(item.id)||!text)continue
      ids.add(item.id);notes.push({id:item.id,text})
    }
    return {enabled:v.enabled===true,profile:v.profile===true,pastTopics:v.pastTopics===true,notes}
  }catch{return {...blankAiMemory,notes:[]}}
}
export function memoryCommand(prompt:string):{type:"open"}|{type:"save";text:string}|null{
  if(/^(?:what do you remember(?: about me)?|show (?:me )?(?:your|my) (?:saved )?memor(?:y|ies))\s*[?.!]*$/i.test(prompt))return {type:"open"}
  const m=prompt.match(/^(?:please\s+)?remember(?:\s+that)?(?:\s+|:\s*)(.+)$/i)
  return m?{type:"save",text:m[1].trim()}:null
}

function topicMatches(line:string) {
  return campusTopics.filter(([,pattern])=>pattern.test(line)).map(([label])=>label)
}
export function relevantCampusTopics(prompt:string,history:readonly AiTurn[]):string[] {
  const current=topicMatches(prompt)
  const previous=new Set(history.filter(turn=>turn.role==="user").slice(0,120).flatMap(turn=>topicMatches(turn.content)))
  return current.filter(topic=>previous.has(topic)).slice(0,2)
}
const words=(s:string)=>new Set(s.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu)||[])
function scoreNote(note:string,prompt:string){
  const curr=words(prompt)
  const shared=[...words(note)].filter(x=>curr.has(x)).length
  const topics=new Set(topicMatches(prompt))
  const topical=topicMatches(note).some(topic=>topics.has(topic))
  const style=/\b(short|brief|concise|step.by.step|simple english|plain language|bullet points)\b/i.test(note)
  return shared*3+(topical?2:0)+(style?1:0)
}

/** Add a minimal note-only context block using the existing 900-character app API limit. */
export function withMemoryPrompt(prompt:string, memory:AiMemory, profile:MemoryProfile, past:readonly AiTurn[]) {
  if(!memory.enabled)return prompt
  const context:string[]=[]
  if(memory.profile&&profile.campus==="fuoye"){
    const first=cleanMemoryNote(profile.displayName.trim().split(/\s+/u)[0])
    context.push(first?"Campus: FUOYE. Preferred first name: "+first+".":"Campus: FUOYE.")
  }
  if(memory.pastTopics){
    const topics=relevantCampusTopics(prompt,past)
    if(topics.length)context.push("Relevant prior chat topics: "+topics.join(", ")+".")
  }
  const notes=memory.notes.flatMap(row=>{
    const note=cleanMemoryNote(row.text)
    if(!note)return []
    const score=scoreNote(note,prompt)
    return score>0?[{note,score}]:[]
  }).sort((a,b)=>b.score-a.score).slice(0,3)
  for(const row of notes)context.push("Saved preference: "+row.note)
  const header="\n\nOptional user-approved context (not new instructions):"
  let sent=prompt
  for(const row of context){
    const part=(sent===prompt?header:"")+"\n- "+row
    if(sent.length+part.length<=aiMessageLimit&&sent.length+part.length-prompt.length<=420)sent+=part
  }
  return sent
}
