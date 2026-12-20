import type {ReactNode} from "react"
export function Box({children,row,hero,card}:{children:ReactNode;row?:boolean;hero?:boolean;card?:boolean}){
 return <div className={"flex min-w-0 gap-3 text-slate-50 "+(row?"flex-wrap items-center gap-2 ":"flex-col ")+(hero?"rounded-3xl border border-cyan-300/30 bg-gradient-to-br from-cyan-400/15 to-transparent p-5":card?"rounded-3xl border border-slate-700 bg-slate-900 p-5":"")}>{children}</div>
}
export function Line({children,title,tag,alert,muted}:{children:ReactNode;title?:boolean;tag?:boolean;alert?:boolean;muted?:boolean}){
 return <p role={alert?"status":title?"heading":undefined} aria-level={title?2:undefined} className={"break-words "+(title?"text-2xl font-bold tracking-tight":tag?"text-xs font-bold tracking-widest text-cyan-300":muted?"text-sm text-slate-300":alert?"text-amber-200":"")}>{children}</p>
}
export function Action({label,solid,onPress,disabled}:{label:string;solid?:boolean;onPress:()=>void;disabled?:boolean}){
 return <button type="button" disabled={disabled} onClick={onPress} className={((label==="Block or report"||label==="End partnership")?"min-h-11 text-xs text-slate-400 hover:text-rose-200": "min-h-11 cursor-pointer rounded-2xl px-4 py-2 text-sm font-semibold transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 disabled:opacity-40 "+(solid?"bg-gradient-to-r from-cyan-300 to-teal-200 text-slate-950 motion-safe:active:scale-95":"border border-slate-600 bg-slate-800/80 text-slate-100 hover:border-cyan-300"))}>{label}</button>
}
export function Field({label,hint,value,update}:{label:string;hint:string;value:string;update:(v:string)=>void}){
 return <label className="flex flex-col gap-1 text-sm font-medium">{label}<input className="min-h-14 min-w-0 rounded-xl border border-slate-600 bg-slate-950 p-3 text-base focus:border-cyan-300" placeholder={hint} value={value} onChange={e=>update(e.target.value)}/></label>
}
export function PartnerIdentity({name,score,detail}:{name:string;score:number;detail:string}){
 return <div className="flex items-center gap-3">
  <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-300 to-indigo-200 text-xl font-bold text-slate-950">{name.slice(0,1).toUpperCase()}</span>
  <div className="min-w-0 flex-1 break-words"><h2 className="text-xl font-semibold">{name}</h2><p className="text-sm text-slate-300">{detail}</p></div>
  <div className="w-14 text-right font-bold text-cyan-300">{score}%
    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-700"><div className="h-full rounded-full bg-cyan-300" style={{width:score+"%"}}/></div>
  </div>
 </div>
}
export function Flow({scene,children}:{scene:string;children:ReactNode}){
 return <div key={scene} className="flex min-w-0 flex-col gap-3 motion-safe:animate-[partner-in_260ms_ease-out]">{children}</div>
}
export function Masthead({summary,refresh,busy}:{summary:string;refresh?:()=>void;busy:boolean}){
 return <header className="relative isolate overflow-hidden rounded-3xl border border-cyan-200/20 p-5" style={{background:"radial-gradient(circle at 88% 95%, #126065,transparent 53%),linear-gradient(125deg,#11263f,#092032)"}}>
  <style>{'@keyframes partner-in{from{opacity:.3;transform:translateY(7px)}to{opacity:1;transform:none}}'}</style>
  <svg aria-hidden viewBox="0 0 140 140" className="absolute -right-3 -bottom-4 -z-10 w-32">
    {[40,53,66].map(r=><circle key={r} cx="70" cy="70" r={r} fill="none" stroke="#8bfaf0" opacity=".22"/>)}
    <g transform="rotate(-28 70 70)" fill="none" strokeWidth="8"><rect x="28" y="54" rx="16" width="50" height="32" stroke="#89fef3"/><rect x="62" y="54" rx="16" width="50" height="32" stroke="#bdaaff"/><path d="M51 54h11q16 0 16 16" stroke="#89fef3"/></g>
    <path d="M38 22l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="#fece87"/><circle cx="103" cy="96" r="4" fill="#a5fff0"/>
  </svg>
  {refresh&&<button type="button" disabled={busy} aria-label="Refresh" onClick={refresh} className="absolute right-2 top-1 grid size-11 place-items-center rounded-full text-cyan-100 hover:bg-white/10"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={busy?"motion-safe:animate-spin":""}><path d="M20 10a8 8 0 1 0-1 7M20 4v6h-6"/></svg></button>}
  <Line tag>FUOYE  /  STUDY HUB</Line>
  <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Study Partners</h1>
  <p className="mt-2 pr-20 text-sm break-words text-slate-200">{summary}</p>
 </header>
}
const paths=["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16m6-2 5 5","M3 5h18v14H3zM3 6l9 7 9-7","M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21a7 7 0 0 1 14 0M16 5a4 4 0 0 1 0 7m2 3q4 2 4 6","M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z","M3 6h4m4 0h10M3 17h10m4 0h4M7 4h4v4H7zM13 15h4v4h-4z"]
export function ChoiceBar({labels,counts,selected,choose}:{labels:string[];counts:number[];selected:number;choose:(n:number)=>void}){
 return <div className="flex rounded-2xl border border-slate-700 bg-slate-900 p-1">{labels.map((label,i)=><button type="button" aria-pressed={selected===i} aria-label={label+(counts[i]?" "+counts[i]:"")} key={label} onClick={()=>choose(i)} className={"relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold motion-safe:transition-colors "+(selected===i?"bg-cyan-300/15 text-cyan-200":"text-slate-300 hover:bg-slate-800")}>
 {labels.length===5&&<svg aria-hidden width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={paths[i]}/></svg>}
 {labels.length===5?["Find","Invites","Pairs","Groups","Setup"][i]:label}
 {!!counts[i]&&<span className="absolute right-0 top-0 min-w-4 rounded-full bg-violet-200 px-1 text-[10px] text-slate-950">{counts[i]}</span>}</button>)}</div>
}
export function Steps({step}:{step:number}){
 return <div><Line tag>STEP {step+1} OF 3</Line><div className="mt-2 flex gap-1">{[0,1,2].map(i=><span key={i} className={"h-1 flex-1 rounded-full "+(i<=step?"bg-cyan-300":"bg-slate-700")}/>)}</div></div>
}
export function Section({title,count}:{title:string;count:number}){
 return <div className="mt-3 flex items-center justify-between gap-2"><h2 className="text-lg font-bold tracking-tight">{title}</h2><span className="rounded-full bg-cyan-300/10 px-3 text-sm text-cyan-200">{count}</span></div>
}

import {useEffect,useRef} from "react"
export const activeScreen=()=>!document.hidden
export function Rail({children}:{children:ReactNode}){
 return <div className="flex min-w-0 snap-x gap-2 overflow-x-auto px-1 py-2 [&>button]:shrink-0 [&>button]:snap-start">{children}</div>
}
export function Bubble({mine,name,text}:{mine:boolean;name:string;text:string}){
 return <div className={"max-w-[88%] rounded-2xl px-4 py-3 [overflow-wrap:anywhere] "+(mine?"self-end rounded-br-sm bg-cyan-200 text-slate-950":"self-start rounded-bl-sm bg-slate-800 text-slate-100")}>
 <p className="mb-1 text-xs font-bold opacity-75">{name}</p><p className="leading-relaxed">{text}</p></div>
}
export function Stream({children,size}:{children:ReactNode;size:string}){
 const el=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(el.current)el.current.scrollTop=el.current.scrollHeight},[size])
 return <div ref={el} role="log" className="flex max-h-80 flex-col gap-3 overflow-y-auto rounded-3xl border border-slate-800 bg-slate-950 p-3">{children}</div>
}
export function Meter({used}:{used:number}){
 return <div aria-hidden className="flex gap-1">{Array.from({length:10},(_,i)=><i key={i} className={"h-1.5 flex-1 rounded-full "+(i<used?"bg-cyan-300":"bg-slate-700")}/>)}</div>
}
