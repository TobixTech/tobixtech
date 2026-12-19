const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
export const validCbtEvent=(value:unknown):value is string=>typeof value==="string"&&uuid.test(value)
const obj=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value)
export function cbtEventFromPush(data:unknown):string|undefined {
  return obj(data)&&Object.hasOwn(data,"route")&&data.route==="cbt"&&Object.hasOwn(data,"cbtEvent")&&validCbtEvent(data.cbtEvent)?data.cbtEvent:undefined
}
export type CbtNoticeDestination=
  |{kind:"set";examId:string;title:string;code:string}
  |{kind:"result";title:string;code:string;correct:number;total:number}
export type OpenCbtFromPush={at:string;event?:string}
export function parseCbtNoticeDestination(value:unknown):CbtNoticeDestination|null {
  if(!obj(value)||typeof value.title!=="string"||!value.title.trim()||value.title.length>220||
     typeof value.code!=="string"||value.code.length>24)return null
  if(value.kind==="set"&&validCbtEvent(value.examId))return {kind:"set",examId:value.examId,title:value.title,code:value.code}
  if(value.kind==="result"&&typeof value.correct==="number"&&typeof value.total==="number"&&
    Number.isInteger(value.correct)&&Number.isInteger(value.total)&&value.correct>=0&&value.total>0&&value.total<=200&&value.correct<=value.total){
    return {kind:"result",title:value.title,code:value.code,correct:value.correct,total:value.total}
  }
  return null
}
