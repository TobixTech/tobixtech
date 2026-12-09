import {urgentCampusPayload} from "./urgent-campus-payload.mjs"
import {aiReplyPushPayload} from "./ai-reply-push-payload.mjs"
import "server-only"
import {createPrivateKey,sign} from "node:crypto"
import {headers} from "next/headers"
import {pushImageUrl} from "./push-image"
const project="unibix-to4184"
const oauth="https://oauth2.googleapis.com/token"
const messagingScope="https://www.googleapis.com/auth/firebase.messaging"
const stsUrl="https://sts.googleapis.com/v1/token"
const vercelTeam="tobixtech-s-projects"
const vercelProject="v0-tobix-tech-website"
const workloadIssuer=`https://oidc.vercel.com/${vercelTeam}`
const workloadAudience=`https://vercel.com/${vercelTeam}`
const workloadSubject=`owner:${vercelTeam}:project:${vercelProject}:environment:production`
const sender=`unibix-push-sender@${project}.iam.gserviceaccount.com`
const iamUrl=`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${sender}:generateAccessToken`
const sendUrl=`https://fcm.googleapis.com/v1/projects/${project}/messages:send`
type Notice={title:string;body:string;route?:"home"|"settings"|"cbt";imageAssetId?:string}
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
// The Vercel runtime injects this request header; do not use a build/dev token fallback.
const readOidc=async()=>(await headers()).get("x-vercel-oidc-token")
const wifSelected=()=>process.env.UNIBIX_FCM_WIF_PROVIDER!==undefined
function wifProvider(){
  const provider=process.env.UNIBIX_FCM_WIF_PROVIDER?.trim()
  if(process.env.VERCEL!=="1"||process.env.VERCEL_ENV!=="production"||!provider)return null
  return /^projects\/[0-9]{6,16}\/locations\/global\/workloadIdentityPools\/[a-z][a-z0-9-]{2,31}\/providers\/[a-z][a-z0-9-]{2,31}$/.test(provider)?provider:null
}
export const hasFcmConfig=()=>wifSelected()?!!wifProvider():!!credentials()||!!external(Date.now())
type Grant={token:string;expires:number}
function validAssertion(raw:string,now:number){
  if(raw.length>10000||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(raw))return false
  try{
    const [h,p]=raw.split(".")
    const head=JSON.parse(Buffer.from(h,"base64url").toString("utf8"))
    const c=JSON.parse(Buffer.from(p,"base64url").toString("utf8"))
    // Filter before network calls. Google STS, not this decode, verifies the signature.
    return head?.alg==="RS256"&&typeof head.kid==="string"&&head.kid.length>0
      &&c?.iss===workloadIssuer&&c.aud===workloadAudience&&c.sub===workloadSubject
      &&Number.isSafeInteger(c.exp)&&c.exp*1000>now+30_000
  }catch{return false}
}
async function federatedGrant(fetcher:typeof fetch,now:()=>number,provider:string,oidc:typeof readOidc):Promise<Grant|null>{
  const assertion=await oidc()
  if(!assertion||!validAssertion(assertion,now()))return null
  const exchanged=await fetcher(stsUrl,{method:"POST",redirect:"error",signal:AbortSignal.timeout(8000),cache:"no-store",
    headers:{"Content-Type":"application/x-www-form-urlencoded"},
    body:new URLSearchParams({
      grant_type:"urn:ietf:params:oauth:grant-type:token-exchange",
      audience:`//iam.googleapis.com/${provider}`,
      scope:"https://www.googleapis.com/auth/cloud-platform",
      requested_token_type:"urn:ietf:params:oauth:token-type:access_token",
      subject_token_type:"urn:ietf:params:oauth:token-type:jwt",
      subject_token:assertion,
    })})
  if(!exchanged.ok)return null
  const sts=await exchanged.json()
  if(typeof sts?.access_token!=="string"||!tokenPattern.test(sts.access_token)||String(sts.token_type).toLowerCase()!=="bearer")return null
  const minted=await fetcher(iamUrl,{method:"POST",redirect:"error",signal:AbortSignal.timeout(8000),cache:"no-store",
    headers:{"Content-Type":"application/json",Authorization:`Bearer ${sts.access_token}`},
    body:JSON.stringify({scope:[messagingScope],lifetime:"900s"})})
  if(!minted.ok)return null
  const token=await minted.json()
  const expires=Date.parse(typeof token?.expireTime==="string"?token.expireTime:"")
  return typeof token?.accessToken==="string"&&tokenPattern.test(token.accessToken)&&expires>now()+60_000&&expires<=now()+960_000
    ?{token:token.accessToken,expires}:null
}
const encode=(x:object)=>Buffer.from(JSON.stringify(x)).toString("base64url")
export function makeFcmSender(fetcher:typeof fetch=fetch,now=Date.now,oidc=readOidc){
  const useWif=wifSelected()
  const provider=useWif?wifProvider():null
  const c=useWif?null:credentials()
  let cache:Grant|null=null, pending:Promise<Grant|null>|null=null
  async function token(){
    const t=useWif?null:external(now());if(t)return t
    if(!c&&!provider)return null
    if(cache&&cache.expires>now()+60_000)return cache.token
    if(!pending&&provider)pending=federatedGrant(fetcher,now,provider,oidc).catch(()=>null)
    if(!pending&&c){
      const iat=Math.floor(now()/1000)
      const unsigned=encode({alg:"RS256",typ:"JWT"})+"."+encode({iss:c.email,scope:messagingScope,aud:oauth,iat,exp:iat+3600})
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
    if(!used)return null
    cache=await used
    if(pending===used)pending=null
    return cache?.token??null
  }
  const submit=async(bearer:string,payload:object):Promise<Result>=>{
    try{
      const r=await fetcher(sendUrl,{method:"POST",redirect:"error",signal:AbortSignal.timeout(10000),headers:{"Content-Type":"application/json",Authorization:"Bearer "+bearer},body:JSON.stringify(payload)})
      if(r.ok)return {status:"accepted"}
      if(r.status===401){cache=null;return {status:"misconfigured"}}
      const v=await r.json().catch(()=>({}))
      if(Array.isArray(v?.error?.details)&&v.error.details.some((x:{errorCode?:string})=>x.errorCode==="UNREGISTERED"))return {status:"unregistered"}
      return {status:r.status===403?"misconfigured":r.status===429||r.status>=500?"retry":"rejected"}
    }catch{return {status:"retry"}}
  }
  const send=async(device:string,notice:Notice,validateOnly=false):Promise<Result>=>{
    if(!/^[A-Za-z0-9_:-]{40,512}$/.test(device))return {status:"rejected"}
    const title=notice.title.trim(),body=notice.body.trim(),route=notice.route??"home"
    if(!title||title.length>120||!body||body.length>400||/[\u0000-\u001f\u007f]/.test(title+body)||!["home","settings","cbt"].includes(route))return {status:"rejected"}
    const image=notice.imageAssetId===undefined?null:pushImageUrl(notice.imageAssetId)
    if(notice.imageAssetId!==undefined&&(!image||route==="cbt"))return {status:"rejected"}
    const bearer=await token();if(!bearer)return {status:"misconfigured"}
    return submit(bearer,{validate_only:validateOnly,message:{token:device,notification:{title,body},data:{route},
      android:{ttl:"86400s",priority:"HIGH",notification:{channel_id:"unibix-fuoye-announcements",...(image?{image}:{})}}}})
  }
  // Authenticate first; claim the current opted-in device only after any token refresh.
  const sendAiReply=async(claim:()=>Promise<{requestId:string;device:string}|null>,validateOnly=false):Promise<Result|null>=>{
    const bearer=await token()
    if(!bearer)return {status:"misconfigured"}
    const target=await claim()
    if(!target)return null
    const payload=aiReplyPushPayload(target.device,target.requestId,validateOnly)
    return payload?submit(bearer,payload):{status:"rejected"}
  }
  const sendUrgentCampusNotice=async(current:()=>Promise<{device:string;id:string;title:string;expiresAt:string}|null>):Promise<Result|null>=>{
    const bearer=await token()
    if(!bearer)return {status:"misconfigured"}
    const target=await current()
    if(!target)return null
    const payload=urgentCampusPayload(target,now())
    return payload?submit(bearer,payload):{status:"rejected"}
  }
  return Object.assign(send,{sendAiReply,sendUrgentCampusNotice,canAuthenticate:async()=>!!await token()})
}
