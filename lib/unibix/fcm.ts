import "server-only"
import {createPrivateKey,sign} from "node:crypto"
const project="unibix-to4184"
const oauth="https://oauth2.googleapis.com/token"
const sendUrl=`https://fcm.googleapis.com/v1/projects/${project}/messages:send`
type Notice={title:string;body:string;route?:"home"|"settings"|"cbt"}
type Result={status:"accepted"|"unregistered"|"retry"|"misconfigured"|"rejected"}
function credentials(){
  const email=process.env.UNIBIX_FCM_CLIENT_EMAIL?.trim(),pem=process.env.UNIBIX_FCM_PRIVATE_KEY?.trim()?.replace(/\\n/g,"\n")
  if(!email||!/^[a-z0-9][a-z0-9-]{2,80}@unibix-to4184\.iam\.gserviceaccount\.com$/.test(email)||!pem||pem.length>15000)return null
  try{const key=createPrivateKey(pem);return key.asymmetricKeyType==="rsa"?{email,key}:null}catch{return null}
}
const tokenPattern=/^[A-Za-z0-9._~+/=\-]{15,3500}$/
function external(now:number){
  const t=process.env.UNIBIX_FCM_ACCESS_TOKEN?.trim()
  const exp=Date.parse(process.env.UNIBIX_FCM_ACCESS_TOKEN_EXPIRES_AT??"")
  return t&&tokenPattern.test(t)&&exp>now+30_000&&exp<=now+3_600_000?t:null
}
export const hasFcmConfig=()=>!!credentials()||!!external(Date.now())
const encode=(x:object)=>Buffer.from(JSON.stringify(x)).toString("base64url")
export function makeFcmSender(fetcher:typeof fetch=fetch,now=Date.now){
  const c=credentials()
  type Grant={token:string;expires:number}
  let cache:Grant|null=null, pending:Promise<Grant|null>|null=null
  async function token(){
    const t=external(now());if(t)return t
    if(!c)return null
    if(cache&&cache.expires>now()+60_000)return cache.token
    if(!pending){
      const iat=Math.floor(now()/1000)
      const unsigned=encode({alg:"RS256",typ:"JWT"})+"."+encode({iss:c.email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:oauth,iat,exp:iat+3600})
      const assertion=unsigned+"."+sign("RSA-SHA256",Buffer.from(unsigned),c.key).toString("base64url")
      pending=fetcher(oauth,{method:"POST",redirect:"error",signal:AbortSignal.timeout(8000),headers:{"Content-Type":"application/x-www-form-urlencoded"},
        body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})}).then(async r=>{
        if(!r.ok)return null
        const v=await r.json()
        return typeof v.access_token==="string"&&tokenPattern.test(v.access_token)&&Number.isFinite(v.expires_in)&&v.expires_in>0
          ?{token:v.access_token,expires:now()+Math.min(3600,v.expires_in)*1000}:null
      }).catch(()=>null)
    }
    const used=pending
    cache=await used
    if(pending===used)pending=null
    return cache?.token??null
  }
  const send=async(device:string,notice:Notice,validateOnly=false):Promise<Result>=>{
    if(!/^[A-Za-z0-9_:-]{40,512}$/.test(device))return {status:"rejected"}
    const title=notice.title.trim(),body=notice.body.trim(),route=notice.route??"home"
    if(!title||title.length>120||!body||body.length>400||/[\u0000-\u001f\u007f]/.test(title+body)||!["home","settings","cbt"].includes(route))return {status:"rejected"}
    const bearer=await token();if(!bearer)return {status:"misconfigured"}
    try{
      const r=await fetcher(sendUrl,{method:"POST",redirect:"error",signal:AbortSignal.timeout(10000),headers:{"Content-Type":"application/json",Authorization:`Bearer ${bearer}`},
        body:JSON.stringify({validate_only:validateOnly,message:{token:device,notification:{title,body},data:{route},
          android:{ttl:"86400s",priority:"HIGH",notification:{channel_id:"unibix-fuoye-announcements"}}}})})
      if(r.ok)return {status:"accepted"}
      if(r.status===401){cache=null;return {status:"misconfigured"}}
      const v=await r.json().catch(()=>({}))
      if(Array.isArray(v?.error?.details)&&v.error.details.some((x:{errorCode?:string})=>x.errorCode==="UNREGISTERED"))return {status:"unregistered"}
      return {status:r.status===403?"misconfigured":r.status===429||r.status>=500?"retry":"rejected"}
    }catch{return {status:"retry"}}
  }
  return Object.assign(send,{canAuthenticate:async()=>!!await token()})
}
