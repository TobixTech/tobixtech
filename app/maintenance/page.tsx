import type {Metadata} from "next"
import Link from "next/link"
import {Construction,ArrowLeft,Clock3,ShieldCheck} from "lucide-react"

export const metadata:Metadata={
 title:"Maintenance in progress | TobixFuoye",
 robots:{index:false,follow:false},
}
type SearchParams={title?:string;message?:string;requested?:string}
export default async function MaintenancePage({searchParams}:{searchParams:Promise<SearchParams>}){
 const params=await searchParams
 const title=(params.title||"We are working on this page").slice(0,120)
 const message=(params.message||"This page will be back shortly. Thank you for your patience.").slice(0,600)
 const requested=(params.requested||"/").slice(0,180)
 return <main className="relative flex min-h-[78vh] items-center justify-center overflow-hidden bg-[#07111f] px-4 py-20 text-white">
  <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_15%,rgba(34,211,238,.16),transparent_62%)]" />
  <section className="relative w-full max-w-xl rounded-[2rem] border border-cyan-300/20 bg-[#0c2032] px-6 py-12 text-center shadow-[0_25px_85px_rgba(0,0,0,.28)] sm:px-12">
    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-cyan-300/30 bg-cyan-400/10 text-cyan-300"><Construction size={39}/></div>
    <p className="mt-7 text-xs font-bold uppercase tracking-[.18em] text-cyan-300">TobixFuoye · Page update</p>
    <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{title}</h1>
    <p className="mx-auto mt-5 max-w-md text-base leading-8 text-slate-300">{message}</p>
    <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-400"><Clock3 size={16}/> We'll be back shortly</div>
    <div className="mt-9 flex flex-wrap justify-center gap-3">
      <Link href="/" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-300 px-5 text-sm font-bold text-slate-950 hover:bg-cyan-200"><ArrowLeft size={17}/> Home</Link>
      <Link href="/contact" className="inline-flex min-h-12 items-center rounded-xl border border-white/20 px-5 text-sm font-semibold text-white hover:bg-white/10">Get in touch</Link>
    </div>
    <p className="mt-8 inline-flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15}/> Your existing account and records remain safe</p>
    <span className="sr-only">Unavailable page: {requested}</span>
  </section>
 </main>
}
