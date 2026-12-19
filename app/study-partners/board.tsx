"use client"
import {useEffect,useRef,useState} from "react"
import {Box,Line,Action,Field,PartnerIdentity,Masthead,Flow,ChoiceBar,Section,Steps} from "./controls"
export type RequestBoard=(input:Record<string,unknown>,signal:AbortSignal)=>Promise<unknown>
type Me={alias:string;department:string;level:number;courses:string[];goal:string;style:string;period:string;strength:string;focus:string}
type Match=Omit<Me,"strength"|"focus">&{id:string;score:number}
type Duel={id:string;submitted:boolean;scores:number[]|null;expires:string;questions:{prompt:string;choices:string[]}[]}
type Pair=Omit<Match,"score"|"courses">&{pair:string;course:string;state:"accepted"|"incoming"|"outgoing";battle:Duel|null;
 messages:{mine:boolean;text:string}[];slot:{id:string;starts:string;mine:boolean;confirmed:boolean;done:boolean;partnerDone:boolean}|null}
type Circle={id:string;course:string;target:number;host:boolean;name:string;joined:boolean;finished:number;members:{alias:string;finished:number}[]}
type Data={me:Me|null;matches:Match[];connections:Pair[];blocked:{id:string;alias:string}[];circles?:Circle[]}
const empty={alias:"",department:"",level:"100",courses:"",period:"Evening",goal:"CBT practice",style:"Online",strength:"",focus:""}
const tabs=["Discover","Requests","Partners","Groups","Settings"] as const
type Tab=typeof tabs[number]
const errors:Record<number,string>={400:"Check your details. Use course codes like CHM 102. Keep messages free of contact details and links.",401:"Sign in with your verified student account.",403:"Check that you have an active, verified FUOYE profile.",404:"Study Partners is paused.",409:"This changed or is unavailable. Refresh to check the latest details.",429:"You’ve reached the limit. Try again later."}
const clock=(value:string)=>new Date(value).toLocaleString("en-NG",{timeZone:"Africa/Lagos",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})+" WAT"
type Run=(action:string,payload?:Record<string,unknown>,next?:Tab)=>Promise<boolean>
export function Board({request,open,signIn}:{request:RequestBoard;open:(course:string,learn:boolean)=>void;signIn?:()=>void}){
 const [d,setData]=useState<Data>(),[tab,go]=useState<Tab>("Discover"),[form,change]=useState(empty)
 const [info,setInfo]=useState(""),[status,setStatus]=useState(0),[busy,lock]=useState(false),[leaving,leave]=useState(false)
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
     if(action==="leave"){change(empty);leave(false);move(0)}
     if(data.me&&(action==="save"||action==="status"))change({...data.me,level:String(data.me.level),courses:data.me.courses.join(", ")})
     if(next)go(next)
     else if(action==="status"&&!d?.me){
       if(data.connections.some(p=>p.state==="incoming"))go("Requests")
       else if(data.circles?.some(g=>!g.joined))go("Groups")
       else if(data.connections.some(p=>p.slot))go("Partners")
     }
     if(action!=="status")setInfo(({save:"Matching is on.",invite:"Request sent.",accept:"Connected. Plan a session together.",report:"Report sent. This student is blocked.",add:"Group invitation sent.",leave:"You’ve left Study Partners."} as Record<string,string>)[action]||"Updated.")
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
 return <Box>
   <Masthead summary={me?me.alias+"  ·  "+me.level+" Level  ·  "+me.period:"Find a course mate and make a plan to study together."} refresh={me||status?()=>void run("status"):undefined} busy={busy}/>
   {me&&<ChoiceBar labels={[...tabs]} counts={[0,pending.length,pairs.length,groups.length,0]} selected={tabs.indexOf(tab)} choose={i=>{if(!busy){go(tabs[i]);setInfo("");leave(false)}}}/>}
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
     {me&&<Line muted>Removing a course closes partnerships and groups you host for that course.</Line>}
     {!me&&step<2?<Action solid label="Continue" disabled={step===0?!form.alias.trim()||!form.department.trim():!form.courses.trim()} onPress={()=>move(step+1)}/>:<Action solid disabled={busy||!form.alias.trim()||!form.department.trim()||!form.courses.trim()} label={me?"Save matching preferences":"Agree and join matching"} onPress={()=>void run("save",{...form,consent:true},"Discover")}/>}
    </Box>
    {me&&d.blocked.map(b=><Action key={b.id} label={"Unblock "+b.alias} onPress={()=>void run("unblock",{person:b.id})}/>)}
    {me&&<Box card><Line muted>Leaving hides your profile, closes connections and removes group memberships.</Line>
     <Action label={leaving?"Confirm leaving":"Leave Study Partners"} onPress={()=>leaving?void run("leave",{},"Discover"):leave(true)}/>
     {leaving&&<Action label="Keep my profile" onPress={()=>leave(false)}/>}</Box>}
   </>}
   {me&&d&&tab==="Discover"&&<>
     <Section title="Suggested course mates" count={d.matches.length}/>
     <Line muted>Matched by courses, schedule and study preferences.</Line>
     {!d.matches.length&&<Box card><Line>No new matches yet. Add another course in Setup or check your requests.</Line></Box>}
     {d.matches.map(p=><Box key={p.id} card>

       <PartnerIdentity name={p.alias} score={p.score} detail={p.department+" · "+p.level+" Level"}/>
       <Line muted>{p.period}  ·  {p.goal}  ·  {p.style}</Line>
       <Invite match={p} run={run} busy={busy}/>
       <Safety id={p.id} run={run}/>
     </Box>)}
   </>}
   {me&&(tab==="Requests"||tab==="Partners")&&<>
     {!(tab==="Partners"?pairs:pending).length&&<Box card><Line>{tab==="Partners"?"Accepted partners will appear here.":"No outstanding requests."}</Line><Action label="Find course mates" onPress={()=>go("Discover")}/></Box>}
     {(tab==="Partners"?pairs:pending).map(p=><Connection key={p.pair} p={p} run={run} open={open}/>)}
   </>}
   {me&&tab==="Groups"&&<GroupList me={me} groups={groups} pairs={pairs} run={run}/>}
   </Flow>
 </Box>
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
function Safety({id,run}:{id:string;run:Run}){
 const [show,toggle]=useState(false),[reason,type]=useState("")
 return <Box><Action label={show?"Cancel":"Block or report"} onPress={()=>toggle(!show)}/>
  {show&&<>
   <Action label="Block and disconnect" onPress={()=>void run("block",{person:id})}/>
   <Field label="Private report for staff" hint="What happened?" value={reason} update={type}/>
   <Action disabled={reason.trim().length<5} label="Report and block" onPress={()=>void run("report",{person:id,reason})}/>
  </>}
 </Box>
}
type Open=(course:string,learn:boolean)=>void
function Connection({p,run,open}:{p:Pair;run:Run;open:Open}){
 const [pane,showPane]=useState(0)
 const [starts,time]=useState(""),[message,write]=useState(""),[ending,end]=useState(false)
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
   <ChoiceBar labels={["Session","Battle","Chat"]} counts={[0,b&&!b.scores&&!b.submitted?1:0,p.messages.length]} selected={pane} choose={showPane}/>
   <Flow scene={String(pane)}>
   {pane===0&&<Box hero>
     <Line title>{done?"You both checked in":s?.confirmed?"Next study session":"Plan a 25-minute session"}</Line>
     {s?.confirmed&&!done&&now>=Date.parse(s.starts)&&now<Date.parse(s.starts)+1500000&&<Line tag>{Math.ceil((Date.parse(s.starts)+1500000-now)/60000)} MIN LEFT IN THIS SESSION</Line>}
     {!s?<><Field label="Date and time in Nigeria" hint="YYYY-MM-DD HH:MM" value={starts} update={time}/>
       <Action solid label="Suggest time" onPress={()=>void run("plan",{...ref,starts})}/></>:<>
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
   {pane===2&&<>
   <Line title>Study chat</Line><Line muted>Last 30 messages. Refresh for replies. Keep contact details and payment information private.</Line>
   {p.messages.map((m,i)=><Box key={i} hero={m.mine}><Line tag>{m.mine?"You":p.alias}</Line><Line>{m.text}</Line></Box>)}
   <Field label="Message" hint="What should we revise?" value={message} update={write}/>
   <Action label="Send" disabled={!message.trim()} solid onPress={()=>void run("message",{...ref,text:message}).then(ok=>{if(ok)write("")})}/>
   </>}
   </Flow>
  </>}
  <Action label={p.state==="accepted"?(ending?"Confirm disconnect":"End partnership"):p.state==="incoming"?"Decline":"Withdraw request"} onPress={()=>p.state==="accepted"&&!ending?end(true):void run("close",ref)}/>
  {ending&&<Action label="Stay connected" onPress={()=>end(false)}/>}
  <Safety id={p.id} run={run}/>
 </Box>
}
function GroupList({me,groups,pairs,run}:{me:Me;groups:Circle[];pairs:Pair[];run:Run}){
 const [creating,create]=useState(false)
 const [course,select]=useState(me.courses[0]),[target,setTarget]=useState(3)
 return <>
   <Action label={creating?"Cancel":"New study group"} solid={!creating} onPress={()=>create(!creating)}/>
   {creating&&<Box card><Line muted>Invite up to nine accepted partners. Group members see each other’s study names and check-ins.</Line>
    <Box row>{me.courses.map(c=><Action key={c} label={c} solid={course===c} onPress={()=>select(c)}/>)}</Box>
    <Line>Sessions per person</Line><Box row>{[1,3,5,7,10].map(n=><Action key={n} label={String(n)} solid={target===n} onPress={()=>setTarget(n)}/>)}</Box>
    <Action label="Create group" onPress={()=>void run("circle",{course,target}).then(ok=>{if(ok)create(false)})}/>
   </Box>}
   {groups.map(g=><Box key={g.id} card><Line tag>{g.host?"YOUR GROUP":g.name+"’s GROUP"}</Line><Line title>{g.course} · {g.target} sessions</Line>
     {g.joined?<>
       {g.members.map((m,i)=><Line key={i}>{m.alias} · {m.finished}/{g.target}</Line>)}
       <Action solid disabled={g.finished>=g.target} label={g.finished>=g.target?"Goal reached":"Log a study session"} onPress={()=>void run("step",{group:g.id,previous:g.finished})}/>
       {g.host&&pairs.filter(p=>p.course===g.course).map(p=><Action key={p.id} label={"Invite "+p.alias} onPress={()=>void run("add",{person:p.id,pair:p.pair,group:g.id})}/>)}
       {g.host&&!pairs.some(p=>p.course===g.course)&&<Line muted>Connect with a {g.course} partner to invite them.</Line>}
     </>:<Action solid label="Join this group" onPress={()=>void run("join",{group:g.id})}/>}
     <Action label={g.host?"Close group":g.joined?"Leave group":"Decline"} onPress={()=>void run("exit",{group:g.id})}/>
   </Box>)}
 </>
}
