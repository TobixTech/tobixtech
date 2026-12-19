import { aiMessage, aiReply, type AiTurn } from "./model"

export const historyThreadLimit = 24
export const historyTurnLimit = 40
export type ChatThread = { id: string; title: string; updatedAt: number; turns: AiTurn[]; pending: string | null }
type Row = { id: string; title: string; updated_at: number; transcript: string }

export function chatAccountKey(email: string) {
  const value=email.trim().toLowerCase()
  if(value.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error("Verified account required")
  return "fuoye:"+value
}
export function chatTitle(prompt:string) {
  const title=prompt.trim().replace(/\s+/gu," ")
  const chars=Array.from(title)
  return chars.length>56?chars.slice(0,55).join("")+"…":title||"New chat"
}
export function makeChat(id:string, prompt:string, now:number):ChatThread {
  return {id,title:chatTitle(prompt),updatedAt:now,turns:[],pending:null}
}
export function appendChatReply(thread:ChatThread, prompt:string, answer:string, now:number):ChatThread {
  const user=aiMessage(prompt)
  const reply=aiReply({reply:answer})
  if(!user||!reply) throw new Error("Invalid conversation")
  const turns:AiTurn[]=[...thread.turns,{role:"user",content:user},{role:"assistant",content:reply}]
  return {...thread,updatedAt:now,pending:null,turns:turns.slice(-historyTurnLimit)}
}
export function serializeChat(thread:ChatThread) {
  return JSON.stringify({turns:thread.turns,pending:thread.pending})
}
export function restoreChat(row:Row):ChatThread|null {
  if(!/^[a-zA-Z0-9-]{8,80}$/.test(row.id)||!Number.isSafeInteger(row.updated_at)||row.updated_at<1||
    typeof row.title!=="string"||!aiMessage(row.title)||Array.from(row.title).length>56||
    typeof row.transcript!=="string"||row.transcript.length>320000) return null
  try {
    const value=JSON.parse(row.transcript)
    if(!value||!Array.isArray(value.turns)||value.turns.length>historyTurnLimit||value.turns.length%2!==0) return null
    const turns:AiTurn[]=[]
    for(const [i,turn] of value.turns.entries()) {
      const role=i%2?"assistant":"user"
      if(turn?.role!==role||typeof turn.content!=="string") return null
      const content=role==="user"?aiMessage(turn.content):aiReply({reply:turn.content})
      if(!content) return null
      turns.push({role,content})
    }
    const pending=typeof value.pending==="string"?aiMessage(value.pending):null
    if(!turns.length&&!pending) return null
    return {id:row.id,title:row.title,updatedAt:row.updated_at,turns,pending}
  } catch { return null }
}
