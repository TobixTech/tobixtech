import type { Metadata } from "next"
import Script from "next/script"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, BookOpen, GraduationCap, Home, MessageCircle, Sparkles, Code2, Github, ExternalLink, Compass, Users, CheckCircle2, Layers3, Lightbulb, HeartHandshake, Mail } from "lucide-react"

const PAGE_URL = "https://tobixfuoye.com.ng/about"
// Same-origin image so Google's image crawler indexes it reliably.
const OG_IMAGE = "https://tobixfuoye.com.ng/tbxfuoye.png"

export const metadata: Metadata = {
  title: "About TobixFuoye | Student Resources, CBT Practice & Founder",
  description:
    "Discover TobixFuoye, a student resource platform for FUOYE exam practice, accommodation, admission guidance and digital skills, founded by Software Engineering student Ikeh Dominion.",
  keywords: [
    "Ikeh Dominion",
    "Ikeh Dominion FUOYE",
    "Ikeh Dominion Tobix Technology",
    "Ikeh Dominion developer Nigeria",
    "Tobix Technology founder",
    "FUOYE Software Engineering student",
    "web developer Nigeria",
    "digital marketing expert Nigeria",
    "full stack developer Ekiti",
    "Ikeh Dominion about",
    "who is Ikeh Dominion",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: "profile",
    url: PAGE_URL,
    title: "About TobixFuoye | FUOYE Student Resources",
    description:
      "Learn about TobixFuoye, its student resources, exam practice and the founder building the platform.",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Ikeh Dominion — Tobix Technology" }],
    siteName: "Tobix Technology",
  },
  twitter: {
    card: "summary_large_image",
    title: "About TobixFuoye | Student Resources",
    description: "FUOYE student resources, CBT exam practice, accommodation and admission guidance, built by Tobix Technology.",
    images: [OG_IMAGE],
  },
}

const journey = [
  { title: "Admission", subtitle: "Know your next step", icon: GraduationCap },
  { title: "Accommodation", subtitle: "Find your place", icon: Home },
  { title: "Study & exams", subtitle: "Prepare with purpose", icon: BookOpen },
  { title: "Skills & growth", subtitle: "Build what's next", icon: Code2 },
]
const milestones = [
  { title: "Find your direction", description: "Explore admission guidance, departmental information, cut-off marks and courses.", href: "/admission", action: "Explore admission", icon: GraduationCap },
  { title: "Find a place to belong", description: "Discover accommodation options, request a room and connect with potential roommates.", href: "/accommodation", action: "Find accommodation", icon: Home },
  { title: "Study with more confidence", description: "Use study resources and exam practice to prepare for the courses you're taking.", href: "/exam-practice", action: "Practice for exams", icon: BookOpen },
  { title: "Build beyond the classroom", description: "Explore digital skills, student tools and guidance for life after admission.", href: "/courses", action: "Explore skills", icon: Code2 },
]
const principles = [
  { title: "Student perspective", description: "Built from a real student's experience, with students' everyday questions at the center.", icon: Users },
  { title: "Clarity before claims", description: "We aim to distinguish official information, community guidance and listings so you can verify what matters.", icon: CheckCircle2 },
  { title: "Useful over complicated", description: "Shorter paths, simpler explanations and practical tools that help students move forward.", icon: HeartHandshake },
]
const projects = [
  { category: "Student platform", name: "TobixFuoye", description: "Admission, accommodation, roommate discovery, study support and useful campus tools.", href: "/", external: false },
  { category: "Wellness technology", name: "FrixTalk", description: "An anonymous space to share feelings and find support.", href: "https://frixtalk.space", external: true },
  { category: "Entertainment technology", name: "moBix TV", description: "A movie and streaming experience built as part of the Tobix Technology portfolio.", href: "https://mobixtv.online", external: true },
]
const card = "rounded-2xl border border-white/10 bg-[#111a29] transition-colors hover:border-cyan-400/40"
export default function AboutPage() {
  return <>
      <Script id="schema-about-image" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "ImageObject",
        "@id": `${PAGE_URL}#photo`,
        contentUrl: OG_IMAGE,
        url: OG_IMAGE,
        name: "Ikeh Dominion — About page photo",
        caption: "Ikeh Dominion, FUOYE Software Engineering student and founder of Tobix Technology",
        description: "Profile photo of Ikeh Dominion on the About page of Tobix Technology.",
        width: 1200,
        height: 1500,
        encodingFormat: "image/jpeg",
        creditText: "Tobix Technology",
        license: "https://tobixfuoye.com.ng/privacy",
        acquireLicensePage: "https://tobixfuoye.com.ng/contact",
        representativeOfPage: true,
        about: { "@type": "Person", name: "Ikeh Dominion", url: PAGE_URL },
      })}} />
      <Script id="schema-about-person" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Person",
        name: "Ikeh Dominion",
        url: PAGE_URL,
        image: { "@id": `${PAGE_URL}#photo` },
        description: "Ikeh Dominion is a Software Engineering student at Federal University Oye-Ekiti (FUOYE) and founder of Tobix Technology. He builds free AI-powered tools for FUOYE students including an accommodation finder, JAMB cut-off marks database, and step-by-step admission guide.",
        jobTitle: "Full-Stack Developer & Digital Marketing Expert",
        alumniOf: { "@type": "CollegeOrUniversity", name: "Federal University Oye-Ekiti", alternateName: "FUOYE", url: "https://fuoye.edu.ng" },
        worksFor: { "@type": "Organization", name: "Tobix Technology", url: "https://tobixfuoye.com.ng" },
        knowsAbout: ["Web Development", "React.js", "Next.js", "Digital Marketing", "Google Ads", "Facebook Ads", "TikTok Ads", "FUOYE student resources", "JAMB admissions Nigeria"],
        sameAs: ["https://linkedin.com/in/ikeh-dominion", "https://github.com/TobixTech", "https://x.com/tobixtechnology"],
      })}} />


    <main className="min-h-screen overflow-hidden bg-[#070e19] text-white">
      <section className="relative overflow-hidden border-b border-white/5 bg-[radial-gradient(ellipse_at_68%_15%,rgba(0,185,211,.17),transparent_60%)] px-5 pb-20 pt-16 sm:pt-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.2fr_.9fr]">
          <div><span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-xs font-bold uppercase tracking-[.16em] text-cyan-300"><Sparkles size={16}/> The story behind TobixFuoye</span>
            <h1 className="mt-8 text-5xl font-black leading-[1.06] tracking-tight sm:text-6xl lg:text-7xl">Built by a student.<span className="mt-2 block bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">Built for students.</span></h1>
            <p className="mt-8 max-w-2xl text-lg leading-8 text-slate-200 sm:text-xl">Starting university should feel exciting, not confusing. TobixFuoye brings practical FUOYE guidance, accommodation discovery, study support and opportunities to build digital skills into one place.</p>
            <p className="mt-5 max-w-2xl text-base leading-8 text-slate-400 sm:text-lg">From preparing for admission to finding your feet on campus and moving toward graduation, we're building tools for the whole student journey.</p>
            <div className="mt-9 flex flex-wrap gap-3"><Link href="/exam-practice" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 font-bold text-[#07121b] transition hover:bg-cyan-300">Explore the platform <ArrowRight size={18}/></Link><Link href="/contact" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/20 px-6 py-3 font-bold transition hover:bg-white/10">Contact us <MessageCircle size={18}/></Link></div>
            <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-slate-400"><span>FUOYE, Nigeria</span><span className="text-cyan-400">•</span><span>A Tobix Technology project</span></div>
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-[#101a29]/95 p-5 shadow-2xl shadow-cyan-950/20 sm:p-7"><div className="flex items-center justify-between gap-3 border-b border-white/10 pb-5"><div className="flex items-center gap-3"><div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300"><Layers3 size={23}/></div><h2 className="text-lg font-bold">TobixFuoye journey</h2></div><span className="rounded-full bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-300">Growing with students</span></div>
            <div className="mt-5 space-y-3">{journey.map((item,index)=><div key={item.title} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#1a2637] px-4 py-4"><div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300"><item.icon size={22}/></div><div className="flex-1"><h3 className="font-bold">{item.title}</h3><p className="mt-1 text-sm text-slate-400">{item.subtitle}</p></div><span className="font-bold text-slate-400">0{index+1}</span></div>)}</div>
            <p className="mt-5 rounded-xl bg-cyan-400/10 px-4 py-4 text-sm font-medium text-cyan-200">One student journey. More useful tools at every stage.</p>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-20"><p className="text-xs font-bold uppercase tracking-[.17em] text-cyan-300">Your journey, made simpler</p><h2 className="mt-3 max-w-3xl text-3xl font-black tracking-tight sm:text-4xl">From your first questions to your<br className="hidden sm:block"/> next big step.</h2><p className="mt-4 max-w-3xl leading-7 text-slate-400">There is no single path through university. These are the moments we're focused on making easier.</p><div className="mt-9 grid gap-4 md:grid-cols-2">{milestones.map((item,index)=><Link key={item.title} href={item.href} className={card+" group relative p-6"}><span className="absolute right-6 top-6 text-xs font-bold text-slate-500">0{index+1}</span><div className="inline-flex rounded-xl bg-cyan-400/10 p-3 text-cyan-300"><item.icon size={22}/></div><h3 className="mt-5 text-lg font-bold">{item.title}</h3><p className="mt-3 max-w-md text-sm leading-7 text-slate-400">{item.description}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-cyan-300">{item.action} <ArrowRight size={16} className="transition group-hover:translate-x-1"/></span></Link>)}</div></section>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[260px_1fr] lg:gap-14"><div className="overflow-hidden rounded-3xl border border-cyan-300/20 bg-[#172434] shadow-xl shadow-cyan-950/20"><Image src="/ikeh-dominion.jpg" alt="Ikeh Dominion, TobixFuoye founder" width={1200} height={1500} sizes="(max-width:768px) 80vw,260px" className="h-auto w-full object-cover"/></div><div><p className="text-xs font-bold uppercase tracking-[.17em] text-cyan-300">Meet the builder</p><h2 className="mt-3 text-3xl font-black tracking-tight">Hi, I'm Ikeh Dominion.</h2><p className="mt-3 text-sm leading-7 text-slate-300">I'm a Software Engineering student at Federal University Oye-Ekiti and the founder of Tobix Technology.</p><p className="mt-4 leading-8 text-slate-400">I know what it's like to search for reliable school information, understand admission processes and find accommodation while managing academics. TobixFuoye grew from a simple idea: make the information and tools students need easier to find and use.</p><p className="mt-4 leading-8 text-slate-400">I also build software products beyond campus. My work focuses on useful web experiences, AI integration and solving problems through technology. This platform is a continuing project, shaped by feedback from the students who use it.</p><div className="mt-6 flex flex-wrap gap-3"><a href="https://github.com/TobixTech" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm font-bold hover:bg-white/10">GitHub <ExternalLink size={15}/></a><Link href="/contact" className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-300">Get in touch <ArrowRight size={15}/></Link></div></div></section>
      <section className="mx-auto max-w-6xl px-5 py-20"><p className="text-xs font-bold uppercase tracking-[.17em] text-cyan-300">What guides us</p><h2 className="mt-3 text-3xl font-black tracking-tight">Technology should make student life easier.</h2><div className="mt-8 grid gap-4 md:grid-cols-3">{principles.map(item=><div key={item.title} className={card+" p-6"}><item.icon size={23} className="text-cyan-300"/><h3 className="mt-5 font-bold">{item.title}</h3><p className="mt-3 text-sm leading-7 text-slate-400">{item.description}</p></div>)}</div></section>
      <section className="mx-auto max-w-6xl px-5 py-16"><p className="text-xs font-bold uppercase tracking-[.17em] text-cyan-300">The wider picture</p><h2 className="mt-3 text-3xl font-black">More from Tobix Technology.</h2><p className="mt-3 text-sm leading-7 text-slate-400">TobixFuoye is part of a growing set of technology projects exploring real-world problems.</p><div className="mt-8 grid gap-4 md:grid-cols-3">{projects.map(item=><div key={item.name} className={card+" flex flex-col p-6"}><p className="text-xs font-bold uppercase tracking-wide text-cyan-300">{item.category}</p><h3 className="mt-4 text-lg font-bold">{item.name}</h3><p className="mt-3 flex-1 text-sm leading-7 text-slate-400">{item.description}</p>{item.external?<a href={item.href} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-cyan-300">Explore project <ExternalLink size={15}/></a>:<Link href={item.href} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-cyan-300">Explore project <ArrowRight size={15}/></Link>}</div>)}</div></section>
      <section className="mx-auto max-w-6xl px-5 py-16"><div className="rounded-3xl border border-cyan-400/30 bg-gradient-to-br from-[#082838] to-[#081321] px-6 py-12 text-center sm:px-12"><h2 className="text-3xl font-black tracking-tight">Help shape what TobixFuoye<br className="hidden sm:block"/> becomes next.</h2><p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-300">Have a question, found an error, want to suggest a feature or contribute something useful? Your feedback helps us build better.</p><div className="mt-7 flex flex-wrap justify-center gap-3"><Link href="/contact" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-400 px-5 text-sm font-bold text-slate-950 hover:bg-cyan-300">Share feedback <ArrowRight size={15}/></Link><Link href="/contact" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 px-5 text-sm font-bold hover:bg-white/10">Contact Tobix <MessageCircle size={15}/></Link></div></div></section>
      <section className="border-t border-white/5 bg-[#091522] px-5 py-16"><div className="mx-auto max-w-6xl"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.17em] text-cyan-300">The next chapter</p><h2 className="mt-2 text-xl font-black">A better FUOYE experience, all in one place.</h2></div><span className="hidden rounded-full border border-white/10 px-3 py-2 text-xs text-slate-400 sm:block">Built around student life</span></div><div className="mt-7 grid gap-4 md:grid-cols-3"><Link href="/accommodation" className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-6"><Compass className="text-cyan-300"/><h3 className="mt-4 font-bold">Secure-requested accommodation</h3><p className="mt-2 text-sm leading-6 text-slate-400">Your money is held securely until your room has been inspected.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-cyan-300">Explore accommodation <ArrowRight size={15}/></span></Link><Link href="/admission" className="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-6"><MessageCircle className="text-emerald-300"/><h3 className="mt-4 font-bold">Join the FUOYE community</h3><p className="mt-2 text-sm leading-6 text-slate-400">Get familiar tips, JAMB updates, and campus news with fellow students.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-300">Join on WhatsApp <ArrowRight size={15}/></span></Link><Link href="/accommodation/roommate" className="rounded-2xl border border-blue-400/20 bg-blue-400/5 p-6"><Home className="text-blue-300"/><h3 className="mt-4 font-bold">Own a hostel near FUOYE?</h3><p className="mt-2 text-sm leading-6 text-slate-400">List your property and connect with students looking for a place to stay.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-blue-300">Apply as a partner <ArrowRight size={15}/></span></Link></div></div></section>
    </main>
  </>
}
