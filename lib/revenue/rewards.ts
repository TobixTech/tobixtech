import "server-only"
import {createHmac, timingSafeEqual, verify} from "node:crypto"

const kinds=["bonus_ai","bonus_set","bonus_guide"] as const
type Kind=typeof kinds[number]
function config(){
 const secret=process.env.UNIBIX_REWARD_SECRET
 const unit=process.env.UNIBIX_REWARDED_UNIT
 if(process.env.UNIBIX_REWARDS_READY!=="1"||!secret||secret.length<32||!unit||!/^\d+$/.test(unit))return null
 return {secret,unit}
}
const mac=(s:string,key:string)=>createHmac("sha256",key).update(s).digest()
export function rewardIntent(owner:string,kind:unknown){
 const c=config()
 if(!c||!kinds.includes(kind as Kind))return null
 const value=Buffer.from(JSON.stringify([owner,kind,Date.now(),crypto.randomUUID()])).toString("base64url")
 return value+"."+mac(value,c.secret).toString("base64url")
}
type Keys={keyId:number;pem:string}[]
let cache:{keys:Keys;until:number}|undefined
async function publicKeys(){
 if(cache&&cache.until>Date.now())return cache.keys
 const res=await fetch("https://www.gstatic.com/admob/reward/verifier-keys.json",{redirect:"error",signal:AbortSignal.timeout(5000),cache:"no-store"})
 if(!res.ok)throw Error("Reward verification unavailable")
 const {keys}=await res.json() as {keys:Keys}
 if(!Array.isArray(keys)||!keys.length)throw Error("Missing verifier keys")
 cache={keys,until:Date.now()+3600000}
 return keys
}
// Verify Google's exact signed bytes before decoding any reward or account data.
export async function confirmedReward(url:string){
 const c=config()
 if(!c||url.length>4096)return null
 const raw=new URL(url).search.slice(1)
 const match=/^(.+)&signature=([A-Za-z0-9_-]+={0,2})&key_id=(\d+)$/.exec(raw)
 if(!match)return null
 const [,content,signature,keyId]=match
 const query=new URLSearchParams(content)
 if(query.get("ad_unit")!==c.unit||new Set(query.keys()).size!==query.size)return null
 const claim=query.get("custom_data")||""
 const [value,tag]=claim.split(".")
 if(!value||!tag||claim!==value+"."+tag)return null
 const bytes=Buffer.from(tag,"base64url")
 if(bytes.length!==32||!timingSafeEqual(bytes,mac(value,c.secret)))return null
 const key=(await publicKeys()).find(k=>String(k.keyId)===keyId)
 if(!key||!verify("sha256",Buffer.from(content),key.pem,Buffer.from(signature,"base64url")))return null
 const [owner,kind,start,id]=JSON.parse(Buffer.from(value,"base64url").toString())
 const time=Number(query.get("timestamp"))
 const tx=query.get("transaction_id")
 if(!tx||!Number.isSafeInteger(time)||time<start-60000||time>start+30*60000||time>Date.now()+60000||Date.now()-time>86400000)return null
 // One intent per view. Reusing the same claim or callback never pays twice.
 return {owner,kind,id,tx}
}
