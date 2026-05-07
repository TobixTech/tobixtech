import Link from "next/link"
import { Button } from "@/components/ui/button"
import IkehAdBanner from "@/components/ikeh-ad-banner"
import { ScreeningCalculatorButton } from "@/components/screening-calculator"
import {
  ArrowRight,
  Home,
  BookOpen,
  Users,
  GraduationCap,
  Code2,
  Briefcase,
  ExternalLink,
  MapPin,
  MessageCircle,
  HelpCircle,
} from "lucide-react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Ikeh Dominion | Full-Stack Developer & Founder of Tobix Technology",
  description:
    "Ikeh Dominion is a Full-Stack Developer, Digital Marketing Expert, and Software Engineering student at Federal University Oye-Ekiti (FUOYE). Founder of Tobix Technology — building web apps, teaching digital skills, and creating tools that help FUOYE students thrive.",
  keywords: [
    "Ikeh Dominion",
    "Tobix Technology",
    "Full-Stack Developer Nigeria",
    "Software Engineering FUOYE",
    "FUOYE student developer",
    "web development courses Nigeria",
    "FUOYE accommodation finder",
    "digital marketing expert Nigeria",
    "React Next.js developer",
    "FrixTalk",
    "moBix TV",
  ],
  openGraph: {
    title: "Ikeh Dominion | Full-Stack Developer & Founder of Tobix Technology",
    description:
      "Software Engineering student at FUOYE. Building Tobix Tech, FrixTalk, moBix TV, and tools that help students navigate university life.",
    url: "https://tobixtech.name.ng",
    siteName: "Ikeh Dominion — Tobix Technology",
    type: "website",
  },
  robots: { index: true, follow: true },
}

const projects = [
  {
    name: "FrixTalk",
    desc: "Mental wellness communication platform — pour your heart out, feel lighter.",
    url: "https://frixtalk.space",
    tag: "Live",
    color: "text-cyan-400",
    border: "border-cyan-400/20",
    bg: "bg-cyan-400/5",
  },
  {
    name: "moBix TV",
    desc: "Premium streaming entertainment platform for African audiences.",
    url: "https://mobixtv.online",
    tag: "Live",
    color: "text-sky-400",
    border: "border-sky-400/20",
    bg: "bg-sky-400/5",
  },
  {
    name: "FUOYE Student Hub",
    desc: "Accommodation finder, cut-off marks, JAMB guide and campus resources for FUOYE students.",
    url: "/admission",
    tag: "Ongoing",
    color: "text-teal-400",
    border: "border-teal-400/20",
    bg: "bg-teal-400/5",
    internal: true,
  },
]

const fuoyeTools = [
  {
    icon: Home,
    label: "Accommodation Finder",
    desc: "Browse verified rooms near FUOYE campus and negotiate prices with TobixAI.",
    href: "/accommodation",
    color: "text-cyan-400",
    bg: "bg-cyan-400/8",
    border: "border-cyan-400/20",
  },
  {
    icon: GraduationCap,
    label: "Cut-off Marks & Courses",
    // FUOYE doesn't run a Post-UTME exam — they use a screening
    // formula (UTME + O'Level + sittings = 100). Wording fixed to
    // match how the school actually operates so we stop misleading
    // aspirants who land on the homepage.
    desc: "JAMB cut-offs and screening points for every FUOYE faculty and department.",
    href: "/admission",
    color: "text-sky-400",
    bg: "bg-sky-400/8",
    border: "border-sky-400/20",
  },
  {
    icon: BookOpen,
    label: "JAMB Guide",
    desc: "Step-by-step admission guide for students targeting FUOYE.",
    href: "/jamb-guide",
    color: "text-teal-400",
    bg: "bg-teal-400/8",
    border: "border-teal-400/20",
  },
  {
    icon: Users,
    label: "Student Community",
    desc: "Connect with FUOYE students — WhatsApp groups, tips, and campus life.",
    href: "/community",
    color: "text-sky-300",
    bg: "bg-sky-300/8",
    border: "border-sky-300/20",
  },
  {
    icon: MessageCircle,
    label: "Talk to Tobix",
    desc: "Ask Tobix anything — JAMB scores, courses, accommodation, FUOYE life. Real answers from a current FUOYE student.",
    href: "/talk",
    color: "text-cyan-300",
    bg: "bg-cyan-300/8",
    border: "border-cyan-300/20",
  },
  {
    icon: HelpCircle,
    label: "Frequently Asked Questions",
    desc: "Quick answers to the questions every incoming FUOYE student asks — cut-offs, accommodation, fees, and more.",
    href: "/faq",
    color: "text-teal-300",
    bg: "bg-teal-300/8",
    border: "border-teal-300/20",
  },
]

const skills = [
  "React & Next.js", "TypeScript", "Node.js", "Supabase",
  "Google Ads", "Meta Ads", "TikTok Ads", "Pinterest Ads",
  "Snapchat Ads", "UI/UX Design", "SEO", "AI Integration",
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#080d17] text-white">

      {/* ── Hero ── */}
      <section className="relative min-h-[90vh] flex items-center pt-24 pb-16 px-4 md:px-12 lg:px-24 overflow-hidden">
        {/* grid + glow */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.04)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-[500px] h-[500px] bg-cyan-500/6 rounded-full blur-[130px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-sky-500/6 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left — identity */}
          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <div className="h-px w-10 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">
                Full-Stack Developer · FUOYE Software Engineering Student
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl md:text-5xl lg:text-[3.4rem] font-bold leading-[1.1] tracking-tight text-pretty">
                Hi, I&apos;m{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-sky-400">
                  Ikeh Dominion
                </span>
              </h1>
              <p className="text-base md:text-lg text-gray-400 leading-relaxed max-w-xl">
                I build fast, real-world web applications and teach digital marketing. Founder of{" "}
                <span className="text-cyan-400 font-semibold">Tobix Technology</span> — and a Software
                Engineering student at{" "}
                <span className="text-cyan-400 font-semibold">Federal University Oye-Ekiti (FUOYE)</span>.
              </p>
              <p className="text-sm text-gray-500 leading-relaxed max-w-lg">
                Because I study at FUOYE, I built tools that make life easier for incoming and current
                students — from finding accommodation to navigating JAMB admission. Get familiar with what
                I&apos;m building.
              </p>
            </div>

            <div className="flex flex-wrap gap-4">
              <Button
                asChild
                size="lg"
                className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold px-8 rounded-xl shadow-lg shadow-cyan-400/20 transition-all duration-200 hover:-translate-y-0.5"
              >
                <Link href="/courses">
                  Explore Courses <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/15 text-white hover:bg-white/5 rounded-xl bg-transparent transition-all duration-200 hover:-translate-y-0.5"
              >
                <Link href="/about">About Me</Link>
              </Button>
            </div>

            {/* Tags */}
            <div className="flex items-center gap-3 flex-wrap pt-2">
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                <span>Oye-Ekiti, Nigeria</span>
              </div>
              <span className="text-white/20">·</span>
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <Code2 className="h-3.5 w-3.5 text-cyan-400" />
                <span>Software Engineering, FUOYE</span>
              </div>
              <span className="text-white/20">·</span>
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <Briefcase className="h-3.5 w-3.5 text-cyan-400" />
                <span>Founder, Tobix Tech</span>
              </div>
            </div>
          </div>

          {/* Right — stats card */}
          <div className="hidden lg:block">
            <div className="bg-[#0c1525] border border-white/8 rounded-2xl p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-white/8 pb-4">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-widest">Building</p>
                  <p className="text-white font-bold text-lg mt-1">Tobix Technology</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                  <Code2 className="h-5 w-5 text-cyan-400" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Projects Live", value: "3+" },
                  { label: "Courses Offered", value: "6+" },
                  { label: "Skills", value: "12+" },
                  { label: "University", value: "FUOYE" },
                ].map((s) => (
                  <div key={s.label} className="bg-white/3 rounded-xl p-4">
                    <p className="text-cyan-400 font-bold text-xl">{s.value}</p>
                    <p className="text-gray-500 text-xs mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
              <div className="bg-cyan-400/5 border border-cyan-400/15 rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-2">Currently studying</p>
                <p className="text-white text-sm font-semibold">B.Sc. Software Engineering</p>
                <p className="text-cyan-400 text-xs mt-0.5">Faculty of Computing — FUOYE</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Skills ── */}
      <section className="py-12 px-4 md:px-12 lg:px-24 border-y border-white/5">
        <div className="max-w-7xl mx-auto">
          <p className="text-xs text-gray-600 uppercase tracking-widest mb-5">Skills & Stack</p>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <span
                key={s}
                className="bg-white/4 border border-white/8 text-gray-300 text-xs px-3 py-1.5 rounded-full hover:border-cyan-400/30 hover:text-cyan-400 transition-colors"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Projects ── */}
      <section className="py-20 px-4 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="h-px w-8 bg-cyan-400" />
                <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">What I&apos;ve Built</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold">Projects</h2>
            </div>
            <Link
              href="/projects"
              className="text-cyan-400 text-xs font-medium hover:text-cyan-300 flex items-center gap-1 shrink-0"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {projects.map((p) => (
              <div
                key={p.name}
                className={`${p.bg} border ${p.border} rounded-2xl p-6 flex flex-col gap-4 hover:scale-[1.01] transition-transform duration-200`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-base font-bold ${p.color}`}>{p.name}</span>
                  <span className="text-xs bg-white/5 border border-white/10 text-gray-400 px-2 py-0.5 rounded-full">
                    {p.tag}
                  </span>
                </div>
                <p className="text-gray-400 text-sm leading-relaxed flex-1">{p.desc}</p>
                {p.internal ? (
                  <Link
                    href={p.url}
                    className={`flex items-center gap-1.5 text-xs font-semibold ${p.color} hover:underline`}
                  >
                    Visit <ArrowRight className="h-3 w-3" />
                  </Link>
                ) : (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center gap-1.5 text-xs font-semibold ${p.color} hover:underline`}
                  >
                    Visit <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FUOYE Student Tools ── */}
      <section className="py-20 px-4 md:px-12 lg:px-24 bg-[#0a1018]">
        <div className="max-w-7xl mx-auto space-y-10">
          {/* Prominent calculator CTA banner — placed at the top of the
              FUOYE tools section because aspirants browsing this page
              are almost always trying to figure out whether their JAMB
              score gets them into FUOYE. One tap and they get an
              answer with personalised advice, without ever leaving
              the homepage. The banner uses the section's existing
              cyan/sky palette and a flexbox split so the headline
              breathes on desktop while stacking cleanly on mobile. */}
          <div className="rounded-2xl border border-cyan-400/25 bg-gradient-to-br from-cyan-400/[0.07] via-cyan-400/[0.03] to-transparent p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
            <div className="flex-1 min-w-0 space-y-2">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-widest uppercase text-cyan-300 bg-cyan-400/10 border border-cyan-400/20 rounded-full px-3 py-1">
                New · Built for 2026/2027
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-white text-pretty">
                Will your score get you into FUOYE?
              </h3>
              <p className="text-sm text-gray-400 leading-relaxed max-w-xl">
                Enter your UTME, O&apos;Level grades and sittings — pick a target department from the live FUOYE
                database — and get personalised advice from Tobix on your real chance of admission.
              </p>
            </div>
            <div className="shrink-0">
              <ScreeningCalculatorButton
                size="lg"
                label="Calculate Your Screening Points"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#080d17] shadow-lg shadow-cyan-400/20 transition-all hover:-translate-y-0.5"
              />
            </div>
          </div>

          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-3">
              <div className="h-px w-8 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">Built for FUOYE Students</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-pretty">
              I&apos;m a student at FUOYE — so I built tools to help
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed">
              As a Software Engineering student at Federal University Oye-Ekiti, I know first-hand how
              hard it is to find accommodation, understand admission requirements, and navigate campus life.
              I built these resources so the next student has it easier.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {fuoyeTools.map((tool) => (
              <Link
                key={tool.label}
                href={tool.href}
                className={`group ${tool.bg} border ${tool.border} hover:border-opacity-60 rounded-2xl p-5 flex flex-col gap-3 transition-all duration-200 hover:-translate-y-0.5`}
              >
                <div className={`w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center`}>
                  <tool.icon className={`h-4 w-4 ${tool.color}`} />
                </div>
                <div className="space-y-1.5">
                  <p className="font-semibold text-white text-sm">{tool.label}</p>
                  <p className="text-gray-500 text-xs leading-relaxed">{tool.desc}</p>
                </div>
                <div className={`flex items-center gap-1 text-xs font-medium ${tool.color} mt-auto`}>
                  Explore <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── In-App Ad — Courses ── */}
      <IkehAdBanner variant="floating" adIndex={0} dismissKey="home-floating-ad" />

      {/* ── Get Familiar with Tobix Tech ── */}
      <section className="py-20 px-4 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto">
          <div className="bg-gradient-to-br from-cyan-950/40 to-sky-950/20 border border-cyan-400/15 rounded-2xl p-10 md:p-14 text-center space-y-6">
            <div className="inline-flex items-center gap-2 bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 text-xs font-semibold px-3 py-1.5 rounded-full">
              Get Familiar with Tobix Tech
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-pretty max-w-xl mx-auto">
              Learn to build real things and run profitable ad campaigns
            </h2>
            <p className="text-gray-400 text-sm max-w-lg mx-auto leading-relaxed">
              Tobix Tech offers hands-on courses in web development and digital advertising. Whether
              you&apos;re a student or professional, these skills will set you apart.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Button
                asChild
                size="lg"
                className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold px-8 rounded-xl"
              >
                <Link href="/courses">Browse Courses</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/15 text-white hover:bg-white/5 bg-transparent rounded-xl"
              >
                <Link href="/contact">Get in Touch</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

    </div>
  )
}
