import type { Metadata } from "next"
import Script from "next/script"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, BookOpen, GraduationCap, Home, MessageSquareText, ShieldCheck, Sparkles, Code2, Github, ExternalLink, Mail } from "lucide-react"

const PAGE_URL = "https://tobixfuoye.com.ng/about"
// Same-origin image so Google's image crawler indexes it reliably.
const OG_IMAGE = "https://tobixfuoye.com.ng/tbxfuoye.png"

export const metadata: Metadata = {
  title: "About Ikeh Dominion — FUOYE Student, Full-Stack Developer & Founder of Tobix Technology",
  description:
    "Ikeh Dominion is a Software Engineering student at Federal University Oye-Ekiti (FUOYE), full-stack web developer, digital marketing expert, and founder of Tobix Technology. He builds free AI-powered tools for FUOYE students including an accommodation finder, JAMB cut-off marks database, and admission guide.",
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
    title: "About Ikeh Dominion — FUOYE Student, Developer & Founder of Tobix Technology",
    description:
      "Software Engineering student at FUOYE, full-stack developer, digital marketing expert. Founder of Tobix Technology — building free tools for Nigerian students.",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Ikeh Dominion — Tobix Technology" }],
    siteName: "Tobix Technology",
  },
  twitter: {
    card: "summary_large_image",
    title: "About Ikeh Dominion — FUOYE Student & Tobix Technology Founder",
    description: "Software Engineering student at FUOYE. Full-stack developer & digital marketing expert. Founder of Tobix Technology.",
    images: [OG_IMAGE],
  },
}

export default function AboutPage() {
  const features = [
    { title: "CBT exam practice", description: "Practice course questions, review answers, and track your revision progress.", href: "/exam-practice", icon: BookOpen },
    { title: "Accommodation", description: "Explore student accommodation and housing resources around FUOYE.", href: "/accommodation", icon: Home },
    { title: "Admission resources", description: "Find admission guidance, cut-off mark resources, and useful student information.", href: "/admission", icon: GraduationCap },
    { title: "Digital skills", description: "Explore practical learning resources and technology courses.", href: "/courses", icon: Code2 },
  ]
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

    <main className="min-h-screen bg-[#f7fafb] text-slate-900 dark:bg-[#070f19] dark:text-white">
      <section className="relative overflow-hidden bg-[#061a29] px-5 pb-20 pt-28 text-white sm:pt-36">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_10%,rgba(34,211,238,.19),transparent_55%)]" />
        <div className="relative mx-auto max-w-6xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-xs font-bold uppercase tracking-[.16em] text-cyan-200"><Sparkles size={14}/> About TobixFuoye</div>
          <h1 className="mt-7 max-w-4xl text-4xl font-extrabold tracking-tight sm:text-6xl">Student life, made <span className="text-cyan-300">simpler.</span></h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">TobixFuoye brings together practical resources for Federal University Oye-Ekiti students, from exam preparation and admission guidance to accommodation and digital skills.</p>
          <div className="mt-9 flex flex-wrap gap-3"><Link href="/exam-practice" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-300 px-5 py-3 font-bold text-slate-950 hover:bg-cyan-200">Explore CBT practice <ArrowRight size={18}/></Link><Link href="/contact" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-cyan-200/30 px-5 py-3 font-semibold text-white hover:bg-white/10">Contact us <Mail size={17}/></Link></div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-20" aria-labelledby="mission-heading">
        <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-start"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-700 dark:text-cyan-300">Our purpose</p><h2 id="mission-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Built around real student needs</h2></div><div className="space-y-4 text-base leading-8 text-slate-600 dark:text-slate-300"><p>Finding reliable information about university life should not mean searching through scattered messages and outdated links. We are building one clear place to discover helpful resources and prepare for the next step.</p><p>Exam practice, student support and community feedback shape what we improve next. Course questions and historical papers are identified by source and reviewed as the library grows.</p></div></div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2">{features.map(feature=><Link key={feature.title} href={feature.href} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-cyan-400 hover:shadow-lg dark:border-slate-800 dark:bg-[#0d2030]"><feature.icon className="h-9 w-9 text-cyan-700 dark:text-cyan-300"/><h3 className="mt-5 text-xl font-bold">{feature.title}</h3><p className="mt-2 leading-7 text-slate-600 dark:text-slate-300">{feature.description}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-cyan-700 dark:text-cyan-300">Explore <ArrowRight size={16} className="transition group-hover:translate-x-1"/></span></Link>)}</div>
      </section>
      <section className="border-y border-slate-200 bg-white px-5 py-20 dark:border-slate-800 dark:bg-[#0a1826]"><div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[300px_1fr] lg:items-center"><div className="overflow-hidden rounded-3xl border border-cyan-200/30 bg-slate-900"><Image src="/ikeh-dominion.jpg" alt="Ikeh Dominion, founder of Tobix Technology" width={1200} height={1500} sizes="(max-width:1024px) 80vw,300px" className="h-auto w-full object-cover"/></div><div><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-700 dark:text-cyan-300">Meet the founder</p><h2 className="mt-3 text-3xl font-bold">Ikeh Dominion</h2><p className="mt-2 font-semibold text-slate-500 dark:text-slate-400">Software Engineering student at FUOYE · Founder of Tobix Technology</p><p className="mt-6 max-w-2xl leading-8 text-slate-600 dark:text-slate-300">I build web applications and student-focused digital tools. TobixFuoye is one part of that work: a practical platform designed to make studying and navigating campus life easier.</p><div className="mt-7 flex flex-wrap gap-3"><a href="https://github.com/TobixTech" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 font-semibold hover:border-cyan-500 dark:border-slate-700"><Github size={17}/> GitHub <ExternalLink size={14}/></a><Link href="/projects" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 font-semibold hover:border-cyan-500 dark:border-slate-700">Projects <ArrowRight size={16}/></Link></div></div></div></section>
      <section className="mx-auto max-w-6xl px-5 py-20"><div className="rounded-3xl border border-cyan-300/20 bg-[#071e2c] p-8 text-white sm:p-12"><div className="flex items-center gap-3 text-cyan-300"><MessageSquareText size={24}/><span className="text-xs font-bold uppercase tracking-[.2em]">Help us improve</span></div><h2 className="mt-4 text-3xl font-bold">Your feedback belongs in the build.</h2><p className="mt-4 max-w-2xl leading-8 text-slate-300">Found a problem? Have an idea, contribution or review? Send it through our existing feedback and contact system. We use these reports to guide improvements.</p><div className="mt-7 flex flex-wrap gap-3"><Link href="/contact" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-300 px-5 font-bold text-slate-950 hover:bg-cyan-200">Send feedback <ArrowRight size={17}/></Link><Link href="/privacy" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-cyan-300/30 px-5 font-semibold text-white hover:bg-white/10"><ShieldCheck size={17}/> Privacy</Link></div></div></section>
    </main>
  </>
}
