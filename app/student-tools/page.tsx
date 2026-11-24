import type {Metadata} from "next"
import Link from "next/link"
import {ArrowRight,BookOpen,GraduationCap,Home,MessagesSquare,Search,ShieldCheck,UserRound,Settings2,HeartHandshake} from "lucide-react"

export const metadata:Metadata={
 title:"Student Hub | CBT, Courses, Accommodation & Admission | TobixFuoye",
 description:"Your FUOYE student dashboard: practice CBT, review course materials, check admission guides, find accommodation and manage your student profile.",
 alternates:{canonical:"https://tobixfuoye.com.ng/student-tools"}
}

const groups=[
 {title:"Study & CBT",subtitle:"Everything for your learning progress",icon:BookOpen,items:[
  {label:"Practice CBT questions",href:"/exam-practice",note:"Choose your subject and start an exam"},
  {label:"Study materials",href:"/study-resources",note:"Notes, resources and course study guides"},
  {label:"Revision questions",href:"/study-resources/revision",note:"Revisit topics that need attention"},
  {label:"My exam history",href:"/exam-practice/attempts",note:"Review your completed attempts"},
  {label:"Saved questions",href:"/exam-practice/bookmarks",note:"Return to bookmarked questions"}]},
 {title:"Admission & academic journey",subtitle:"Plan your path into FUOYE",icon:GraduationCap,items:[
  {label:"Cut-off marks",href:"/admission",note:"Department and faculty requirements"},
  {label:"Admission eligibility",href:"/admission/eligibility",note:"Screening and admission planning"},
  {label:"JAMB admission guide",href:"/jamb-guide",note:"Step-by-step official process"},
  {label:"Fees information",href:"/admission/fees",note:"University fees guidance"}]},
 {title:"Accommodation",subtitle:"Housing options and support",icon:Home,items:[
  {label:"Browse accommodation",href:"/accommodation",note:"See currently available verified listings"},
  {label:"Find a roommate",href:"/accommodation/roommate",note:"Explore roommate matching"},
  {label:"Request a room",href:"/accommodation/request",note:"Tell us your housing preferences"},
  {label:"Report a hostel",href:"/report-hostel",note:"Flag housing issues"}]},
 {title:"Community & account",subtitle:"Find help and control your experience",icon:MessagesSquare,items:[
  {label:"Student questions",href:"/talk",note:"Explore discussions and answers"},
  {label:"Ask TobixAI",href:"/tobix-ai",note:"Personalized guidance"},
  {label:"Notification preferences",href:"/notification-preferences",note:"Choose the emails you receive"},
  {label:"Reviews and support",href:"/review-support",note:"Report issues or suggest improvements"}]},
]
export default function StudentTools(){
 return <main className="min-h-screen bg-[#07111f] px-4 pb-24 pt-24 text-white sm:px-6 sm:pt-28">
  <div className="mx-auto max-w-6xl">
   <header className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#103446] via-[#0d2236] to-[#10192a] p-5 sm:p-9">
    <p className="text-xs font-bold uppercase tracking-[.17em] text-cyan-300">TOBIXFUOYE · STUDENT HUB</p>
    <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">Your university tools.<br/><span className="text-cyan-300">All in one place.</span></h1>
    <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">No hunting through scattered pages. Quickly find your CBT practice, course resources, admission information, accommodation and community support.</p>
    <div className="mt-5 flex flex-wrap gap-2"><Link href="/exam-practice" className="inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-4 py-3 text-sm font-bold text-slate-950"><BookOpen size={17}/>Start practising</Link>
    <Link href="/accommodation" className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/30 px-4 py-3 text-sm font-bold text-cyan-200"><Search size={17}/>Find accommodation</Link></div>
   </header>
   <div className="mt-6 grid gap-5 lg:grid-cols-2">
    {groups.map(group=><section key={group.title} className="rounded-2xl border border-slate-700/70 bg-[#0e1a2b] p-4 sm:p-6">
      <div className="mb-4 flex items-center gap-3"><div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300"><group.icon size={22}/></div>
        <div><h2 className="text-lg font-bold">{group.title}</h2><p className="text-xs text-slate-400">{group.subtitle}</p></div></div>
      <div className="space-y-2">{group.items.map(item=><Link key={item.href} href={item.href} className="group flex items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-slate-950/50 p-3 transition hover:border-cyan-400/40 hover:bg-slate-900">
        <span className="min-w-0"><span className="block text-sm font-semibold group-hover:text-cyan-300">{item.label}</span><span className="mt-1 block text-xs text-slate-400">{item.note}</span></span>
        <ArrowRight size={16} className="shrink-0 text-slate-500 group-hover:text-cyan-300"/></Link>)}</div>
    </section>)}
   </div>
   <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-slate-700/60 bg-slate-900/50 p-4">
     <ShieldCheck size={21} className="text-cyan-300"/><p className="flex-1 text-xs leading-5 text-slate-300">Your study progress is linked to your verified student profile. Keep your email secure and check notifications from your preferences page.</p>
   </div>
  </div>
 </main>
}
