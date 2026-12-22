import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, BookOpen, GraduationCap, Home, Mail, MessageCircle, ShieldCheck, LifeBuoy, FileQuestion } from "lucide-react"
import { ContactSupportForm } from "@/components/contact-support-form"
export const metadata: Metadata = {title:"Contact & Student Support",description:"Contact TobixFuoye for CBT support, admission guidance, accommodation enquiries, corrections and student contributions.",alternates:{canonical:"/contact"}}
const resources=[
 {icon:FileQuestion,title:"CBT & exam support",desc:"Find practice sets or get help with exam practice.",href:"/exam-practice/support"},
 {icon:GraduationCap,title:"Admission guidance",desc:"Explore programme information and admission resources.",href:"/admission"},
 {icon:Home,title:"Accommodation safety",desc:"Report suspicious listings or housing concerns.",href:"/report-hostel"},
 {icon:BookOpen,title:"Student guides",desc:"Find practical answers for campus and academic life.",href:"/guides"},
]
const faqs=[
 ["Where does my message go?","Your submission is saved in the TobixFuoye support inbox for the team to review. Include a working email address so we can contact you if follow-up is needed."],
 ["Can you correct a CBT question or course outline?","Yes. Choose Report a problem or Content correction, and include the course code, question or page link and the reason you believe it is incorrect."],
 ["Can I contribute notes or past questions?","Yes. Choose Contribution and describe the material, its source and whether you have permission to share it. Do not send confidential or unauthorized examination material."],
 ["Can TobixFuoye confirm my admission?","No. We are an independent student platform. Confirm admission decisions, fees and registration requirements through the official FUOYE and JAMB channels."],
 ["What should I do about a suspicious hostel or payment?","Use the accommodation reporting page or select Housing & bookings. Include the listing or transaction reference, but never share your card PIN, password or one-time code."],
]
export default function ContactPage(){return <main className="min-h-screen bg-background pb-20 pt-24">
 <section className="relative overflow-hidden border-b border-border/60 px-4 py-12 sm:py-20">
  <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(6,182,212,.12),transparent_60%)]"/>
  <div className="relative mx-auto max-w-6xl"><div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300"><LifeBuoy size={15}/> Student support centre</div>
  <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">How can we <span className="text-cyan-600 dark:text-cyan-400">help you?</span></h1>
  <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">Whether you are preparing for exams, navigating admission, finding a room or helping improve TobixFuoye, this is the place to reach our team.</p>
  <a href="#contact-form" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-500 px-5 text-sm font-bold text-slate-950 hover:bg-cyan-400">Send a message <ArrowRight size={16}/></a></div>
 </section>
 <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
 <section aria-labelledby="quick-help"><h2 id="quick-help" className="text-xl font-bold">Find help faster</h2><p className="mt-2 text-sm text-muted-foreground">Start with the resource that matches your question.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{resources.map(r=><Link key={r.href} href={r.href} className="group rounded-2xl border border-border bg-card p-5 transition hover:border-cyan-500/60 motion-safe:hover:-translate-y-1"><r.icon className="mb-4 h-5 w-5 text-cyan-600 dark:text-cyan-400"/><h3 className="font-semibold">{r.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{r.desc}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">Explore <ArrowRight size={13}/></span></Link>)}</div></section>
 <section className="grid items-start gap-6 lg:grid-cols-[1fr_1.65fr]">
 <aside className="space-y-4"><div className="rounded-2xl border border-border bg-card p-6"><h2 className="text-xl font-bold">Reach the team</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">Use the form to help us route your request. You can also contact us by email.</p><a href="mailto:support@tobixfuoye.com.ng" className="mt-5 flex min-w-0 items-center gap-3 rounded-xl border border-border p-3 hover:border-cyan-500/60"><Mail size={19} className="shrink-0 text-cyan-600 dark:text-cyan-400"/><span className="min-w-0 break-all text-sm font-semibold">support@tobixfuoye.com.ng</span></a><Link href="/community" className="mt-3 flex items-center gap-3 rounded-xl border border-border p-3 hover:border-cyan-500/60"><MessageCircle size={19} className="shrink-0 text-cyan-600 dark:text-cyan-400"/><span className="text-sm font-semibold">Student community</span></Link><Link href="/review-support" className="mt-3 block text-sm font-medium text-cyan-700 underline dark:text-cyan-300">Leave a review or suggestion</Link></div>
 <div className="rounded-2xl border border-border bg-muted/30 p-5"><ShieldCheck className="mb-3 h-5 w-5 text-cyan-600 dark:text-cyan-400"/><h3 className="font-semibold">Your privacy matters</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">Never include passwords, card details or verification codes. TobixFuoye is independent of Federal University Oye-Ekiti. <Link href="/privacy" className="underline">Privacy policy</Link> · <Link href="/disclaimer" className="underline">Disclaimer</Link></p></div></aside>
 <div id="contact-form" className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 sm:p-8"><h2 className="text-2xl font-bold">Send us a message</h2><p className="mb-6 mt-2 text-sm text-muted-foreground">No account required. Choose the relevant topic and tell us what happened.</p><ContactSupportForm/></div></section>
 <section className="max-w-3xl"><h2 className="text-2xl font-bold">Frequently asked questions</h2><div className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card">{faqs.map(([q,a])=><details key={q} className="px-5 py-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-3 text-sm leading-6 text-muted-foreground">{a}</p></details>)}</div><Link href="/faq" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-cyan-700 dark:text-cyan-300">Explore all FAQs <ArrowRight size={15}/></Link></section>
 </div></main>}
