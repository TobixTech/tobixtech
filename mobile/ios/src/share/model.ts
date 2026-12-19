export const SHARE_HOST = "app.tobixfuoye.com.ng"
export const WEB_ORIGIN = "https://tobixfuoye.com.ng"
const id = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const code = /^[A-Za-z0-9_-]{8}$/
const slug = /^[a-z0-9](?:[a-z0-9-]{0,88}[a-z0-9])?$/
export type SharedTarget = {view:"cbt"|"study"|"talk"|"news"|"housing"|"roommates";id?:string;code?:string;path:string}
const staticPaths:Record<string,SharedTarget["view"]>={"/exam-practice":"cbt","/study-resources":"study","/talk":"talk","/news":"news","/accommodation":"housing","/accommodation/roommate":"roommates"}
const reservedTalk=new Set(["community-questions","category","notifications","new"])
export function sharedPath(path:unknown):SharedTarget|null{
  if(typeof path!=="string"||path.length>128||path.includes("%")||path.includes("?")||path.includes("#"))return null
  if(Object.prototype.hasOwnProperty.call(staticPaths,path))return {view:staticPaths[path],path}
  const [empty,a,b,c,d]=path.split("/")
  if(empty!==""||d!==undefined)return null
  if(a==="s"&&b&&code.test(b)&&c===undefined)return {view:"cbt",code:b,path}
  if(a==="exam-practice"&&b==="exams"&&c&&id.test(c))return {view:"cbt",id:c.toLowerCase(),path}
  if(a==="study-resources"&&b==="guides"&&c&&slug.test(c))return {view:"study",id:c,path}
  if(a==="talk"&&b&&slug.test(b)&&!reservedTalk.has(b)&&c===undefined)return {view:"talk",id:b,path}
  return null
}
export function incomingShare(raw:string):SharedTarget|null{
  if(!raw.startsWith("https://")||raw.length>600)return null
  try{
    const u=/^https:\/\/([^/?#]+)(\/[^?#]*)?(?:[?#].*)?$/.exec(raw)
    if(!u||u[1].toLowerCase()!==SHARE_HOST)return null
    return sharedPath(u[2]??"/")
  } catch{return null}
}
export function shareUrl(path:string):string|null{return sharedPath(path)?"https://"+SHARE_HOST+path:null}
export const resolveExamPayload=(v:unknown):{id:string; title:string}|null=>{
  if(!v||typeof v!=="object")return null
  const r=v as Record<string,unknown>
  return typeof r.id==="string"&&id.test(r.id)&&typeof r.title==="string"&&r.title.trim().length>0&&r.title.length<=250?{id:r.id.toLowerCase(),title:r.title}:null
}
