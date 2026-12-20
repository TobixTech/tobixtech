import {Refresh,type StudyAlert} from "./alerts"
import {useContext,useEffect,useRef,useState} from "react"
import {Action,Box,Line,Field,Flow,ChoiceBar,Rail,Bubble,Stream,Meter,activeScreen} from "./controls"
import type {RequestBoard,Run,Me,Circle,Pair,Open} from "./board"
import {Safety} from "./board"

export type Listing={id:string;course:string;name:string;target:number;title:string;seats:number}
type Message={alias?:string;mine:boolean;text:string;at?:string}
type Chat={online?:boolean;messages:Message[]}
type Room=Chat&{title:string;listed:boolean;starts:string|null;topic:string;quiz:string|null;score:number|null;attempts:number;
 members:{mine:boolean;host:boolean;online:boolean;alias:string;id:string;attending:boolean;finished:number}[];
 questions:{prompt:string;choices:string[];correct:number|null}[]|null}
const format=(v:string)=>new Date(v).toLocaleString("en-NG",{timeZone:"Africa/Lagos",weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",hour12:true})+" WAT"
const pad=(n:number)=>String(n).padStart(2,"0")
export function Planner({save,label}:{save:(v:string)=>void;label:string}){
 const [date,pick]=useState(""),[hour,setHour]=useState(-1),[minute,setMinute]=useState(0)
 const now=Date.now(),local=new Date(now+3600000)
 const days=Array.from({length:30},(_,i)=>new Date(+local+i*86400000))
 const [pm,half]=useState(true)
 const start=date+" "+pad(hour)+":"+pad(minute)
 const iso=start.replace(" ","T")+":00+01:00"
 const valid=!!date&&hour>=0&&Date.parse(iso)>now
 return <Box>
  <Line tag>01   /   PICK A DAY   ·   WAT</Line>
  <Rail>{days.map((d,i)=>{
    const key=d.toISOString().slice(0,10)
    return <Action key={key} solid={date===key} label={i===0?"Today":i===1?"Tomorrow":d.toLocaleDateString("en-GB",{timeZone:"UTC",weekday:"short",day:"numeric",month:"short"})} onPress={()=>pick(key)}/>
  })}</Rail>
  {!!date&&<Flow scene={date}>
    <Line tag>02   /   HOUR</Line>
    <ChoiceBar labels={["AM","PM"]} counts={[]} selected={pm?1:0} choose={n=>{half(n===1);setHour(-1)}}/>
    <Rail>{Array.from({length:12},(_,i)=>(pm?12:0)+i).map(h=><Action key={h} solid={hour===h} disabled={date===days[0].toISOString().slice(0,10)&&h<local.getUTCHours()} label={(h%12||12)+(h<12?" AM":" PM")} onPress={()=>setHour(h)}/>)}</Rail>
    <Line tag>03   /   MINUTES</Line>
    <ChoiceBar labels={[":00",":15",":30",":45"]} selected={minute/15} counts={[]} choose={n=>setMinute(n*15)}/>
    {hour>=0&&<Line title>{valid?format(iso):"Pick a later time"}</Line>}
  </Flow>}
  <Action disabled={!valid} solid label={label} onPress={()=>save(start)}/>
 </Box>
}

// Poll only the open room. An explicit action supersedes an older read.
function useRoom<T extends Chat>(request:RequestBoard,id:string,pair=false,reading=true){
 const {version,read:refreshInbox}=useContext(Refresh)
 const notified=useRef(false)
 const [data,set]=useState<T>(),[error,warn]=useState(""),[busy,lock]=useState(false)
 const current=useRef<AbortController|null>(null),writing=useRef(false)
 async function call(action=pair?"pulse":"room",payload:Record<string,unknown>={}){
  const write=action!=="pulse"&&action!=="room"
  if(writing.current||(!write&&current.current))return false
  current.current?.abort()
  const controller=new AbortController()
  current.current=controller
  writing.current=write
  if(write)lock(true)
  const timer=setTimeout(()=>controller.abort(),12000)
  try{
    const next=await request({action,...(pair?{pair:id}:{group:id,reading}),...payload},controller.signal) as T
    if(current.current!==controller)return false
    if(!Array.isArray(next.messages))throw Error()
    set(next)
    if((reading&&!notified.current)||write){notified.current=true;refreshInbox()}
    if(write||error==="Connection interrupted. Retrying…"||error==="Access changed. Go back and refresh.")warn("")
    return true
  }catch(e){
    if(current.current!==controller)return false
    const code=(e as {status?:number})?.status
    if([401,403,404].includes(code||0)||(!write&&code===409))set(undefined)
    warn(code===429?"Please wait before trying again.":code===400?"Check your text. No links or contact details.":code===409&&action==="publish"?"This course needs five published questions.":code===409&&action==="schedule"?"Choose a future time within 30 days.":code===409||code===404||code===403||code===401?"Access changed. Go back and refresh.":"Connection interrupted. Retrying…")
    return false
  }finally{
    clearTimeout(timer)
    if(current.current===controller){current.current=null;writing.current=false;if(write)lock(false)}
  }
 }
 const latest=useRef(call)
 latest.current=call
 useEffect(()=>{
   notified.current=false
   if(activeScreen())void latest.current()
 },[version,reading])
 useEffect(()=>{
  const read=()=>{if(activeScreen())void latest.current()}
  read()
  const t=setInterval(read,15000)
  return()=>{clearInterval(t);current.current?.abort();current.current=null;writing.current=false}
 },[id])
 return {data,error,busy,call}
}
function ChatPanel({messages,other,busy,send}:{messages:Message[];other?:string;busy:boolean;send:(text:string)=>Promise<boolean>}){
 const [text,type]=useState("")
 return <Box>
  <Stream size={messages.at(-1)?.at||String(messages.length)}>
   {!messages.length&&<Box><Line title>Start with a question</Line><Line muted>What topic should we tackle first?</Line></Box>}
   {messages.map((m,i)=><Bubble key={i} mine={m.mine} name={(m.mine?"You":m.alias||other||"Member")+(m.at?"   ·   "+new Date(m.at).toLocaleTimeString("en-NG",{timeZone:"Africa/Lagos",hour:"numeric",minute:"2-digit"}):"")} text={m.text}/>)}
  </Stream>
  <Rail>{["Ready to study?","Let’s try a quiz","Can you explain this?"].map(t=><Action key={t} label={t} onPress={()=>type(t)}/>)}</Rail>
  <Field label="Message" hint="Ask a question or share an idea…" value={text} update={t=>type(t.slice(0,400))}/>
  <Action label={busy?"Sending…":"Send message"} solid disabled={busy||!text.trim()} onPress={()=>void send(text).then(ok=>{if(ok)type(t=>t===text?"":t)})}/>
  <Line muted>Last {other?30:40} messages · Auto-refresh on. Keep personal details private.</Line>
 </Box>
}
export function PairChat({request,p,run}:{request:RequestBoard;p:Pair;run:Run}){
 const {data,error,call}=useRoom<Chat>(request,p.pair,true)
 const [sending,send]=useState(false)
 return <Box>
  <Line tag>{data?.online?"●  IN CHAT NOW":"STUDY CHAT"}</Line>
  {!!error&&<Line alert>{error}</Line>}
  {data&&<ChatPanel other={p.alias} messages={data.messages} busy={sending} send={async text=>{
   send(true)
   const ok=await run("message",{pair:p.pair,person:p.id,text})
   if(ok)await call()
   send(false);return ok
  }}/>}
 </Box>
}
type Props={destination?:StudyAlert;request:RequestBoard;run:Run;open:Open;pairs:Pair[];titles:Record<string,string>}
export function GroupList({me,groups,directory,...props}:Props&{me:Me;groups:Circle[];directory:Listing[]}){
 const [mode,select]=useState(groups.some(g=>!g.joined)?1:0),[active,enter]=useState(props.destination?.id||""),[course,pick]=useState(me.courses[0]),[title,type]=useState(""),[target,goal]=useState(3),[visibility,scope]=useState(0)
 const mine=groups.find(g=>g.id===active&&g.joined)
 const [filter,show]=useState("")
 const {run,titles}=props
 if(mine)return <Group key={mine.id} g={mine} {...props} back={()=>{enter("");select(1);void run("status")}}/>
 const found=directory.filter(g=>!filter||g.course===filter)
 return <Box>
  <ChoiceBar labels={["Explore","My groups","Create"]} counts={[0,groups.filter(g=>!g.joined).length,0]} selected={mode} choose={select}/>
  <Flow scene={String(mode)}>
  {mode===0&&<>
   <Line title>Find your study group</Line>
   <Line muted>Groups for your courses · Up to 10 seats each, including invites. Members see your study name and recent activity.</Line>
   <Rail>{["",...me.courses].map(c=><Action key={c} label={c||"All courses"} solid={filter===c} onPress={()=>show(c)}/>)}</Rail>
   {!found.length&&<Box hero><Line title>Be the first to host</Line><Line>No open listings here yet. Start a focused study room for your course.</Line><Action solid label="Create a group" onPress={()=>{pick(filter||me.courses[0]);select(2)}}/></Box>}
   {found.map(g=><Box key={g.id} hero>
    <Line tag>{g.course}   /   {g.seats===10?"FULL":(10-g.seats)+" SEATS LEFT"}</Line>
    <Line title>{g.title}</Line>
    <Line muted>Hosted by {g.name}  ·  {g.target} study sessions</Line>
    <Meter used={g.seats}/>
    <Action solid disabled={g.seats>=10} label={g.seats>=10?"Group full":"Join group  →"} onPress={()=>void run("enrol",{group:g.id}).then(ok=>{if(ok)enter(g.id)})}/>
   </Box>)}
  </>}
  {mode===1&&<>
   {!groups.length&&<Box card><Line title>Your rooms will appear here</Line><Action label="Explore groups" onPress={()=>select(0)}/></Box>}
   {groups.map(g=><Box key={g.id} card>
    <Line tag>{g.course}   ·   {g.host?"HOST":g.joined?"MEMBER":"INVITED"}</Line>
    <Line title>{titles[g.id]||g.name+"’s study group"}</Line>
    <Line muted>{g.joined?g.members.length+" members  ·  "+g.finished+"/"+g.target+" sessions complete":"Invitation from "+g.name}</Line>
    <Action solid label={g.joined?"Open room  →":"Accept invitation"} onPress={()=>g.joined?enter(g.id):void run("join",{group:g.id}).then(ok=>{if(ok)enter(g.id)})}/>
    {!g.joined&&<Action label="Decline" onPress={()=>void run("exit",{group:g.id})}/>}
   </Box>)}
  </>}
  {mode===2&&<Box card>
   <Line title>Host a study group</Line>
   <Field label="Group name" hint="Organic chemistry revision" value={title} update={v=>type(v.slice(0,48))}/>
   <Line tag>COURSE</Line>
   <Rail>{me.courses.map(c=><Action key={c} label={c} solid={course===c} onPress={()=>pick(c)}/>)}</Rail>
   <ChoiceBar labels={["Course listing","Invite only"]} counts={[]} selected={visibility} choose={scope}/>
   <Line muted>{visibility?"Invite connected partners from the People tab.":"Students who study "+course+" can see your study name and join until all 10 seats are taken."}</Line>
   <Line>Session goal per member</Line>
   <ChoiceBar labels={["1","3","5","7","10"]} selected={[1,3,5,7,10].indexOf(target)} counts={[]} choose={i=>goal([1,3,5,7,10][i])}/>
   <Action disabled={title.trim().length<3} solid label="Create group" onPress={()=>void run("circle",{course,target,title,listed:!visibility}).then(ok=>{if(ok){type("");select(1)}})}/>
  </Box>}
  </Flow>
 </Box>
}
function Group({g,back,request,run,pairs,open,titles,destination}:Props&{g:Circle;back:()=>void}){
 const [tab,move]=useState(destination?.id!==g.id?0:destination.pane==="plan"?1:destination.pane==="quiz"?2:0),[topic,type]=useState(""),[confirm,ask]=useState(false),[replace,replaceQuiz]=useState(false)
 const [editing,edit]=useState(false)
 const {data:r,busy,error,call}=useRoom<Room>(request,g.id,false,tab===0)
 const mine=r?.members.find(m=>m.mine)
 const future=r?.starts&&Date.parse(r.starts)+1500000>Date.now()
 const online=r?.members.filter(m=>m.online).length
 return <Box>
  <Action label="←  My groups" onPress={back}/>
  {!!error&&<Line alert>{error}</Line>}
  {!r&&!error&&<Line muted>Opening study room…</Line>}
  {r&&<>
   <Box hero>
    <Line tag>{g.course}   /   {g.host?"HOST":r.listed?"COURSE GROUP":"PRIVATE GROUP"}</Line>
    <Line title>{titles[g.id]||g.course}</Line>
    <Line muted>●  {online} online now  ·  {r.members.length}/10 members</Line>
    <Meter used={r.members.length}/>
    {future&&tab!==1&&<Action label={r.topic+" · "+format(r.starts!)} onPress={()=>move(1)}/>}
   </Box>
   <ChoiceBar labels={["Chat","Plan","Quiz","People"]} selected={tab} counts={[0,0,r.quiz&&r.score===null?1:0,0]} choose={move}/>
   <Flow scene={String(tab)}>
   {tab===0&&<ChatPanel messages={r.messages} busy={busy} send={text=>call("post",{text})}/>}
   {tab===1&&<>
    {future?<Box card>
      <Line tag>25 MINUTES  ·  {r.members.filter(m=>m.attending).length} GOING</Line>
      <Line title>{r.topic}</Line><Line>{format(r.starts!)}</Line>
      <Line muted>{r.members.filter(m=>m.attending).map(m=>m.alias).join(", ")||"No RSVPs yet"}</Line>
      <Action solid disabled={busy} label={mine?.attending?"Withdraw RSVP":"I’m going"} onPress={()=>void call("rsvp",{attending:!mine?.attending,starts:r.starts})}/>
      <Action label="Meet in chat" onPress={()=>move(0)}/>
      {g.host&&<Action disabled={busy} label="Cancel session" onPress={()=>void call("unschedule")}/>}
    </Box>:g.host?<Box card>
      <Line title>Plan a 25-minute session</Line>
      <Field label="Study topic" hint="What will you cover?" value={topic} update={v=>type(v.slice(0,64))}/>
      {topic.trim().length>=3&&<Planner label="Schedule for everyone" save={starts=>void call("schedule",{starts,topic})}/>}
    </Box>:<Line muted>The host hasn’t scheduled a session yet. Suggest a topic in chat.</Line>}
    <Box card><Line tag>YOUR STUDY GOAL</Line>
     <Line title>{g.finished} of {g.target} sessions</Line>
     <Action disabled={g.finished>=g.target} label={g.finished>=g.target?"Goal reached":"Log a completed session"} onPress={()=>void run("step",{group:g.id,previous:g.finished})}/>
     <Box row><Action label="Study guides" onPress={()=>open(g.course,true)}/><Action label="Practise CBT" onPress={()=>open(g.course,false)}/></Box>
    </Box>
   </>}
   {tab===2&&<>
    {editing&&g.host?<Composer busy={busy} cancel={()=>edit(false)} publish={questions=>void call("publish",{questions}).then(ok=>{if(ok){edit(false);replaceQuiz(false)}})}/>:r.quiz&&r.questions?<Quiz key={r.quiz} room={r} busy={busy} submit={answers=>void call("grade",{quiz:r.quiz,answers})}/>:<Box card><Line title>Quick practice</Line><Line muted>{g.host?"Post five random questions from the published "+g.course+" practice bank.":"Your host can post a five-question quiz here."}</Line></Box>}
    {g.host&&!editing&&<>
     {replace&&<Line alert>This replaces the current quiz and its results.</Line>}
     <Action solid disabled={busy} label={!r.quiz?"Use course questions":replace?"Replace with course questions":"New quiz"} onPress={()=>r.quiz&&!replace?replaceQuiz(true):void call("publish").then(ok=>{if(ok)replaceQuiz(false)})}/>
     {(!r.quiz||replace)&&<Action label="Write my own quiz" onPress={()=>edit(true)}/>}
     <Line muted>One quiz at a time. Wait five minutes between posts.</Line>
     {replace&&<Action label="Keep existing quiz" onPress={()=>replaceQuiz(false)}/>}
    </>}
   </>}
   {tab===3&&<>
    <Line muted>Online means active in this room in the past 55 seconds.</Line>
    {r.members.map(m=><Box key={m.id} card><Line tag>{m.online?"● ONLINE":"AWAY"}{m.host?"   /   HOST":""}</Line><Line title>{m.alias}{m.mine?" (you)":""}</Line>
      <Line muted>{m.finished}/{g.target} sessions completed</Line>{!m.mine&&<Safety id={m.id} run={run}/>}</Box>)}
    {g.host&&<Box><Line title>Invite a partner</Line>
     {!pairs.some(p=>p.course===g.course)&&<Line muted>Connect with a {g.course} partner to invite them.</Line>}
     {pairs.filter(p=>p.course===g.course&&!r.members.some(m=>m.id===p.id)).map(p=><Action key={p.id} label={"Invite "+p.alias} onPress={()=>void run("add",{person:p.id,pair:p.pair,group:g.id})}/>)}
    </Box>}
    {confirm&&<Line alert>{g.host?"This closes the room for everyone and deletes its chat.":"Leaving removes your posts and progress."}</Line>}
    <Action label={(confirm?"Confirm · ":"")+(g.host?"Close group":"Leave group")} onPress={()=>confirm?void run("exit",{group:g.id}):ask(true)}/>
    {confirm&&<Action label="Stay in group" onPress={()=>ask(false)}/>}
   </>}
   </Flow>
  </>}
 </Box>
}
function Quiz({room,busy,submit}:{room:Room;busy:boolean;submit:(a:number[])=>void}){
 const [answers,set]=useState<number[]>([]),[index,go]=useState(0)
 const q=room.questions![index],done=room.score!==null
 return <Box card>
  <Line tag>QUESTION {index+1} OF 5   ·   {room.attempts} FINISHED</Line>
  {done&&<Line title>Your score · {room.score}/5</Line>}
  <Line>{q.prompt}</Line>
  {q.choices.map((v,i)=><Action key={i} label={"ABCD"[i]+".  "+v} disabled={done} solid={done?q.correct===i:answers[index]===i} onPress={()=>{const a=[...answers];a[index]=i;set(a)}}/>)}
  {done&&<Line tag>ANSWER  ·  {"ABCD"[q.correct!]}</Line>}
  <Box row>
   {!!index&&<Action label="Previous" onPress={()=>go(index-1)}/>}
   {index<4?<Action label="Next  →" disabled={!done&&answers[index]===undefined} onPress={()=>go(index+1)}/>:!done&&<Action solid label="Submit quiz" disabled={busy||answers[4]===undefined} onPress={()=>submit(answers)}/>}
  </Box>
 </Box>
}

type DraftQuestion={prompt:string;choices:string[];answer:number}
function Composer({busy,cancel,publish}:{busy:boolean;cancel:()=>void;publish:(questions:DraftQuestion[])=>void}){
 const [rows,set]=useState(()=>Array.from({length:5},()=>({prompt:"",choices:["","","",""],answer:-1})))
 const [index,move]=useState(0)
 const row=rows[index]
 function update(change:Partial<DraftQuestion>){set(before=>before.map((q,i)=>i===index?{...q,...change}:q))}
 const valid=row.prompt.trim().length>=5&&row.choices.every(v=>v.trim())&&new Set(row.choices.map(v=>v.trim().toLowerCase())).size===4&&row.answer>=0
 const unique=new Set(rows.map(r=>r.prompt.trim().toLowerCase())).size===5
 return <Box card>
  <Line tag>QUIZ STUDIO   /   {index+1} OF 5</Line>
  <Line title>Write a question</Line>
  <Field label="Question" hint="What should your group recall?" value={row.prompt} update={v=>update({prompt:v.slice(0,160)})}/>
  {row.choices.map((value,i)=><Field key={i} label={"Option "+"ABCD"[i]} hint="Enter a distinct choice" value={value} update={v=>update({choices:row.choices.map((o,j)=>i===j?v.slice(0,75):o)})}/>)}
  <Line tag>CORRECT ANSWER</Line>
  <ChoiceBar labels={["A","B","C","D"]} counts={[]} selected={row.answer} choose={answer=>update({answer})}/>
  {index===4&&valid&&!unique&&<Line alert>Use five different questions.</Line>}
  <Action solid disabled={busy||!valid||(index===4&&!unique)} label={index===4?"Publish to group":"Next question  →"} onPress={()=>index===4?publish(rows):move(index+1)}/>
  {index>0&&<Action label="Previous question" onPress={()=>move(index-1)}/>}
  <Action disabled={busy} label="Discard draft" onPress={cancel}/>
 </Box>
}
