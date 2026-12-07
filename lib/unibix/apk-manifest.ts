import "server-only"
import { inflateRawSync } from "node:zlib"
const MAX=1024*1024,NONE=0xffffffff
const nsAndroid="http://schemas.android.com/apk/res/android"
const manifestName=Buffer.from("AndroidManifest.xml")
const fail=():never=>{throw Error("Invalid APK manifest")}
const bytes=(b:Buffer,a:number,n:number)=>a>=0&&n>=0&&a+n<=b.length?b.subarray(a,a+n):fail()
const u16=(b:Buffer,i:number)=>bytes(b,i,2).readUInt16LE()
const u32=(b:Buffer,i:number)=>bytes(b,i,4).readUInt32LE()
function manifest(b:Buffer,cd:number,end:number,n:number,dataEnd:number){
 let at=cd,m:Buffer|undefined
 for(let i=0;i<n;i++){
  if(at+46>end||u32(b,at)!==0x02014b50)return fail()
  const name=u16(b,at+28),next=at+46+name+u16(b,at+30)+u16(b,at+32)
  if(next>end)return fail()
  if(bytes(b,at+46,name).equals(manifestName)){
   if(m)return fail()
   const local=u32(b,at+42),size=u32(b,at+20),length=u32(b,at+24)
   const method=u16(b,at+10),flags=u16(b,at+8)
   if(local+30>dataEnd||u32(b,local)!==0x04034b50||u16(b,local+8)!==method||u16(b,local+6)!==flags||
      (flags&1)!==0||!size||size>MAX||!length||length>MAX)return fail()
   const localName=u16(b,local+26),start=local+30+localName+u16(b,local+28)
   if(start+size>dataEnd||!bytes(b,local+30,localName).equals(manifestName))return fail()
   const data=bytes(b,start,size)
   m=method===0?data:method===8?inflateRawSync(data,{maxOutputLength:MAX}):fail()
   if(m.length!==length)return fail()
  }
  at=next
 }
 return at===end&&m?m:fail()
}
function stringPool(b:Buffer,header:number){
 if(header!==28)return fail()
 const count=u32(b,8),styleCount=u32(b,12),start=u32(b,20),end=u32(b,24)||b.length
 if(count>24_000||styleCount>24_000||start<header+(count+styleCount)*4||start>end||end>b.length)return fail()
 const p=bytes(b,start,end-start),utf8=(u32(b,16)&0x100)!==0
 return (index:number)=>{
  if(index>=count)return fail()
  let at=u32(b,header+index*4)
  if(utf8){
   const next=()=>{let v=bytes(p,at++,1)[0];if(v&0x80)v=((v&0x7f)<<8)|bytes(p,at++,1)[0];return v}
   const chars=next(),n=next(),s=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes(p,at,n))
   return bytes(p,at+n,1)[0]===0&&s.length===chars?s:fail()
  }
  let n=u16(p,at);at+=2
  if(n&0x8000){n=((n&0x7fff)<<16)+u16(p,at);at+=2}
  return u16(p,at+n*2)===0?bytes(p,at,n*2).toString("utf16le"):fail()
 }
}
function info(b:Buffer){
 if(u16(b,0)!==3||u16(b,2)!==8||u32(b,4)!==b.length)return fail()
 let at=8,strings:((i:number)=>string)|undefined,map:Buffer|undefined
 while(at<b.length){
  const type=u16(b,at),header=u16(b,at+2),size=u32(b,at+4)
  if(header<8||size<header||size%4)return fail()
  const c=bytes(b,at,size)
  if(type===1){if(strings)return fail(); strings=stringPool(c,header)}
  if(type===0x0180){if(map||header!==8)return fail();map=c.subarray(8)}
  if(type===0x0102){
   if(header!==16||!strings||!map||u32(c,16)!==NONE||strings(u32(c,20))!=="manifest")return fail()
   const begin=16+u16(c,24),width=u16(c,26),n=u16(c,28)
   if(begin!==36||width!==20||n>128||begin+n*width>size)return fail()
   let packageName:string|undefined,build:number|undefined,version:string|undefined
   for(let i=0;i<n;i++){
    const p=begin+i*width,ns=u32(c,p),nameIndex=u32(c,p+4),name=strings(nameIndex)
    const raw=u32(c,p+8),kind=c[p+15],value=u32(c,p+16)
    const resource=nameIndex*4+4<=map.length?u32(map,nameIndex*4):0
    if(u16(c,p+12)!==8||c[p+14]!==0)return fail()
    if(name==="split"||name==="isFeatureSplit")return fail()
    if(ns===NONE&&name==="package"){
     if(packageName!==undefined||kind!==3)return fail()
     packageName=strings(value)
     if(raw!==NONE&&strings(raw)!==packageName)return fail()
    }
    if(["versionCode","versionName","versionCodeMajor"].includes(name)||[0x0101021b,0x0101021c,0x01010576].includes(resource)){
     if(ns===NONE||strings(ns)!==nsAndroid)return fail()
     if(name==="versionCode"&&resource===0x0101021b&&build===undefined&&(kind===0x10||kind===0x11))build=value
     else if(name==="versionName"&&resource===0x0101021c&&version===undefined&&kind===3){
      version=strings(value)
      if(raw!==NONE&&strings(raw)!==version)return fail()
     }else return fail()
    }
   }
   if(!packageName||build===undefined||!version)return fail()
   return {packageName,build,version}
  }
  at+=size
 }
 return fail()
}
/** Only called after authenticating both signature schemes. */
export function verifyManifest(apk:Buffer,cd:number,eocd:number,entries:number,dataEnd:number,expected:{build:number;version:string}){
 const m=info(manifest(apk,cd,eocd,entries,dataEnd))
 return m.packageName==="com.tobixtech.unibix"&&m.build===expected.build&&m.version===expected.version
}
