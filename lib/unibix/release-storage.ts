import "server-only"
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { signedObjectUrl } from "@/lib/media/s3"
import { verifyOfficialApk } from "./apk-signature"
import { assetKey, getBuild, getState, maxSize, MIME, pointerKey, filename, type Build, type State } from "./release-model"

const MAX_META=32_768
const ticketTTL=900
const stagingTTL=300
const secret=()=>process.env.UNIBIX_RELEASE_TICKET_SECRET
type Ticket={b:Build;id:string;admin:string;expires:number}
export class ReleaseFailure extends Error {
 constructor(message:string,readonly status:number=503){super(message)}
}
function key(){
 const s=secret()
 if(!s || s.length<32)throw new ReleaseFailure("Release management is not configured.")
 return s
}
function objectUrl(method:"GET"|"PUT"|"HEAD",name:string,expires=120){
 const u=signedObjectUrl("r2",method,name,expires)
 if(!u)throw new ReleaseFailure("Android release storage is unavailable.")
 return u
}
const stagingKey=(id:string)=>"unibix/staging/"+id+".apk"
function mac(v:string){return createHmac("sha256",key()).update(v).digest()}
export function makeUpload(b:Build,admin:string){
 const id=randomBytes(24).toString("hex")
 const v:Ticket={b,id,admin,expires:Date.now()+ticketTTL*1000}
 const raw=Buffer.from(JSON.stringify(v)).toString("base64url")
 const url=signedObjectUrl("r2","PUT",stagingKey(id),stagingTTL,{size:b.size,type:MIME,once:true})
 if(!url)throw new ReleaseFailure("Android release storage is unavailable.")
 return {ticket:raw+"."+mac(raw).toString("base64url"),url,expiresIn:stagingTTL}
}
export function readTicket(v:unknown,admin:string):Ticket|null{
 if(typeof v!=="string"||v.length>2300||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(v))return null
 const [a,b]=v.split(".")
 const m=Buffer.from(b,"base64url")
 if(m.length!==32||!timingSafeEqual(mac(a),m))return null
 try{
  const p=JSON.parse(Buffer.from(a,"base64url").toString("utf8"))
  const build=getBuild(p.b)
  if(p.admin!==admin||!build||typeof p.id!=="string"||!/^[a-f0-9]{48}$/.test(p.id)||typeof p.expires!=="number"||p.expires<=Date.now())return null
  return {b:build,id:p.id,admin,expires:p.expires}
 }catch{return null}
}
const request=(method:"GET"|"PUT"|"HEAD",key:string,rest:RequestInit={})=>fetch(objectUrl(method,key),{method,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(80_000),...rest})
async function boundedBody(res:Response, limit:number){
 const size=Number(res.headers.get("content-length")||0)
 if(size>limit||!res.body)throw new ReleaseFailure("Storage returned an invalid size.")
 const reader=res.body.getReader()
 const parts:Uint8Array[]=[]
 let n=0
 try{
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if(value){n+=value.length;if(n>limit)throw new ReleaseFailure("Storage returned an invalid size.");parts.push(value)}
  }
 }finally{await reader.cancel().catch(()=>{})}
 return Buffer.concat(parts,n)
}
export async function readState(requireStrongETag=false):Promise<{state:State|null;etag:string|null}>{
 const res=await request("GET",pointerKey,{headers:{"Accept-Encoding":"identity"}})
 if(res.status===404)return {state:null,etag:null}
 const rawETag=res.headers.get("etag")
 const etag=rawETag&&/^"[a-f0-9]{32}(?:-[1-9][0-9]*)?"$/i.test(rawETag)?rawETag:null
 if(!res.ok||(!etag&&requireStrongETag)){
   console.warn("UniBix release pointer read failed",{status:res.status,etagKind:!rawETag?"missing":rawETag.startsWith("W/")?"weak":etag?"strong":"unexpected"})
   throw new ReleaseFailure("Latest Android release could not be read.")
 }
 let state:State|null=null
 try{state=getState(JSON.parse((await boundedBody(res,MAX_META)).toString("utf8")))}catch{}
 if(!state)throw new ReleaseFailure("Android release metadata is invalid.")
 return {state,etag}
}
export async function saveState(state:State,etag:string|null){
 const res=await request("PUT",pointerKey,{headers:{"Content-Type":"application/json",...(etag?{"If-Match":etag}:{"If-None-Match":"*"})},body:JSON.stringify(state)})
 if(res.status===412)throw new ReleaseFailure("Another release changed. Refresh and try again.",409)
 if(!res.ok)throw new ReleaseFailure("Publishing the release did not complete.")
}
export async function sealUpload(t:Ticket){
 const res=await request("GET",stagingKey(t.id))
 if(res.status===404)throw new ReleaseFailure("The APK has not uploaded yet.",409)
 if(!res.ok)throw new ReleaseFailure("The uploaded APK could not be read.")
 if(Number(res.headers.get("content-length"))!==t.b.size||t.b.size>maxSize)throw new ReleaseFailure("The uploaded APK size does not match.",422)
 const body=await boundedBody(res,t.b.size)
 if(body.length!==t.b.size||body.subarray(0,4).toString("hex")!=="504b0304"||createHash("sha256").update(body).digest("hex")!==t.b.sha256)throw new ReleaseFailure("The uploaded APK or its SHA-256 does not match.",422)
 if(!verifyOfficialApk(body,t.b))throw new ReleaseFailure("APK signature, official package, build number, or version does not match the release requirements.",422)
 const put=await request("PUT",assetKey(t.b),{headers:{"Content-Type":MIME,"Content-Disposition":'attachment; filename="'+filename(t.b)+'"',"If-None-Match":"*"},body:new Uint8Array(body)})
 if(put.status===412){
   const existing=await request("GET",assetKey(t.b))
   if(!existing.ok||Number(existing.headers.get("content-length"))!==t.b.size||createHash("sha256").update(await boundedBody(existing,t.b.size)).digest("hex")!==t.b.sha256)throw new ReleaseFailure("An existing APK failed its integrity check.")
 }else if(!put.ok)throw new ReleaseFailure("The verified APK could not be stored.")
}
export async function apkAvailable(v:{sha256:string,size:number}){
 const res=await request("HEAD",assetKey(v),{signal:AbortSignal.timeout(7000)})
 return res.ok&&Number(res.headers.get("content-length"))===v.size
}
export function downloadObjectUrl(v:{sha256:string}){
 return objectUrl("GET",assetKey(v),900)
}

// Build 12 crashes before the initial sign-in screen. Keep it out of public
// update checks and download routes while preserving the admin release history.
export async function readPublicReleaseState(){
 const {state}=await readState()
 if(!state)return {state:null}
 const visible=[state.current,...state.history].filter(release=>release.build!==12).sort((a,b)=>b.build-a.build)
 const [current,...history]=visible
 return {state:current?{current,history,paused:state.paused}:null}
}
