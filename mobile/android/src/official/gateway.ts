import type { CampusContentTransport, CampusDetail, CampusSection, CampusSummary } from "../campus/content-screen"
import { parseExamCataloguePage, type ExamCatalogueQuery, type ExamCataloguePage } from "../cbt/catalogue"
import { parseRoomsExtras } from "../campus/rooms-model"
import type { AttemptTransport } from "../cbt/screen"
import type { ExamResult } from "../cbt/contract"
import { guideId, parseGuideCard, parseStudyGuide, type StudyTransport } from "../study/model"
import { normalizedDisplayName, type CampusProfile } from "../account/profile-model"

type Session = { access:string; refresh:string; expiresAt:number }
type Runner = typeof fetch
export type SessionVault = {read():Promise<string|null>;write(refresh:string):Promise<void>;clear():Promise<void>}
export class AuthRequestError extends Error {
  readonly status:number
  readonly authCode?:string
  constructor(status:number,authCode?:string){super("Request couldn’t be completed");this.status=status;this.authCode=authCode}
}
class ConnectionRequestError extends Error {constructor(){super("Could not reach the server")}}
export class RestoreRequestError extends Error {
  readonly phase:"auth"|"campus"
  constructor(phase:"auth"|"campus"){super(phase==="auth"?"Could not reach the sign-in service. Your saved sign-in was kept.":"Could not restore your campus dashboard. Your saved sign-in was kept.");this.phase=phase}
}
const refreshPath="/auth/v1/token?grant_type=refresh_token"
const invalidRefreshCodes=new Set(["refresh_token_not_found","refresh_token_already_used","session_not_found","session_expired","user_not_found"])
const restorePhaseBudgetMs=15_000
const restoreBackoffMs=800
const transientRestore=(error:unknown)=>error instanceof ConnectionRequestError||
  (error instanceof AuthRequestError&&(error.status===408||error.status>=500))

const authOrigin = "https://hvilzrdcdcgtbxkkbjag.supabase.co"
export const schoolOrigin = "https://tobixfuoye.com.ng"
const api = schoolOrigin + "/api/unibix/v1"
import {officialCampusSource} from "../push/urgent-campus"

const verifiedKey = (value:string) => /^sb_publishable_[A-Za-z0-9_-]{12,200}$/.test(value)
const actions = {
  ub_beta_profile:"profile", ub_beta_complete_profile:"complete-profile", ub_beta_update_profile:"update-profile",
  ub_beta_start:"start",ub_beta_save:"save",ub_beta_submit:"submit",
  ub_beta_guide_list:"guide-list",ub_beta_guide:"guide",ub_beta_content_list:"campus-list",ub_beta_content_detail:"campus-detail",
} as const
const object=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v)
const str=(v:unknown):v is string=>typeof v==="string"
function checkedEmail(email:string){
  const clean=email.trim().toLowerCase()
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)||clean.length>254)throw new Error("Enter a valid email")
  return clean
}
const safeId=(v:unknown):v is string=>str(v)&&/^[a-z0-9-]{1,100}$/i.test(v)

export type SchoolExam=Awaited<ReturnType<SchoolGateway["exams"]>>[number]

export class SchoolGateway {
  private session:Session|null=null
  // Authenticated by the sign-in service, but not usable until campus profile validation.
  private pendingRestore:Session|null=null
  private generation=0
  private awaitingProfile=false
  private updating:Promise<Session>|null=null
  private restoring:Promise<CampusProfile|null>|null=null
  private readonly publicKey:string
  private readonly runner:Runner
  private readonly now:()=>number
  private readonly vault?:SessionVault
  private vaultQueue:Promise<void>=Promise.resolve()
  constructor(publicKey:string,runner:Runner=fetch,now:()=>number=Date.now,vault?:SessionVault){
    if(!verifiedKey(publicKey))throw new Error("Invalid school configuration")
    this.publicKey=publicKey;this.runner=runner;this.now=now;this.vault=vault
  }
  async ready(signal?:AbortSignal){
    const response=await this.runner(api,{headers:{Accept:"application/json"},redirect:"error",signal})
    if(response.url&&response.url!==api)return false
    return response.ok&&(await response.json())?.mobile===1
  }
  private async send(path:string,body:Record<string,unknown>|undefined,bearer?:string,signal?:AbortSignal,timeoutMs?:number) {
    if(signal?.aborted)throw new Error("Request cancelled")
    const controller=new AbortController()
    const onAbort=()=>controller.abort()
    signal?.addEventListener("abort",onAbort,{once:true})
    const timeout=timeoutMs??(path==="/api/unibix/v1"&&body?.action==="tobix-ai-chat"?30000:
      path===refreshPath||(path==="/api/unibix/v1"&&body?.action==="profile")?25000:12000)
    let rejectAbort:(()=>void)|undefined
    const cancelled=new Promise<never>((_,reject)=>{
      rejectAbort=()=>reject(signal?.aborted?new Error("Request cancelled"):new ConnectionRequestError())
      controller.signal.addEventListener("abort",rejectAbort,{once:true})
      if(controller.signal.aborted)rejectAbort()
    })
    const timer=setTimeout(()=>controller.abort(),timeout)
    try {return await Promise.race([cancelled,(async()=>{
      const isDrops=path==="/api/drops"||/^\/api\/drops\?(?:view=inbox&offset=[0-9]{1,3}|award=[a-f0-9-]{36})$/i.test(path)
      const isSchool=path==="/api/unibix/study-partners"||path==="/api/unibix/v1"||path==="/api/unibix/weekly-cbt"||isDrops||path==="/api/unibix/anonymous-talk"||path==="/api/unibix/marketplace"
      const destination=(isSchool?schoolOrigin:authOrigin)+path
      let response:Response
      try{response=await this.runner(destination,{
        method:isDrops&&body===undefined?"GET":"POST",redirect:"error",signal:controller.signal,
        headers:{Accept:"application/json","Content-Type":"application/json",...(!isSchool?{apikey:this.publicKey}:{}),...(bearer?{Authorization:`Bearer ${bearer}`}:{})},
        body:body===undefined?undefined:JSON.stringify(body),
      })}catch(e){if(signal?.aborted)throw e;throw new ConnectionRequestError()}
      if(response.url&&response.url!==destination)throw new Error("Unexpected network destination")
      if(!response.ok){
        let authCode:string|undefined
        if(path===refreshPath&&[400,401,403].includes(response.status)){
          // Only an explicit Supabase session error is proof of expired/revoked sign-in.
          // A carrier/CDN/HTML error must never erase the stored refresh token.
          try{const raw=await response.text();if(raw.length<4096){
            const value=JSON.parse(raw) as unknown
            if(object(value)){const c=value.error_code??value.code;if(str(c)&&invalidRefreshCodes.has(c))authCode=c}
          }}catch{}
        }
        throw new AuthRequestError(response.status,authCode)
      }
      if(response.status===204)return null
      let raw:string
      try{raw=await response.text()}catch(e){if(signal?.aborted)throw e;throw new ConnectionRequestError()}
      if(raw.length>3_000_000)throw new Error("Response exceeded allowed size")
      if(!raw)return null
      return JSON.parse(raw) as unknown
    })()])}finally{
      clearTimeout(timer);signal?.removeEventListener("abort",onAbort)
      if(rejectAbort)controller.signal.removeEventListener("abort",rejectAbort)
    }
  }
  private readSession(data:unknown):Session{
    if(!object(data)||!str(data.access_token)||!str(data.refresh_token)||
      !/^[A-Za-z0-9._-]{20,10000}$/.test(data.access_token)||!data.refresh_token||
      data.refresh_token.length>2000||typeof data.expires_in!=="number"||!Number.isFinite(data.expires_in)||data.expires_in<=0)throw new Error("Invalid session")
    return {access:data.access_token,refresh:data.refresh_token,expiresAt:this.now()+Math.min(86400,data.expires_in)*1000}
  }
  private saveVault(g:number,refresh:string|null){
    if(!this.vault)return Promise.resolve()
    const vault=this.vault
    const task=this.vaultQueue.then(async()=>{
      if(g!==this.generation)return
      if(refresh===null)await vault.clear()
      else await vault.write(refresh)
    })
    this.vaultQueue=task.catch(()=>{})
    return task
  }
  async backgroundProfile(){
    if(this.restoring)return this.restoring
    if(this.awaitingProfile)return null
    return this.session?this.profile():this.restore()
  }
  restore(){
    if(this.restoring)return this.restoring
    const task=this.restoreFromDevice()
    this.restoring=task
    const settle=()=>{if(this.restoring===task)this.restoring=null}
    void task.then(settle,settle)
    return task
  }
  // Bound the entire phase, including backoff, rather than stacking two full timeouts.
  // Refresh may have succeeded server-side even if its response was lost.
  private async restoreAttempt<T>(g:number,run:(budget:number)=>Promise<T>,refreshing=false):Promise<T>{
    if(g!==this.generation)throw new Error("Sign-in cancelled")
    const deadline=performance.now()+restorePhaseBudgetMs
    try{return await run(restorePhaseBudgetMs)}catch(error){
      if(!transientRestore(error)||g!==this.generation||deadline-performance.now()<restoreBackoffMs+1000)throw error
      await new Promise<void>(resolve=>setTimeout(resolve,restoreBackoffMs))
      if(g!==this.generation)throw new Error("Sign-in cancelled")
      const remaining=Math.floor(deadline-performance.now())
      if(remaining<1000)throw error
      try{return await run(remaining)}catch(second){
        if(refreshing&&second instanceof AuthRequestError&&second.authCode)throw new ConnectionRequestError()
        throw second
      }
    }
  }
  private async restoreFromDevice(){
    if(!this.vault)return null
    const g=this.generation
    const refresh=await this.vault.read()
    if(g!==this.generation)return null
    if(!refresh||refresh.length>2000){
      this.pendingRestore=null
      if(refresh)await this.saveVault(g,null)
      return null
    }
    let phase:"auth"|"campus"="auth"
    this.session=null
    try{
      let verified=this.pendingRestore
      if(!verified||verified.refresh!==refresh||verified.expiresAt-this.now()<=30_000){
        this.pendingRestore=null
        const returned=await this.restoreAttempt(g,budget=>this.send(refreshPath,{refresh_token:refresh},undefined,undefined,budget),true)
        if(g!==this.generation)return null
        verified=this.readSession(returned)
        // Persist rotated credentials before any campus operation.
        await this.saveVault(g,verified.refresh)
        if(g!==this.generation)return null
        this.pendingRestore=verified
      }
      phase="campus"
      const token=verified.access
      const profile=await this.restoreAttempt(g,async budget=>this.readProfile(await this.send("/api/unibix/v1",{action:"profile"},token,undefined,budget)))
      if(g!==this.generation)return null
      this.session=verified;this.pendingRestore=null
      return profile
    }catch(error){
      if(g!==this.generation)return null
      this.session=null
      if(phase==="auth"&&error instanceof AuthRequestError&&error.authCode&&invalidRefreshCodes.has(error.authCode)){
        this.pendingRestore=null
        await this.saveVault(g,null)
        return null
      }
      // Keep the vault after transport/uncertain errors. The pending token is
      // intentionally invisible to profile(), access() and all other requests.
      throw new RestoreRequestError(phase)
    }
  }
  async requestCampusCode(email:string){
    if(!await this.ready())throw new Error("Mobile sign-in is not enabled by TobixFuoye")
    await this.send("/auth/v1/otp",{email:checkedEmail(email),create_user:true})
  }
  async verifyCampusCode(email:string,code:string){
    const token=code.trim()
    if(!/^(?:\d{6}|\d{8})$/.test(token))throw new Error("Enter the code from your email")
    return this.completeSignIn({email:checkedEmail(email),token,type:"email"},true)
  }
  async completeCampusProfile(displayName:string){
    if(!this.awaitingProfile)throw new Error("Verify your email first")
    const name=normalizedDisplayName(displayName)
    if(!name)throw new Error("Enter your full name")
    const generation=this.generation
    const profile=this.readProfile(await this.rpc("ub_beta_complete_profile",{p_name:name}))
    if(generation!==this.generation)throw new Error("Sign-in cancelled")
    await this.saveVault(generation,this.session?.refresh??null)
    if(generation!==this.generation)throw new Error("Sign-in cancelled")
    this.awaitingProfile=false
    return profile
  }
  private async completeSignIn(credentials:Record<string,string>,allowNew=false){
    const g=++this.generation
    this.session=null;this.pendingRestore=null;this.awaitingProfile=false
    this.updating=null;this.restoring=null
    await this.saveVault(g,null)
    const data=await this.send("/auth/v1/verify",credentials)
    if(g!==this.generation)throw new Error("Sign-in cancelled")
    this.session=this.readSession(data)
    this.awaitingProfile=true
    try{
      const row=await this.rpc("ub_beta_profile")
      if(row===null&&allowNew)return null
      const profile=this.readProfile(row)
      await this.saveVault(g,this.session?.refresh??null)
      if(g!==this.generation)throw new Error("Sign-in cancelled")
      this.awaitingProfile=false
      return profile
    }
    catch(e){if(g===this.generation){this.session=null;this.awaitingProfile=false;this.updating=null;await this.saveVault(g,null)}throw e}
  }
  private async access():Promise<string>{
    if(!this.session)throw new Error("Sign-in required")
    if(this.session.expiresAt-this.now()>30000)return this.session.access
    if(!this.updating){
      const g=this.generation
      const active=this.send("/auth/v1/token?grant_type=refresh_token",{refresh_token:this.session.refresh})
        .then(async data=>{
          if(g!==this.generation)throw new Error("Sign-in required")
          this.session=this.readSession(data)
          const updated=this.session
          if(!this.awaitingProfile)await this.saveVault(g,updated.refresh)
          if(g!==this.generation)throw new Error("Sign-in required")
          return updated
        })
      this.updating=active
      void active.then(()=>{if(this.updating===active)this.updating=null},()=>{if(this.updating===active)this.updating=null})
    }
    return (await this.updating).access
  }
  private rpc(name:keyof typeof actions,args:Record<string,unknown>={},signal?:AbortSignal){
    return this.request(actions[name],args,signal)
  }
  async request(action:string,args:Record<string,unknown>={},signal?:AbortSignal){
    if(!/^[a-z][a-z-]{1,30}$/.test(action))throw new Error("Invalid action")
    const g=this.generation
    const token=await this.access()
    if(g!==this.generation)throw new Error("Sign-in required")
    const response=await this.send("/api/unibix/v1",{...args,action},token,signal)
    if(g!==this.generation)throw new Error("Sign-in required")
    return response
  }
  async askLive(body:Record<string,unknown>,signal:AbortSignal|undefined,preview:(text:string)=>void,streamFetch:typeof fetch){
    const g=this.generation,token=await this.access()
    if(signal?.aborted||g!==this.generation)throw Error("Cancelled")
    const c=new AbortController(),stop=()=>c.abort(),timer=setTimeout(stop,30000)
    signal?.addEventListener("abort",stop,{once:true})
    try{
      const r=await streamFetch(api,{method:"POST",redirect:"error",signal:c.signal,
        headers:{Accept:"application/x-ndjson","Content-Type":"application/json",Authorization:"Bearer "+token},
        body:JSON.stringify({...body,action:"tobix-ai-chat"})})
      if(r.url&&r.url!==api)throw Error("Unexpected destination")
      if(!r.ok)throw new AuthRequestError(r.status)
      if(!r.headers.get("content-type")?.startsWith("application/x-ndjson")){
        const value=await r.json()
        if(g!==this.generation||c.signal.aborted)throw Error("Cancelled")
        return value
      }
      const reader=r.body?.getReader()
      if(!reader)throw Error("No stream")
      const decode=new TextDecoder()
      let buffer="",bytes=0
      for(;;){
        const {value,done}=await reader.read()
        if(done||g!==this.generation||c.signal.aborted)throw Error("Incomplete reply")
        bytes+=value.byteLength
        if(bytes>2000000)throw Error("Reply too large")
        buffer+=decode.decode(value,{stream:true})
        const lines=buffer.split("\n");buffer=lines.pop()!
        for(const line of lines){
          const x=JSON.parse(line)
          if(typeof x.reply==="string"&&x.reply.length<=3000)return {reply:x.reply}
          if(typeof x.preview!=="string"||x.preview.length>3000)throw Error("Invalid reply")
          preview(x.preview)
        }
      }
    }finally{clearTimeout(timer);signal?.removeEventListener("abort",stop);c.abort()}
  }
  // Supabase Realtime Phoenix v1 JSON framing. No credentials in the URL except
  // the public project key. The server only sends an empty refresh signal.
  watchStudy(channel:string,wake:()=>void){
    if(!/^study:[a-f0-9-]{36}$/.test(channel))return ()=>{}
    const generation=this.generation
    let stopped=false,socket:WebSocket|undefined,retry:ReturnType<typeof setTimeout>|undefined
    let heartbeat:ReturnType<typeof setInterval>|undefined,seq=0,delay=2000
    const valid=()=>!stopped&&this.generation===generation
    const reconnect=()=>{
      clearInterval(heartbeat)
      if(valid()){retry=setTimeout(()=>void connect(),delay);delay=Math.min(delay*2,60000)}
    }
    const connect=async()=>{
      try{
        const token=await this.access()
        if(!valid())return
        const ws=socket=new WebSocket(authOrigin.replace("https:","wss:")+"/realtime/v1/websocket?apikey="+encodeURIComponent(this.publicKey)+"&vsn=1.0.0")
        const topic="realtime:"+channel
        const send=(event:string,payload:object)=>ws.send(JSON.stringify({topic:event==="heartbeat"?"phoenix":topic,event,payload,ref:String(++seq)}))
        ws.onopen=()=>{
          if(!valid()){ws.close();return}
          send("phx_join",{config:{private:true,broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[]},access_token:token})
          heartbeat=setInterval(()=>{
            if(!valid()||ws.readyState!==1){ws.close();return}
            send("heartbeat",{})
            void this.access().then(access=>{if(valid()&&ws.readyState===1&&access!==token)send("access_token",{access_token:access})}).catch(()=>ws.close())
          },25000)
        }
        ws.onmessage=e=>{
          if(!valid())return
          try{
            const m=JSON.parse(String(e.data))
            if(m.topic!==topic)return
            if(m.event==="phx_error"||m.event==="phx_close"||m.payload?.status==="error"){ws.close();return}
            if(m.event==="phx_reply"&&m.payload?.status==="ok")delay=2000
            if(m.event==="broadcast"&&m.payload?.event==="refresh")wake()
          }catch{/* Ignore malformed frames. */}
        }
        ws.onclose=reconnect
        ws.onerror=()=>ws.close()
      }catch{reconnect()}
    }
    void connect()
    return ()=>{stopped=true;clearInterval(heartbeat);clearTimeout(retry);socket?.close()}
  }
  async partners(input:Record<string,unknown>,signal?:AbortSignal){
    const g=this.generation,token=await this.access()
    if(g!==this.generation)throw new AuthRequestError(401)
    const data=await this.send("/api/unibix/study-partners",input,token,signal)
    if(g!==this.generation)throw new AuthRequestError(401)
    return data
  }
  async weeklyCbt(action:"status"|"start"|"submit"|"leaderboard"|"save"|"signal",args:Record<string,unknown>,signal?:AbortSignal){
    const g=this.generation, token=await this.access()
    if(g!==this.generation)throw new Error("Sign-in required")
    const response=await this.send("/api/unibix/weekly-cbt",{...args,action},token,signal)
    if(g!==this.generation)throw new Error("Sign-in required")
    return response
  }
  async nativeDrops(action:"inbox"|"history"|"item"|"claim",args:Record<string,unknown>,signal?:AbortSignal){
    const g=this.generation, token=await this.access()
    if(g!==this.generation)throw new Error("Sign-in required")
    const offset=args.offset??0
    if(action==="history"&&(typeof offset!=="number"||!Number.isInteger(offset)||offset<0||offset>500||offset%20!==0))throw new Error("Invalid page")
    const id=args.awardId
    if(action==="item"&&(typeof id!=="string"||! /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)))throw new Error("Invalid Drop")
    const path=action==="history"?"/api/drops?view=inbox&offset="+offset:action==="item"?"/api/drops?award="+id:"/api/drops"
    const r=await this.send(path,action==="claim"?args:undefined,token,signal)
    if(g!==this.generation)throw new Error("Sign-in required")
    return r
  }
  async anonymousTalk(action:"list"|"mine"|"submit"|"report"|"withdraw",args:Record<string,unknown>,signal?:AbortSignal){
    const g=this.generation,token=await this.access()
    if(g!==this.generation)throw new Error("Sign-in required")
    const result=await this.send("/api/unibix/anonymous-talk",{...args,action},token,signal)
    if(g!==this.generation)throw new Error("Sign-in required")
    return result
  }
  async marketplace(input:Record<string,unknown>,signal?:AbortSignal){
    const g=this.generation,token=await this.access()
    if(g!==this.generation)throw new Error("Sign-in required")
    const result=await this.send("/api/unibix/marketplace",input,token,signal)
    if(g!==this.generation)throw new Error("Sign-in required")
    return result
  }
  private readProfile(v:unknown):CampusProfile{
    if(!object(v)||v.campus!=="fuoye"||!str(v.email)||!v.email.includes("@")||!str(v.displayName)
       ||!normalizedDisplayName(v.displayName))throw new Error("FUOYE account profile not found")
    return {campus:"fuoye",email:v.email,displayName:v.displayName}
  }
  async profile(){return this.readProfile(await this.rpc("ub_beta_profile"))}
  async saveDisplayName(displayName:string){
    const name=normalizedDisplayName(displayName)
    if(!name)throw new Error("Invalid display name")
    return this.readProfile(await this.rpc("ub_beta_update_profile",{p_name:name}))
  }
  async signOut(){
    const old=this.session??this.pendingRestore; const refreshWasRunning=this.updating
    const g=++this.generation;this.session=null;this.pendingRestore=null;this.awaitingProfile=false;this.updating=null;this.restoring=null
    await this.saveVault(g,null)
    // Clearing local auth is unconditional; report remotely unconfirmed if logout fails.
    if(old)await this.send("/auth/v1/logout?scope=local",undefined,old.access)
    if(refreshWasRunning)await refreshWasRunning.catch(()=>{})
  }
  async exams(signal?:AbortSignal):Promise<{id:string;title:string;code:string;frozen:boolean;visual:boolean}[]>{
    const g=this.generation, token=await this.access()
    const raw=await this.send("/api/unibix/v1",{action:"exam-list"},token,signal)
    if(g!==this.generation||!Array.isArray(raw)||raw.length>50)throw new Error("Exam library unavailable")
    return raw.map(v=>{
      if(!object(v)||!safeId(v.id)||!str(v.title)||v.title.length>250||!str(v.code)||v.code.length>30||
         typeof v.frozen!=="boolean"||typeof v.visual!=="boolean")throw new Error("Invalid exam listing")
      return {id:v.id,title:v.title,code:v.code,frozen:v.frozen,visual:v.visual}
    })
  }
  async examsPage(query:ExamCatalogueQuery,signal:AbortSignal):Promise<ExamCataloguePage>{
    const response=await this.request("exam-page",{...query},signal)
    const result=parseExamCataloguePage(response)
    if(!result)throw new Error("Exam catalogue unavailable")
    return result
  }
  attempt(examId:string,existingAttempt?:string):AttemptTransport{
    if(!safeId(examId)||(existingAttempt!==undefined&&!safeId(existingAttempt)))throw new Error("Invalid exam")
    return {
      startOrResume:()=>this.rpc("ub_beta_start",{p_exam:examId,p_compact:true,...(existingAttempt?{p_attempt:existingAttempt}:{})}),
      saveBatch:(attempt,changes,revision)=>this.rpc("ub_beta_save",{
        p_exam:examId,p_attempt:attempt,p_changes:changes,...(revision?{p_revision:revision}:{})
      }),
      save:(attempt,question,option,revision)=>{
        if(![attempt,question,option].every(safeId))throw new Error("Invalid selection")
        return this.rpc("ub_beta_save",{p_exam:examId,p_attempt:attempt,p_question:question,p_option:option,...(revision?{p_revision:revision}:{})})
      },
      submit:async attempt=>{
        if(!safeId(attempt))throw new Error("Invalid attempt")
        const result=await this.rpc("ub_beta_submit",{p_exam:examId,p_attempt:attempt})
        if(!object(result)||result.attemptId!==attempt||!Number.isInteger(result.score)||!Number.isInteger(result.total)||
          (result.score as number)<0||(result.total as number)<1||(result.total as number)>200||
          (result.score as number)>(result.total as number)||!Array.isArray(result.review)||
          result.review.length!==result.total)throw new Error("No verified result")
        const ids=new Set<string>()
        const review=result.review.map(row=>{
          if(!object(row)||!safeId(row.questionId)||ids.has(row.questionId)||!safeId(row.correct)||
            (row.selected!==null&&!safeId(row.selected))||!str(row.explanation)||row.explanation.length>8000)throw new Error("Invalid review")
          ids.add(row.questionId)
          return {questionId:row.questionId,selected:row.selected,correct:row.correct,explanation:row.explanation}
        })
        const checked:ExamResult={attemptId:attempt,score:result.score as number,total:result.total as number,review}
        return checked
      },
    }
  }
  study():StudyTransport {
    return {
      list:async signal=>{
        const result=await this.rpc("ub_beta_guide_list",{},signal)
        if(!Array.isArray(result)||result.length>50)throw new Error("Invalid guide list")
        return result.flatMap(item=>{const card=parseGuideCard(item);return card?[card]:[]})
      },
      listPage:async(search,offset,signal)=>{
        const result=await this.request("guide-page",{p_search:String(search).slice(0,80),p_offset:offset},signal)
        if(!object(result)||!Array.isArray(result.items)||result.items.length>50||
          (result.nextOffset!==null&&(!Number.isSafeInteger(result.nextOffset)||Number(result.nextOffset)<=offset)))throw new Error("Invalid guide page")
        return {items:result.items.flatMap(item=>{const card=parseGuideCard(item);return card?[card]:[]}),nextOffset:result.nextOffset as number|null}
      },
      get:async(id,signal,download=false)=>{
        if(!guideId(id))throw new Error("Invalid guide")
        const raw=await this.rpc("ub_beta_guide",{p_id:id,onlinePreview:!download},signal)
        const item=parseStudyGuide(raw)
        if(!item||item.id!==id)throw new Error("Guide unavailable")
        return object(raw)&&raw.limited===true?{...item,limited:true}:item
      },
    }
  }
  content():CampusContentTransport{
    const sectionAllowed=(s:CampusSection)=>{if(!["talk","news","housing"].includes(s))throw new Error("Invalid section")}
    const summary=(v:unknown):CampusSummary=>{
      if(!object(v)||!safeId(v.id)||!str(v.title)||!v.title||v.title.length>250||!str(v.summary)||v.summary.length>3000||
        (v.label!==undefined&&v.label!==null&&(!str(v.label)||v.label.length>120)))throw new Error("Invalid record")
      return {id:v.id,title:v.title,summary:v.summary,label:typeof v.label==="string"?v.label:undefined,...parseRoomsExtras(v)}
    }
    return {
      list:async(section,signal)=>{
        sectionAllowed(section)
        const result=await this.rpc("ub_beta_content_list",{p_section:section},signal)
        if(!Array.isArray(result)||result.length>50)throw new Error("Invalid campus section")
        return result.map(summary)
      },
      detail:async(section,id,signal)=>{
        sectionAllowed(section)
        if(!safeId(id))throw new Error("Invalid record")
        const v=await this.rpc("ub_beta_content_detail",{p_section:section,p_id:id},signal)
        const item=summary(v)
        if(!object(v)||!str(v.body)||v.body.length>30000||item.id!==id)throw new Error("Invalid content")
        const detail:CampusDetail={...item,body:v.body,...parseRoomsExtras(v),officialSource:section==="news"?officialCampusSource(v.officialSource):undefined}
        return detail
      },
    }
  }
}
