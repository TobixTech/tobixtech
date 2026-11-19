import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight, BookOpen, BrainCircuit, Building2, CheckCircle2,
  Code2, ExternalLink, GraduationCap, HeartHandshake, Home,
  Layers3, MapPin, MessageCircle, ShieldCheck, Sparkles, Users,
} from "lucide-react"

const BASE = "https://tobixfuoye.com.ng"
const features = [
  { step: "01", icon: GraduationCap, title: "Find your direction", description: "Explore admission guidance, departmental information, cut-off marks and courses.", href: "/admission", action: "Explore admission" },
  { step: "02", icon: Home, title: "Find a place to belong", description: "Discover accommodation options, request a room and connect with potential roommates.", href: "/accommodation", action: "Find accommodation" },
  { step: "03", icon: BookOpen, title: "Study with more confidence", description: "Use study resources and exam practice to prepare for the courses you're taking.", href: "/exam-practice", action: "Practice for exams" },
  { step: "04", icon: BrainCircuit, title: "Build beyond the classroom", description: "Explore digital skills, student tools and guidance for life after admission.", href: "/courses", action: "Explore skills" },
]
const principles = [
  { icon: Users, title: "Student perspective", description: "Built from a real student's experience, with students' everyday questions at the center." },
  { icon: ShieldCheck, title: "Clarity before claims", description: "We aim to distinguish official information, community guidance and listings so you can verify what matters." },
  { icon: HeartHandshake, title: "Useful over complicated", description: "Shorter paths, simpler explanations and practical tools that help students move forward." },
]
const projects = [
  { name: "TobixFuoye", label: "Student platform", detail: "Admission, accommodation, roommate discovery, study support and useful campus tools.", href: "/", external: false },
  { name: "FrixTalk", label: "Wellness technology", detail: "An anonymous space to share feelings and find support.", href: "https://frixtalk.space", external: true },
  { name: "moBix TV", label: "Entertainment technology", detail: "A movie and streaming experience built as part of the Tobix Technology portfolio.", href: "https://mobixtv.online", external: true },
]
const card = "rounded-3xl border border-slate-200/80 bg-white/85 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-lg hover:shadow-cyan-950/5 dark:border-white/10 dark:bg-white/[0.045] dark:hover:border-cyan-400/30"

export const metadata: Metadata = {
  title: "About TobixFuoye | Built by a FUOYE Student for Students",
  description: "Discover the story behind TobixFuoye, a student-focused platform by Tobix Technology and Ikeh Dominion. Explore FUOYE admission help, accommodation, exam practice, study resources and digital skills.",
  alternates: { canonical: `${BASE}/about` },
  openGraph: {
    title: "About TobixFuoye | Built by a Student, for Students",
    description: "Meet the founder and explore the mission behind TobixFuoye: helping students navigate admission, accommodation, studying and skills.",
    url: `${BASE}/about`,
    siteName: "TobixFuoye",
    type: "website",
    images: [{ url: `${BASE}/tbxfuoye.png`, alt: "TobixFuoye student platform" }],
  },
  twitter: { card: "summary_large_image" },
}

export default function AboutPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About TobixFuoye",
    url: `${BASE}/about`,
    description: "The story, student journey and mission of TobixFuoye.",
    mainEntity: {
      "@type": "Organization",
      name: "TobixFuoye",
      url: BASE,
      parentOrganization: { "@type": "Organization", name: "Tobix Technology" },
      founder: { "@type": "Person", name: "Ikeh Dominion" },
    },
  }

  return (
    <main className="relative isolate overflow-hidden bg-slate-50 text-slate-950 dark:bg-[#070d17] dark:text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] bg-[radial-gradient(ellipse_at_80%_5%,rgba(6,182,212,.19),transparent_45%),radial-gradient(ellipse_at_5%_35%,rgba(56,189,248,.1),transparent_45%)]" />
      <div className="mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-8 md:pt-24 lg:px-12">
        <section className="grid items-center gap-12 lg:grid-cols-[1.15fr_.85fr] lg:gap-16" aria-labelledby="about-heading">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-400/10 px-4 py-2 text-xs font-bold tracking-[.16em] text-cyan-700 uppercase dark:text-cyan-300">
              <Sparkles className="h-4 w-4" /> The story behind TobixFuoye
            </span>
            <h1 id="about-heading" className="mt-7 max-w-3xl text-5xl font-black leading-[1.08] tracking-tight sm:text-6xl xl:text-7xl">
              Built by a student.<span className="block bg-gradient-to-r from-cyan-500 to-blue-600 bg-clip-text text-transparent dark:from-cyan-300 dark:to-blue-400">Built for students.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">
              Starting university should feel exciting, not confusing. TobixFuoye brings practical FUOYE guidance, accommodation discovery, study support and opportunities to build digital skills into one place.
            </p>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-500 dark:text-slate-400">
              From preparing for admission to finding your feet on campus and moving toward graduation, we're building tools for the whole student journey.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/admission" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500">Explore the platform <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/contact" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-300 px-6 py-3 font-semibold transition hover:border-cyan-500 hover:text-cyan-600 dark:border-white/20 dark:hover:text-cyan-300">Contact us <MessageCircle className="h-4 w-4" /></Link>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-cyan-500" /> FUOYE, Nigeria</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-cyan-500" /> A Tobix Technology project</span>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-cyan-400/10 blur-3xl" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-4 shadow-2xl shadow-cyan-950/10 dark:border-white/10 dark:bg-[#101a29]">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-white/10">
                <span className="flex items-center gap-2 text-sm font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-400/15 text-cyan-500"><Layers3 className="h-5 w-5" /></span>TobixFuoye journey</span>
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">Growing with students</span>
              </div>
              <div className="mt-5 space-y-3">
                {[
                  { icon: GraduationCap, title: "Admission", detail: "Know your next step" },
                  { icon: Building2, title: "Accommodation", detail: "Find your place" },
                  { icon: BookOpen, title: "Study & exams", detail: "Prepare with purpose" },
                  { icon: Code2, title: "Skills & growth", detail: "Build what's next" },
                ].map(({ icon: Icon, title, detail }, i) => (
                  <div key={title} className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 transition-colors hover:border-cyan-400/50 dark:border-white/10 dark:bg-white/5">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cyan-400/10 text-cyan-600 dark:text-cyan-300"><Icon className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1"><p className="font-semibold">{title}</p><p className="text-sm text-slate-500 dark:text-slate-400">{detail}</p></div>
                    <span className="text-xs font-bold text-slate-400">0{i + 1}</span>
                  </div>
                ))}
              </div>
              <p className="mt-5 rounded-xl bg-cyan-500/10 px-4 py-3 text-sm leading-6 text-cyan-800 dark:text-cyan-200">One student journey. More useful tools at every stage.</p>
            </div>
          </div>
        </section>

        <section className="mt-28 md:mt-36" aria-labelledby="journey-heading">
          <div className="mb-9 max-w-3xl">
            <p className="text-sm font-bold uppercase tracking-[.2em] text-cyan-600 dark:text-cyan-300">Your journey, made simpler</p>
            <h2 id="journey-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">From your first questions to your next big step.</h2>
            <p className="mt-4 text-slate-600 dark:text-slate-400">There is no single path through university. These are the moments we're focused on making easier.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {features.map(({ step, icon: Icon, title, description, href, action }) => (
              <article key={step} className={card}>
                <div className="flex items-start justify-between"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-300"><Icon className="h-6 w-6" /></span><span className="text-sm font-bold tracking-wider text-slate-400">{step}</span></div>
                <h3 className="mt-6 text-xl font-bold">{title}</h3>
                <p className="mt-3 max-w-md leading-7 text-slate-600 dark:text-slate-400">{description}</p>
                <Link href={href} className="mt-6 inline-flex items-center gap-2 font-semibold text-cyan-700 underline-offset-4 hover:underline dark:text-cyan-300">{action}<ArrowRight className="h-4 w-4" /></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-28 grid items-center gap-10 md:mt-36 lg:grid-cols-[.72fr_1.28fr]" aria-labelledby="founder-heading">
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-3 rounded-[2.2rem] bg-gradient-to-br from-cyan-500/25 to-blue-500/10 blur-xl" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-slate-200 dark:bg-slate-900">
              <Image src="/ikeh-dominion.jpg" alt="Ikeh Dominion, founder of Tobix Technology and FUOYE Software Engineering student" width={1200} height={1500} sizes="(max-width: 1024px) 90vw, 380px" className="h-auto w-full object-cover" />
            </div>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-[.2em] text-cyan-600 dark:text-cyan-300">Meet the builder</p>
            <h2 id="founder-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">Hi, I'm Ikeh Dominion.</h2>
            <p className="mt-5 text-lg leading-8 text-slate-600 dark:text-slate-300">I'm a Software Engineering student at Federal University Oye-Ekiti and the founder of Tobix Technology.</p>
            <p className="mt-4 leading-8 text-slate-600 dark:text-slate-400">I know what it's like to search for reliable school information, understand admission processes and find accommodation while managing academics. TobixFuoye grew from a simple idea: make the information and tools students need easier to find and use.</p>
            <p className="mt-4 leading-8 text-slate-600 dark:text-slate-400">I also build software products beyond campus. My work focuses on useful web experiences, AI integration and solving problems through technology. This platform is a continuing project, shaped by feedback from the students who use it.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="https://github.com/TobixTech" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-semibold transition hover:border-cyan-500 dark:border-white/20">GitHub <ExternalLink className="h-4 w-4" /></a>
              <Link href="/contact" className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400">Get in touch <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </section>

        <section className="mt-28 md:mt-36" aria-labelledby="principles-heading">
          <p className="text-sm font-bold uppercase tracking-[.2em] text-cyan-600 dark:text-cyan-300">What guides us</p>
          <h2 id="principles-heading" className="mt-3 text-3xl font-bold sm:text-4xl">Technology should make student life easier.</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {principles.map(({ icon: Icon, title, description }) => (
              <article key={title} className={card}><Icon className="h-7 w-7 text-cyan-600 dark:text-cyan-300" /><h3 className="mt-5 text-xl font-bold">{title}</h3><p className="mt-3 leading-7 text-slate-600 dark:text-slate-400">{description}</p></article>
            ))}
          </div>
        </section>

        <section className="mt-28 md:mt-36" aria-labelledby="projects-heading">
          <div className="mb-8 max-w-3xl"><p className="text-sm font-bold uppercase tracking-[.2em] text-cyan-600 dark:text-cyan-300">The wider picture</p><h2 id="projects-heading" className="mt-3 text-3xl font-bold sm:text-4xl">More from Tobix Technology.</h2><p className="mt-3 text-slate-600 dark:text-slate-400">TobixFuoye is part of a growing set of technology projects exploring real-world problems.</p></div>
          <div className="grid gap-5 md:grid-cols-3">
            {projects.map((project) => (
              <article key={project.name} className={card}>
                <p className="text-xs font-bold uppercase tracking-widest text-cyan-600 dark:text-cyan-300">{project.label}</p>
                <h3 className="mt-4 text-2xl font-bold">{project.name}</h3>
                <p className="mt-3 min-h-20 leading-7 text-slate-600 dark:text-slate-400">{project.detail}</p>
                {project.external ? <a href={project.href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 font-semibold text-cyan-700 hover:underline dark:text-cyan-300">Explore project <ExternalLink className="h-4 w-4" /></a> : <Link href={project.href} className="mt-5 inline-flex items-center gap-2 font-semibold text-cyan-700 hover:underline dark:text-cyan-300">Explore project <ArrowRight className="h-4 w-4" /></Link>}
              </article>
            ))}
          </div>
        </section>

        <section className="mt-28 rounded-[2rem] border border-cyan-500/25 bg-gradient-to-br from-cyan-500/10 via-blue-500/5 to-transparent px-6 py-12 text-center sm:px-12 md:mt-36 md:py-16" aria-labelledby="help-heading">
          <h2 id="help-heading" className="mx-auto max-w-3xl text-3xl font-black tracking-tight sm:text-5xl">Help shape what TobixFuoye becomes next.</h2>
          <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-600 dark:text-slate-300">Have a question, found an error, want to suggest a feature or contribute something useful? Your feedback helps us build better.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/review-support" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 font-semibold text-slate-950 hover:bg-cyan-400">Share feedback <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/contact" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-300 px-6 py-3 font-semibold hover:border-cyan-500 dark:border-white/20">Contact Tobix <MessageCircle className="h-4 w-4" /></Link>
          </div>
        </section>
      </div>
    </main>
  )
}
