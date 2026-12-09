import "server-only"
import { constants, createHash, timingSafeEqual, verify, X509Certificate } from "node:crypto"
import { verifyManifest } from "./apk-manifest"
// Narrow official UniBix verification policy; no debug, multisigner, or rotated releases.
// Keep the certificate pin and package metadata checks identical on Node and Workers.
const pin="9256662745843deb6b4742ecfb495526408fdadef9c1fb45c67e982985c8fe12"
const magic=Buffer.from("APK Sig Block 42")
const V2=0x7109871a,V3=0xf05368c0,PAD=0x42726577,CHUNK=1024*1024,MAX=128*CHUNK
const bad=():never=>{throw new Error("Unsupported official APK")}
export function part(b:Buffer,i:number,n:number){
 if(!Number.isSafeInteger(i)||!Number.isSafeInteger(n)||i<0||n<0||i+n>b.length)return bad()
 return b.subarray(i,i+n)
}
export const u16=(b:Buffer,i:number)=>part(b,i,2).readUInt16LE()
export const u32=(b:Buffer,i:number)=>part(b,i,4).readUInt32LE()
function u64(b:Buffer,i:number){const n=part(b,i,8).readBigUInt64LE();return n<=BigInt(MAX)?Number(n):bad()}
class Reader {
 i=0
 constructor(readonly b:Buffer){}
 get left(){return this.b.length-this.i}
 n(){const n=u32(this.b,this.i);this.i+=4;return n}
 field(){const len=this.n(),v=part(this.b,this.i,len);this.i+=len;return v}
 sub(){return new Reader(this.field())}
 end(){if(this.left!==0)bad()}
}
function bounds(b:Buffer){
 let e=-1
 for(let i=b.length-22;i>=Math.max(0,b.length-22-65535);i--){
  if(u32(b,i)!==0x06054b50||i+22+u16(b,i+20)!==b.length)continue
  if(e!==-1)bad()
  e=i
 }
 if(e<0||u16(b,e+4)||u16(b,e+6))return bad()
 const c=u32(b,e+16),n=u16(b,e+10)
 if(!n||n===65535||n!==u16(b,e+8)||c<32||c+u32(b,e+12)!==e||!part(b,c-16,16).equals(magic))return bad()
 const s=u64(b,c-24),start=c-8-s
 if(s<24||s>CHUNK||start<4||u64(b,start)!==s)return bad()
 const ids=new Map<number,Buffer>()
 let i=start+8
 while(i<c-24){
  const count=u64(b,i),id=u32(b,i+8)
  if(count<4||i+8+count>c-24||ids.has(id)||![V2,V3,PAD].includes(id))return bad()
  const data=part(b,i+12,count-4)
  if(id===PAD&&data.some(x=>x!==0))return bad()
  ids.set(id,data);i+=8+count
 }
 const v2=ids.get(V2),v3=ids.get(V3)
 if(i!==c-24||!v2||!v3)return bad()
 return {c,e,n,start,v2,v3}
}
function chunkDigest(sections:Buffer[],algo:string){
 const count=sections.reduce((n,s)=>n+Math.ceil(s.length/CHUNK),0)
 const h=Buffer.alloc(5);h[0]=0x5a;h.writeUInt32LE(count,1)
 const top=createHash(algo).update(h);h[0]=0xa5
 for(const s of sections)for(let i=0;i<s.length;i+=CHUNK){
  const p=s.subarray(i,i+CHUNK);h.writeUInt32LE(p.length,1)
  top.update(createHash(algo).update(h).update(p).digest())
 }
 return top.digest()
}
function checkSigner(bytes:Buffer,isV3:boolean,digest:(algorithm:string)=>Buffer){
 const outer=new Reader(bytes),list=outer.sub(),s=list.sub()
 outer.end();list.end()
 const signed=s.field(),sdk=isV3?[s.n(),s.n()]:null,signatures=s.sub(),publicKey=s.field()
 s.end()
 const sig=signatures.sub(),id=sig.n(),signature=sig.field()
 sig.end();signatures.end()
 const algorithm=id===0x0101||id===0x0103?"sha256":id===0x0102||id===0x0104?"sha512":bad()
 const pss=id===0x0101||id===0x0102
 const data=new Reader(signed),digests=data.sub(),d=digests.sub()
 if(d.n()!==id)return bad()
 const expected=d.field();d.end();digests.end()
 const certs=data.sub(),cert=certs.field()
 certs.end()
 if(cert.length>16384||createHash("sha256").update(cert).digest("hex")!==pin)return bad()
 const key=new X509Certificate(cert).publicKey
 if(key.asymmetricKeyType!=="rsa"||!Buffer.from(key.export({format:"der",type:"spki"})).equals(publicKey))return bad()
 // Use the already-validated SPKI bytes instead of passing an X509-backed KeyObject. Workerd does not accept that KeyObject in verify().
 if(!verify(algorithm,signed,{key:publicKey,format:"der",type:"spki",padding:pss?constants.RSA_PKCS1_PSS_PADDING:constants.RSA_PKCS1_PADDING,...(pss?{saltLength:algorithm==="sha256"?32:64}:{})},signature))return bad()
 if(sdk&&(data.n()!==sdk[0]||data.n()!==sdk[1]||sdk[0]<1||sdk[0]>28||sdk[1]!==0x7fffffff))return bad()
 const attrs=data.sub()
 if(!isV3){
  const attr=attrs.sub()
  if(attr.n()!==0xbeeff00d||attr.n()!==3)return bad()
  attr.end()
  // apksig adds an empty trailing length-prefixed field to v2 signed data.
  if(data.left===4&&data.n()!==0)return bad()
 }
 attrs.end();data.end()
 const actual=digest(algorithm)
 if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return bad()
}
export function verifyOfficialApk(b:Buffer,expected:{build:number;version:string}):boolean{
 try{
  if(b.length<1024||b.length>MAX||u32(b,0)!==0x04034b50)return false
  const {c,e,n,start,v2,v3}=bounds(b)
  const eocd=Buffer.from(b.subarray(e));eocd.writeUInt32LE(start,16)
  const inputs=[b.subarray(0,start),b.subarray(c,e),eocd],cache=new Map<string,Buffer>()
  const digest=(algo:string)=>{const x=cache.get(algo)??chunkDigest(inputs,algo);cache.set(algo,x);return x}
  checkSigner(v2,false,digest);checkSigner(v3,true,digest)
  return verifyManifest(b,c,e,n,start,expected)
 }catch{return false}
}
