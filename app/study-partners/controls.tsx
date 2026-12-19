import type {ReactNode} from "react"
export function Box({children,row,hero,card}:{children:ReactNode;row?:boolean;hero?:boolean;card?:boolean}){
 return <div className={"flex min-w-0 gap-3 text-slate-50 "+(row?"flex-wrap items-center gap-2 ":"flex-col ")+(hero?"rounded-3xl border border-cyan-300/30 bg-gradient-to-br from-cyan-400/15 to-transparent p-5":card?"rounded-3xl border border-slate-700 bg-slate-900 p-5":"")}>{children}</div>
}
export function Line({children,title,tag,alert,muted}:{children:ReactNode;title?:boolean;tag?:boolean;alert?:boolean;muted?:boolean}){
 return <p role={alert?"status":title?"heading":undefined} aria-level={title?2:undefined} className={"break-words "+(title?"text-2xl font-bold tracking-tight":tag?"text-xs font-bold tracking-widest text-cyan-300":muted?"text-sm text-slate-300":alert?"text-amber-200":"")}>{children}</p>
}
export function Action({label,solid,onPress,disabled}:{label:string;solid?:boolean;onPress:()=>void;disabled?:boolean}){
 return <button type="button" disabled={disabled} onClick={onPress} className={"min-h-11 cursor-pointer rounded-2xl px-4 py-2 text-sm font-semibold transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 disabled:opacity-40 "+(solid?"bg-cyan-300 text-slate-950":"border border-slate-600 bg-slate-800/80 text-slate-100 hover:border-cyan-300")}>{label}</button>
}
export function Field({label,hint,value,update}:{label:string;hint:string;value:string;update:(v:string)=>void}){
 return <label className="flex flex-col gap-1 text-sm font-medium">{label}<input className="min-w-0 rounded-xl border border-slate-600 bg-slate-950 p-3 text-base focus:border-cyan-300" placeholder={hint} value={value} onChange={e=>update(e.target.value)}/></label>
}
