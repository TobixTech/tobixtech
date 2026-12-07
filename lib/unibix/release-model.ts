import { parseFeed, DAY } from "../../app/api/unibix/releases/[packageId]/policy"

export const packageId="com.tobixtech.unibix"
export const MIME="application/vnd.android.package-archive"
export const publicOrigin="https://tobixfuoye.com.ng"
export const releasePath="/unibix/download/official/"
export const maxSize=128*1024*1024
export const pointerKey="unibix/official/current.json"
export const digestPattern=/^[a-f0-9]{64}$/
const versionPattern=/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/
export type Build={build:number;version:string;sha256:string;size:number;notes:string;forceAfterDays:number|null}
export type PublicRelease={build:number;version:string;releasedAt:string;requiredAt:string|null;url:string;notes:string;fullyAvailable:true;sha256:string;size:number}
export type State={current:PublicRelease;history:PublicRelease[];paused:boolean}
const asRecord=(v:unknown)=> v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:null
const validBuild=(v:unknown)=> typeof v==="number"&&Number.isInteger(v)&&v>=1&&v<=2_100_000_000
const validVersion=(v:unknown):v is string=>typeof v==="string"&&v.length<=40&&versionPattern.test(v)&&!v.includes("..")
const validDigest=(v:unknown):v is string=>typeof v==="string"&&digestPattern.test(v)
const validSize=(v:unknown)=>typeof v==="number"&&Number.isInteger(v)&&v>=1024&&v<=maxSize
export function getBuild(v:unknown):Build|null{
  const b=asRecord(v)
  if(!b||!validBuild(b.build)||!validVersion(b.version)||!validDigest(b.sha256)||!validSize(b.size)||typeof b.notes!=="string"||b.notes.length>480)return null
  if(b.forceAfterDays!==null&&!(typeof b.forceAfterDays==="number"&&Number.isInteger(b.forceAfterDays)&&b.forceAfterDays>=3&&b.forceAfterDays<=90))return null
  return {build:b.build as number,version:b.version,sha256:b.sha256,size:b.size as number,notes:b.notes.trim(),forceAfterDays:b.forceAfterDays}
}
export const filename=(v:{ build:number,version:string,sha256:string })=>"UniBix-"+v.version+"-"+v.build+"-"+v.sha256.slice(0,16)+".apk"
export const assetKey=(r:{sha256:string})=>"unibix/official/apk/"+r.sha256+".apk"
export const downloadUrl=(r:{build:number;version:string;sha256:string})=>publicOrigin+releasePath+filename(r)
export function releaseFor(b:Build,now=Date.now()):PublicRelease{
  return {build:b.build,version:b.version,sha256:b.sha256,size:b.size,notes:b.notes,releasedAt:new Date(now).toISOString(),requiredAt:b.forceAfterDays===null?null:new Date(now+b.forceAfterDays*DAY).toISOString(),url:downloadUrl(b),fullyAvailable:true}
}
export function getRelease(v:unknown):PublicRelease|null{
  const b=asRecord(v)
  if(!b||!validDigest(b.sha256)||!validSize(b.size)||!validVersion(b.version)||!validBuild(b.build)||b.fullyAvailable!==true||
     typeof b.releasedAt!=="string"||(b.requiredAt!==null&&typeof b.requiredAt!=="string")||typeof b.notes!=="string"||b.notes.length>480||
     b.url!==downloadUrl({build:b.build as number,version:b.version,sha256:b.sha256}))return null
  try{parseFeed({schema:1,packageId,release:b},packageId,Date.now());return b as PublicRelease}catch{return null}
}
export function getState(v:unknown):State|null{
  const b=asRecord(v)
  if(!b||typeof b.paused!=="boolean"||!Array.isArray(b.history)||b.history.length>8)return null
  const current=getRelease(b.current)
  const history=b.history.map(getRelease)
  if(!current||history.some(v=>!v)||history.some(v=>v!.build>=current.build))return null
  return {current,history:history as PublicRelease[],paused:b.paused}
}
