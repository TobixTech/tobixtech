export type AppSupportAction = "app-support-overview" | "app-support-review" | "app-support-ticket"
export type AppSupportRequest = (action:AppSupportAction,args?:Record<string,unknown>,signal?:AbortSignal)=>Promise<unknown>
export const categories = [
  {key:"account",label:"My account"}, {key:"cbt",label:"CBT or study"}, {key:"accommodation",label:"Accommodation"},
  {key:"technical",label:"App problem"}, {key:"other",label:"Something else"},
] as const
export type AppSupportCategory = (typeof categories)[number]["key"]
export type AppSupportStatus = "received"|"in_review"|"resolved"
const names = {received:"Received",in_review:"In review",resolved:"Resolved"} as const
const badChars = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u
const singleBadChars = /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u
const uid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const isRow = (x:unknown):x is Record<string,unknown> => !!x&&typeof x==="object"&&!Array.isArray(x)
export function cleanSupportText(x:unknown,min:number,max:number,multiline=true){
  if(typeof x!=="string"||x.length>max||(multiline?badChars:singleBadChars).test(x))return null
  const clean=x.trim()
  return clean.length>=min?clean:null
}
export const supportStateLabel = (state:AppSupportStatus) => names[state]
export type SupportItem = {id:string; kind:"review"|"ticket"; category:AppSupportCategory|null; rating:number|null;
  subject:string|null; message:string; reply:string|null; status:AppSupportStatus; createdAt:string; updatedAt:string}
export function parseSupportReply(raw:unknown) {
  return isRow(raw) && typeof raw.id==="string"&&uid.test(raw.id) ? raw.id : null
}
export function parseSupportOverview(raw:unknown):SupportItem[]|null {
  if(!isRow(raw)||!Array.isArray(raw.items)||raw.items.length>40)return null
  const items:SupportItem[]=[]
  const seen=new Set<string>()
  for(const item of raw.items){
    if(!isRow(item)||typeof item.id!=="string"||!uid.test(item.id)||seen.has(item.id)||
      (item.kind!=="ticket"&&item.kind!=="review")||
      (item.status!=="received"&&item.status!=="in_review"&&item.status!=="resolved")||
      typeof item.createdAt!=="string"||!Number.isFinite(Date.parse(item.createdAt))||
      typeof item.updatedAt!=="string"||!Number.isFinite(Date.parse(item.updatedAt)))return null
    const review=item.kind==="review"
    const rating=typeof item.rating==="number"&&Number.isInteger(item.rating)&&item.rating>=1&&item.rating<=5?item.rating:null
    const subject=review?null:cleanSupportText(item.subject,3,90,false)
    const message=cleanSupportText(item.message,review?0:12,review?1000:1600)
    const reply=item.reply===null?null:cleanSupportText(item.reply,1,1200)
    const category=categories.find(c=>c.key===item.category)?.key??null
    if(message===null||(item.reply!==null&&reply===null)||
        (review ? rating===null||item.subject!==null||item.category!==null||reply!==null : !category||subject===null||item.rating!==null))return null
    seen.add(item.id)
    items.push({id:item.id,kind:item.kind,category,rating,subject,message,reply,status:item.status,createdAt:item.createdAt,updatedAt:item.updatedAt})
  }
  return items
}
