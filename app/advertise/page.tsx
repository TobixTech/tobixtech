import type {Metadata} from "next"
import Link from "next/link"
import {ArrowUpRight,BookOpen,Building2,ShieldCheck,Users} from "lucide-react"
import {AdvertiserInquiryForm} from "@/components/ads/advertiser-inquiry-form"
export const metadata:Metadata={
 title:"Advertise with TobixFuoye | Reach Student Audiences",
 description:"Enquire about sponsored placements on TobixFuoye. Promote student-friendly businesses, accommodation and services through reviewed campaigns.",
 alternates:{canonical:"https://tobixfuoye.com.ng/advertise"},
 openGraph:{title:"Advertise with TobixFuoye",url:"https://tobixfuoye.com.ng/advertise",description:"Request a suitable sponsored placement for your business."}
}
export default function AdvertisePage(){
 return <main className="min-h-screen bg-[#081522] px-3 pb-24 pt-28 text-white sm:px-6 sm:pt-32">
  <div className="mx-auto max-w-5xl space-y-8 sm:space-y-10">
   <header className="max-w-2xl"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-cyan-300">Advertising with TobixFuoye</p>
    <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">Reach students where they discover, study and connect.</h1>
    <p className="mt-4 text-sm leading-7 text-slate-300 sm:text-base">Promote relevant products and services with clearly labelled sponsored campaigns across the TobixFuoye platform. We review each placement and keep student experiences usable.</p>
    <a href="#advertising-enquiry" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-5 text-sm font-bold text-slate-950 hover:bg-cyan-200">Request a placement <ArrowUpRight size={17}/></a>
   </header>
   <section className="grid gap-3 sm:grid-cols-3" aria-label="Available sponsor areas">
    {[{icon:Building2,title:"Accommodation",desc:"Reach students searching for rooms, hostels and roommates."},
      {icon:BookOpen,title:"Study & exams",desc:"Discoverability in eligible resource and exam catalog pages."},
      {icon:Users,title:"Student community",desc:"Contextual sponsorship in community pages, without interrupting conversations."}
    ].map(item=><article key={item.title} className="rounded-2xl border border-cyan-300/15 bg-[#0d2232] p-4 sm:p-5">
     <item.icon className="text-cyan-300" size={21}/><h2 className="mt-4 text-base font-bold">{item.title}</h2><p className="mt-2 text-sm leading-6 text-slate-400">{item.desc}</p>
    </article>)}
   </section>
   <section id="advertising-enquiry" className="grid gap-6 rounded-3xl border border-cyan-300/20 bg-[#0c1e2f] p-4 sm:p-7 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]">
    <div><h2 className="text-xl font-bold sm:text-2xl">Tell us about your campaign</h2>
      <p className="mt-3 text-sm leading-7 text-slate-300">No automated pricing or surprise charges. Share your goals, audience and budget range, and we can discuss an appropriate package.</p>
      <div className="mt-5 flex items-start gap-3 rounded-xl bg-cyan-300/10 p-3 text-sm leading-6 text-cyan-100"><ShieldCheck className="mt-0.5 shrink-0" size={18}/>Sponsored creatives are reviewed and labelled. We avoid disruptive ads during exams, payments and sensitive flows.</div>
    </div>
    <AdvertiserInquiryForm/>
   </section>
   <p className="text-center text-xs text-slate-400">Looking for student help? <Link href="/review-support" className="font-semibold text-cyan-300 hover:underline">Visit Review & Support</Link>.</p>
  </div>
 </main>
}
