"use client"
import {Alerts,Refresh,useInbox,type StudyAlert,type Subscribe} from "./alerts"
import {Planner,GroupList,PairChat,type Listing} from "./room"
import {useEffect,useRef,useState} from "react"
import {Box,Line,Action,Field,PartnerIdentity,Masthead,Flow,ChoiceBar,Section,Steps} from "./controls"
export type RequestBoard=(input:Record<string,unknown>,signal:AbortSignal)=>Promise<unknown>
export type Me={alias:string;department:string;level:number;courses:string[];goal:string;style:string;period:string;strength:string;focus:string}
type Match=Omit<Me,"strength"|"focus">&{id:string;score:number}
type Duel={id:string;submitted:boolean;scores:number[]|null;expires:string;questions:{prompt:string;choices:string[]}[]}
export type Pair=Omit<Match,"score"|"courses">&{pair:string;course:string;state:"accepted"|"incoming"|"outgoing";battle:Duel|null;
 messages:{mine:boolean;text:string}[];slot:{id:string;starts:string;mine:boolean;confirmed:boolean;done:boolean;partnerDone:boolean}|null}
export type Circle={id:string;course:string;target:number;host:boolean;name:string;joined:boolean;finished:number;members:{alias:string;finished:number}[]}
type Data={directory?:Listing[];titles?:Record<string,string>;me:Me|null;matches:Match[];connections:Pair[];blocked:{id:string;alias:string}[];circles?:Circle[]}
const empty={alias:"",department:"",level:"100",courses:"",period:"Evening",goal:"CBT practice",style:"Online",strength:"",focus:""}
const tabs=["Discover","Requests","Partners","Groups","Settings"] as const
type Tab=typeof tabs[number]
const errors:Record<number,string>={400:"Check your details. Use course codes like CHM 102. Keep messages free of contact details and links.",401:"Sign in with your verified student account.",403:"Check that you have an active, verified FUOYE profile.",404:"Study Partners is paused.",409:"This changed or is unavailable. Refresh to check the latest details.",429:"You’ve reached the limit. Try again later."}
const clock=(value:string)=>new Date(value).toLocaleString("en-NG",{timeZone:"Africa/Lagos",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})+" WAT"
export type Run=(action:string,payload?:Record<string,unknown>,next?:Tab)=>Promise<boolean>
export function Board({request,open,signIn,subscribe,initialAlert}:{initialAlert?:StudyAlert;subscribe?:Subscribe;request:RequestBoard;open:(course:string,learn:boolean)=>void;signIn?:()=>void}){
 const [d,setData]=useState<Data>(),[tab,go]=useState<Tab>("Discover"),[form,change]=useState(empty)
 const [info,setInfo]=useState(""),[status,setStatus]=useState(0),[busy,lock]=useState(false),[leaving,leave]=useState(false)
 const [chosen,focus]=useState("")
 const [destination,jump]=useState<StudyAlert>(),[visit,nextVisit]=useState(0)
 const inbox=useInbox(request,!!d?.me,subscribe)
 const opened=useRef(false)
 const [step,move]=useState(0)
 const flight=useRef<AbortController|null>(null)
 const run:Run=async(action,payload={},next)=>{
   if(flight.current)return false
   const c=new AbortController();flight.current=c;lock(true);setInfo("");setStatus(0)
   try{
     const data=await request({...payload,action},c.signal) as Data
     if(c.signal.aborted)return false
     if(!Array.isArray(data?.matches)||!Array.isArray(data?.connections))throw Error()
     setData(data)
     if(action!=="status")inbox.read()
     if(action==="leave"){change(empty);leave(false);move(0)}
     if(data.me&&(action==="save"||action==="status"))change({...data.me,level:String(data.me.level),courses:data.me.courses.join(", ")})
     if(!opened.current&&initialAlert&&action==="status"&&data.me){
       opened.current=true
       const exists=initialAlert.kind==="group"?data.circles?.some(g=>g.id===initialAlert.id&&g.joined):data.connections.some(p=>p.pair===initialAlert.id&&p.state==="accepted")
       if(exists){focus(initialAlert.id);jump(initialAlert);go(initialAlert.kind==="group"?"Groups":"Partners")}
       else setInfo("That study alert is no longer available.")
     }
     else if(next)go(next)
     else if(action==="status"&&!d?.me){
       if(data.connections.some(p=>p.state==="incoming"))go("Requests")
       else if(data.circles?.some(g=>!g.joined))go("Groups")
       else if(data.connections.some(p=>p.slot))go("Partners")
     }
     if(action!=="status")setInfo(({circle:"Group created. Open your room to plan a session.",enrol:"You joined the group.",save:"Matching is on. Invite a course mate or explore a group.",invite:"Request sent.",accept:"Connected. Plan a session together.",report:"Report sent. This student is blocked.",add:"Group invitation sent.",leave:"You’ve left Study Partners."} as Record<string,string>)[action]||"Updated.")
     return true
   }catch(e){
     if(c.signal.aborted)return false
     const code=Number((e as {status?:number})?.status)||503
     setStatus(code)
     if([401,403,404].includes(code)){setData(undefined);change(empty);move(0)}
     setInfo(code===409&&action==="battle"?"No battle available. This course needs five published practice questions.":code===409&&action==="plan"?"Choose a future time within 30 days or refresh your session.":errors[code]||"Couldn’t connect. Check your network and refresh.")
     return false
   }finally{if(flight.current===c){flight.current=null;lock(false)}}
 }
 useEffect(()=>{void run("status");return()=>{flight.current?.abort();flight.current=null}},[request])
 const me=d?.me,groups=d?.circles??[],pairs=d?.connections.filter(p=>p.state==="accepted")??[]
 const pending=d?.connections.filter(p=>p.state!=="accepted")??[]
 const field=(k:keyof typeof empty,label:string,hint:string)=><Field label={label} hint={hint} value={form[k]} update={v=>change({...form,[k]:v})}/>
 const choices=(k:keyof typeof empty,title:string,options:string[])=><Box><Line>{title}</Line><Box row>{options.map(o=><Action key={o} solid={form[k]===o} label={o} onPress={()=>change({...form,[k]:o})}/>)}</Box></Box>
 function follow(a:StudyAlert){
   if(busy)return
   const present=a.kind==="group"?groups.some(g=>g.id===a.id&&g.joined):pairs.some(p=>p.pair===a.id)
   if(!present){void run("status");setInfo("Refreshing your study list. Open the alert again.");return}
   jump(a);nextVisit(i=>i+1);focus(a.id);go(a.kind==="group"?"Groups":"Partners");setInfo("")
 }
 return <Refresh.Provider value={inbox}><Box>
   <Masthead summary={me?me.alias+"  ·  "+me.level+" Level  ·  "+me.period:"Find a course mate and make a plan to study together."} refresh={me||status?()=>void run("status"):undefined} busy={busy}/>
   {me&&<ChoiceBar labels={[...tabs]} counts={[0,pending.length,pairs.length,groups.filter(g=>!g.joined).length,0]} selected={tabs.indexOf(tab)} choose={i=>{if(!busy){jump(undefined);go(tabs[i]);setInfo("");leave(false)}}}/>}
   {me&&<Alerts items={inbox.alerts} open={follow}/>}
   <Flow scene={me?tab:String(step)}>
   {busy&&<Line muted>Updating…</Line>}
   {!!info&&<Line alert>{info}</Line>}
   {status===401&&signIn&&<Action solid label="Sign in" onPress={signIn}/>}

   {d&&(!me||tab==="Settings")&&<>
    <Box card>
     {!me&&<Steps step={step}/>}
     <Line title>{me?"Matching preferences":["Your study profile","Your study routine","Your topic interests"][step]}</Line>
     {(me||step===0)&&<>
     <Line muted>Other students see your study name, department, level, schedule, goal and shared courses. Only share a first name or nickname. We never show email, grades or exam answers.</Line>
     {field("alias","Study name","First name or nickname")}
     {field("department","Department","Software Engineering")}
     {choices("level","Level",["100","200","300","400","500","600"])}
     </>}
     {(me||step===1)&&<>
     {field("courses","Up to six courses, separated by commas","CHM 102, BIO 102")}
     {choices("period","Best time",["Morning","Afternoon","Evening"])}
     {choices("goal","Study goal",["CBT practice","Read together","Revision"])}
     {choices("style","Meet",["Online","On campus","Either"])}
     </>}
     {(me||step===2)&&<>
     <Line muted>Optional topics help pair students with complementary strengths. These stay private.</Line>
     {field("strength","I can help with","Organic chemistry")}
     {field("focus","I want help with","Chemical bonding")}
     {!me&&<Line muted>By joining, you share your study name, department, level, schedule, goals and shared courses with other participants. You can leave in Setup.</Line>}
     </>}
     {!me&&step>0&&<Action label="Back" onPress={()=>move(step-1)}/>}
     {me&&<Line muted>Removing a course ends its partnerships, closes groups you host and leaves its listed groups.</Line>}
     {!me&&step<2?<Action solid label="Continue" disabled={step===0?!form.alias.trim()||!form.department.trim():!form.courses.trim()} onPress={()=>move(step+1)}/>:<Action solid disabled={busy||!form.alias.trim()||!form.department.trim()||!form.courses.trim()} label={me?"Save matching preferences":"Agree and join matching"} onPress={()=>void run("save",{...form,consent:true},"Discover")}/>}
    </Box>
    {me&&d.blocked.map(b=><Action key={b.id} label={"Unblock "+b.alias} onPress={()=>void run("unblock",{person:b.id})}/>)}
    {me&&<Box card><Line muted>Leaving hides your profile, closes connections and removes group memberships.</Line>
     <Action label={leaving?"Confirm leaving":"Leave Study Partners"} onPress={()=>leaving?void run("leave",{},"Discover"):leave(true)}/>
     {leaving&&<Action label="Keep my profile" onPress={()=>leave(false)}/>}</Box>}
   </>}
   {me&&d&&tab==="Discover"&&<>
     <Section title="Suggested course mates" count={d.matches.length}/>
     <Line muted>Matched by course, level and study routine. Your marks stay private.</Line>
     <Action label="Explore study groups  →" onPress={()=>go("Groups")}/>
     {!d.matches.length&&<Box card><Line>No new matches yet. Try another course or check your invitations.</Line>
       <Action label="Edit my courses" onPress={()=>go("Settings")}/>
       <Action label="Check invitations" onPress={()=>go("Requests")}/>
     </Box>}
     {d.matches.map(p=><Box key={p.id} card>

       <PartnerIdentity name={p.alias} score={p.score} detail={p.department+" · "+p.level+" Level"}/>
       <Line muted>{p.period}  ·  {p.goal}  ·  {p.style}</Line>
       <Line tag>{[p.courses.join(" · "),p.period===me.period?"Same study time":"",p.goal===me.goal?"Same goal":"",p.level===me.level?"Same level":""].filter(Boolean).join("  /  ")}</Line>
       <Invite match={p} run={run} busy={busy}/>
       <Safety id={p.id} run={run}/>
     </Box>)}
   </>}
   {me&&(tab==="Requests"||tab==="Partners")&&<>
     {!(tab==="Partners"?pairs:pending).length&&<Box card><Line>{tab==="Partners"?"Accepted partners will appear here.":"No outstanding requests."}</Line><Action label="Find course mates" onPress={()=>go("Discover")}/></Box>}
     {tab==="Partners"&&pairs.length>1&&<Box row>{pairs.map(p=><Action key={p.pair} label={p.alias+" · "+p.course} solid={chosen===p.pair} onPress={()=>focus(p.pair)}/>)}</Box>}
     {(tab==="Partners"?pairs.filter(p=>p===(pairs.find(v=>v.pair===chosen)??pairs[0])):pending).map(p=><Connection initialChat={destination?.id===p.pair&&destination.pane==="chat"} request={request} key={p.pair+visit} p={p} run={run} open={open}/>)}
   </>}
   {me&&tab==="Groups"&&<GroupList key={visit} destination={destination} request={request} titles={d?.titles??{}} directory={d?.directory??[]} open={open} me={me} groups={groups} pairs={pairs} run={run}/>}
   </Flow>
 </Box></Refresh.Provider>
}
function Invite({match,run,busy}:{match:Match;run:Run;busy:boolean}){
 const [choice,pick]=useState(match.courses[0])
 const course=match.courses.includes(choice)?choice:match.courses[0]
 return <Box>
   {match.courses.length>1&&<><Line tag>CHOOSE A SHARED COURSE</Line>
    <Box row>{match.courses.map(c=><Action key={c} solid={c===course} label={c} onPress={()=>pick(c)}/>)}</Box></>}
   <Action solid disabled={busy||!course} label={"Invite for "+course} onPress={()=>void run("invite",{person:match.id,course},"Requests")}/>
 </Box>
}
export function Safety({id,run}:{id:string;run:Run}){
 const [show,toggle]=useState(false),[reason,type]=useState("")
 return <Box><Action label={show?"Cancel":"Block or report"} onPress={()=>toggle(!show)}/>
  {show&&<>
   <Action label="Block and disconnect" onPress={()=>void run("block",{person:id})}/>
   <Field label="Private report for staff" hint="What happened?" value={reason} update={type}/>
   <Action disabled={reason.trim().length<5} label="Report and block" onPress={()=>void run("report",{person:id,reason})}/>
  </>}
 </Box>
}
export type Open=(course:string,learn:boolean)=>void
function Connection({p,run,open,request,initialChat}:{initialChat:boolean;request:RequestBoard;p:Pair;run:Run;open:Open}){
 const [pane,showPane]=useState(initialChat?2:0)
 const [ending,end]=useState(false)
 const [answers,answer]=useState<number[]>([])
 const [now,tick]=useState(Date.now)
 useEffect(()=>{answer([])},[p.battle?.id])
 useEffect(()=>{
   if(!p.slot?.confirmed||p.slot.done)return
   tick(Date.now())
   const timer=setInterval(()=>tick(Date.now()),15000)
   return()=>clearInterval(timer)
 },[p.slot?.id,p.slot?.confirmed,p.slot?.done])
 const s=p.slot,b=p.battle,ref={pair:p.pair,person:p.id},slot={...ref,slot:s?.id}
 const done=s?.done&&s.partnerDone
 return <Box card>
  <Line tag>{p.course}   ·   {p.state==="incoming"?"INVITATION":p.state==="outgoing"?"SENT":"CONNECTED"}</Line>
  <Line title>{p.alias}</Line><Line muted>{p.department} · {p.level} Level · {p.period} · {p.style}</Line>
  {p.state==="incoming"&&<Action solid label="Accept invitation" onPress={()=>void run("accept",ref,"Partners")}/>}
  {p.state==="accepted"&&<>
   <ChoiceBar labels={["Session","Battle","Chat"]} counts={[0,b&&!b.scores&&!b.submitted?1:0,0]} selected={pane} choose={showPane}/>
   <Flow scene={String(pane)}>
   {pane===0&&<Box hero>
     <Line title>{done?"You both checked in":s?.confirmed?"Next study session":"Plan a 25-minute session"}</Line>
     {s?.confirmed&&!done&&now>=Date.parse(s.starts)&&now<Date.parse(s.starts)+1500000&&<Line tag>{Math.ceil((Date.parse(s.starts)+1500000-now)/60000)} MIN LEFT IN THIS SESSION</Line>}
     {!s?<Planner label="Suggest time" save={starts=>void run("plan",{...ref,starts})}/>:<>
       <Line>{clock(s.starts)}</Line>
       {!s.confirmed&&(s.mine?<Line muted>Waiting for your partner</Line>:<Action solid label="Confirm session" onPress={()=>void run("confirm",slot)}/>)}
       {s.confirmed&&!done&&<><Line muted>{s.done?"You checked in. ":""}{s.partnerDone?"Your partner checked in.":""}</Line>
       {!s.done&&<Action disabled={Date.parse(s.starts)>now} label={Date.parse(s.starts)>now?"Check in at the start":"I studied"} onPress={()=>void run("done",slot)}/>}</>}
       <Action label={done?"Plan another session":"Cancel session"} onPress={()=>void run("cancel",slot)}/>
     </>}
     <Box row><Action label="Study guides" onPress={()=>open(p.course,true)}/><Action label="Practise CBT" onPress={()=>open(p.course,false)}/></Box>
   </Box>}
   {pane===1&&<>
   <Line title>CBT battle</Line>
   {b?.scores&&<Line>You {b.scores[0]}/5 · {p.alias} {b.scores[1]}/5 · {b.scores[0]===b.scores[1]?"Draw":b.scores[0]>b.scores[1]?"You won":p.alias+" won"}</Line>}
   {!b||b.scores?<Action label={b?"Rematch":"Start a five-question battle"} onPress={()=>{answer([]);void run("battle",ref)}}/>:b.submitted?<Line muted>Waiting for your partner. Refresh for results before {clock(b.expires)}.</Line>:<>
    <Line muted>Practice only · Ends {clock(b.expires)}. Scores appear after both submit.</Line>
    {b.questions.map((q,i)=><Box key={i}><Line>{i+1}. {q.prompt}</Line>{q.choices.map((o,j)=><Action key={j} label={o} solid={answers[i]===j} onPress={()=>{const next=[...answers];next[i]=j;answer(next)}}/>)}</Box>)}
    <Action solid label="Submit battle" disabled={!b.questions.every((_,i)=>Number.isInteger(answers[i]))} onPress={()=>void run("submit",{...ref,battle:b.id,answers})}/>
   </>}
   </>}
   {pane===2&&<PairChat p={p} run={run} request={request}/>}
   </Flow>
  </>}
  <Action label={p.state==="accepted"?(ending?"Confirm disconnect":"End partnership"):p.state==="incoming"?"Decline":"Withdraw request"} onPress={()=>p.state==="accepted"&&!ending?end(true):void run("close",ref)}/>
  {ending&&<Action label="Stay connected" onPress={()=>end(false)}/>}
  <Safety id={p.id} run={run}/>
 </Box>
}
