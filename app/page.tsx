import { AskYourAi } from "@/components/unibix/ask-your-ai"
import Link from "next/link"
import { UniBixInstallPrompt } from "@/components/unibix/install-prompt"
import { Button } from "@/components/ui/button"
import IkehAdBanner from "@/components/ikeh-ad-banner"
import { Reveal } from "@/components/reveal"
import {
  ArrowRight,
  Home,
  BookOpen,
  Users,
  GraduationCap,
  UserPlus,
  FileQuestion,
  LibraryBig,
  Smartphone,
} from "lucide-react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "TobixFuoye | FUOYE Courses, CBT Practice, Hostels & Admission",
  description:
    "Explore FUOYE courses, departmental curricula, CBT practice questions, past questions, study materials, cut-off marks, hostels, roommate matching and admission guides on TobixFuoye.",
  keywords: [
    "FUOYE course curriculum", "FUOYE departmental course outlines",
    "FUOYE CBT practice", "FUOYE past questions", "FUOYE study resources",
    "FUOYE course units", "FUOYE 100 level courses", "FUOYE 200 level courses",
    "FUOYE cut-off marks", "FUOYE admission guide", "FUOYE accommodation",
    "FUOYE hostels", "FUOYE roommate finder", "Federal University Oye-Ekiti",
    "TobixFuoye",
  ],
  alternates: { canonical: "https://tobixfuoye.com.ng/" },
  openGraph: {
    title: "TobixFuoye | Your Complete FUOYE Student Hub",
    description:
      "Study smarter with FUOYE course information, CBT practice, past questions and resources. Explore admission guides, accommodation and roommates in one student hub.",
    url: "https://tobixfuoye.com.ng/",
    siteName: "TobixFuoye",
    type: "website",
    images: [{ url: "/tbxfuoye.png", width: 1200, height: 630, alt: "TobixFuoye student hub" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "TobixFuoye | FUOYE Courses, CBT Practice & Student Hub",
    description: "FUOYE departmental courses, exam practice, study resources, admission support and accommodation.",
    images: ["/tbxfuoye.png"],
  },
  robots: { index: true, follow: true },
}

const fuoyeTools = [
  {
    icon: GraduationCap, label: "Department Courses & Curricula",
    desc: "Discover FUOYE departments and available course information by level and semester.",
    href: "/admission",
    color: "text-cyan-300", bg: "bg-cyan-400/8", border: "border-cyan-400/20",
  },
  {
    icon: FileQuestion, label: "CBT Exam Practice",
    desc: "Prepare with published practice questions, exam simulations and results.",
    href: "/exam-practice",
    color: "text-teal-300", bg: "bg-teal-400/8", border: "border-teal-400/20",
  },
  {
    icon: LibraryBig, label: "Study Notes & Past Questions",
    desc: "Find available lecture materials, revision resources and past-question collections.",
    href: "/study-resources",
    color: "text-sky-300", bg: "bg-sky-400/8", border: "border-sky-400/20",
  },
  {
    icon: Home, label: "Student Accommodation",
    desc: "Explore accommodation near FUOYE and view room information before deciding.",
    href: "/accommodation",
    color: "text-cyan-400", bg: "bg-cyan-400/8", border: "border-cyan-400/20",
  },
  {
    icon: GraduationCap, label: "Admission & Cut-off Marks",
    desc: "Review FUOYE programmes, admission guidance and available cut-off information.",
    href: "/admission",
    color: "text-sky-400", bg: "bg-sky-400/8", border: "border-sky-400/20",
  },
  {
    icon: UserPlus, label: "Roommate Matching",
    desc: "Connect with other students looking to share accommodation near campus.",
    href: "/accommodation/roommate",
    color: "text-violet-400", bg: "bg-violet-400/8", border: "border-violet-400/20",
  },
  {
    icon: BookOpen, label: "JAMB Admission Guide",
    desc: "Follow step-by-step guidance for your FUOYE admission journey.",
    href: "/jamb-guide",
    color: "text-teal-400", bg: "bg-teal-400/8", border: "border-teal-400/20",
  },
  {
    icon: Users, label: "Student Community",
    desc: "Explore student discussions, answers and useful campus information.",
    href: "/community",
    color: "text-sky-300", bg: "bg-sky-300/8", border: "border-sky-300/20",
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#080d17] text-white selection:bg-cyan-400 selection:text-black">

      {/* ── Hero ── */}
      <section className="relative min-h-0 flex items-center overflow-hidden px-3 pb-10 pt-24 sm:min-h-[70vh] sm:px-6 sm:pb-16 md:px-12 lg:min-h-[85vh] lg:px-24">
        {/* grid + glow */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.04)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
        <div className="home-glow absolute top-1/3 left-1/4 w-[500px] h-[500px] bg-cyan-500/6 rounded-full blur-[130px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-sky-500/6 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left — platform pitch (unchanged) */}
          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <div className="h-px w-10 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">
                The FUOYE Student Platform · by Tobix Technology
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="home-hero-enter text-3xl sm:text-4xl md:text-5xl lg:text-[3.4rem] font-bold leading-[1.1] tracking-tight text-balance">
                Your Complete{" "}
                <span className="home-gradient-text bg-clip-text text-transparent bg-gradient-to-r from-cyan-300 via-sky-300 to-teal-300">
                  FUOYE Student Hub
                </span>
              </h1>
              <p className="home-hero-enter home-hero-enter-late text-lg md:text-xl font-semibold text-white">
                Study Smarter. Prepare Better. Live Easier.
              </p>
              <p className="home-hero-enter home-hero-enter-later text-sm md:text-lg text-gray-300 leading-relaxed max-w-xl">
                Explore FUOYE departmental courses and available curricula, practise CBT exams,
                discover past questions and study resources, check admission requirements and cut-off marks,
                find accommodation and roommates, and read practical student guides.
                Everything for studying and navigating student life in one place.
              </p>
              <p className="text-xs md:text-sm text-slate-500 leading-relaxed max-w-lg">
                Course details and resources are added as they are verified. Availability varies by department and course.
              </p>
            </div>

            <div className="flex flex-wrap gap-4">
              <Button
                asChild
                size="lg"
                className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold px-5 sm:px-8 rounded-xl shadow-lg shadow-cyan-400/20 hover:shadow-cyan-400/40 transition-all duration-200 hover:-translate-y-0.5"
              >
                <Link href="/exam-practice">
                  Start CBT Practice <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/15 text-white hover:bg-white/5 rounded-xl bg-transparent transition-all duration-200 hover:-translate-y-0.5"
              >
                <Link href="/study-resources">Explore Study Resources</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-xl border-cyan-300/40 bg-transparent text-cyan-200 hover:bg-cyan-400/10">
                <Link href="#meet-unibix">Meet UniBix <Smartphone aria-hidden="true" className="ml-2 h-4 w-4" /></Link>
              </Button>
            </div>

            
          </div>

          <div className="grid gap-4">
            <section
              id="meet-unibix"
              aria-labelledby="meet-unibix-title"
              className="relative scroll-mt-32 overflow-hidden rounded-3xl border border-cyan-300/25 bg-[#0d1928] p-5 shadow-xl shadow-[#020611]/30 sm:p-7"
            >
              <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-20 h-44 w-44 rounded-full bg-cyan-400/10 blur-3xl" />
              <div className="relative">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-cyan-300 px-3 py-1 text-xs font-bold text-[#06202a]">
                    <Smartphone aria-hidden="true" className="h-3.5 w-3.5" /> Now on Android
                  </span>
                  <span className="text-xs font-semibold text-slate-300">By Tobix Tech</span>
                </div>
                <h2 id="meet-unibix-title" className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Meet <span className="text-cyan-200">UniBix</span>
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
                  UniBix is the campus app by Tobix Tech. TobixFuoye is your FUOYE student hub inside it.
                </p>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">
                  Choose FUOYE in the app to practise CBT, find study resources, join campus discussions and browse accommodation.
                  You can still use TobixFuoye in your browser.
                </p>
                <Link href="/unibix" className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-3 text-sm font-bold text-[#06202a] transition-colors hover:bg-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200 sm:w-auto">
                  Get UniBix for Android <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <a href="https://unibix.com.ng/" className="mt-2 inline-flex min-h-11 items-center rounded-xl px-2 text-sm font-semibold text-cyan-200 underline underline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200 sm:ml-3">Official UniBix website</a>
              </div>
            </section>
            <aside className="space-y-3 rounded-3xl border border-white/10 bg-[#0c1525] p-5 sm:p-6">
              <h2 className="text-lg font-bold">Start with a student guide</h2>
              <p className="text-sm leading-relaxed text-gray-300">New to FUOYE? Learn how to organize your admission documents, plan your semester and inspect accommodation before paying. Our guides are free to read without an account.</p>
              <Link href="/guides" className="inline-flex items-center gap-2 font-semibold text-cyan-300">Read student guides <ArrowRight className="h-4 w-4" /></Link>
              <p className="text-sm text-gray-400">TobixFuoye is an independent student resource, not an official university portal. Confirm deadlines, fees and admission decisions with FUOYE.</p>
            </aside>
          </div>
        </div>
      </section>

      {/* ── On the platform (your original card, restored) ── */}
      <section className="px-4 md:px-12 lg:px-24 pb-16">
        <Reveal>
          <div className="max-w-7xl mx-auto bg-[#0c1525] border border-white/8 rounded-2xl p-7 space-y-5">
            <div className="flex items-center justify-between border-b border-white/8 pb-4">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-widest">On the platform</p>
                <p className="text-white font-bold text-lg mt-1">Built for FUOYE students</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-cyan-400" />
              </div>
            </div>
            <div className="grid grid-cols-1 min-[390px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[
                { icon: GraduationCap, label: "Department Courses", desc: "Curricula & units", href: "/admission" },
                { icon: FileQuestion, label: "CBT Practice", desc: "Revise & test", href: "/exam-practice" },
                { icon: LibraryBig, label: "Study Resources", desc: "Notes & questions", href: "/study-resources" },
                { icon: Home, label: "Campus Essentials", desc: "Housing & support", href: "/accommodation" },
              ].map((s) => (
                <Link key={s.label} href={s.href} className="group home-feature-card bg-white/3 hover:bg-white/6 transition-all rounded-xl p-4 space-y-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">
                  <s.icon className="h-4 w-4 text-cyan-400" />
                  <div>
                    <p className="text-white font-semibold text-sm group-hover:text-cyan-200">{s.label}</p>
                    <p className="text-gray-500 text-xs mt-0.5">{s.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
            <div className="bg-cyan-400/5 border border-cyan-400/15 rounded-xl p-4">
              <p className="text-xs text-gray-500 mb-2">Need answers fast?</p>
              <p className="text-white text-sm font-semibold">Ask the student community</p>
              <Link href="/talk" className="text-cyan-400 text-xs mt-1 inline-flex items-center gap-1 hover:text-cyan-300">
                Ask anything <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>


      {/* ── FUOYE Student Tools (your original cards) ── */}
      <section className="py-20 px-4 md:px-12 lg:px-24 bg-[#0a1018]">
        <div className="max-w-7xl mx-auto space-y-10">
          <Reveal className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-3">
              <div className="h-px w-8 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">Built for FUOYE Students</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-pretty">
              FUOYE course guides, exam practice and student essentials
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed">
              Browse the academic tools you need throughout university: available departmental course
              information, CBT practice, study notes and past questions, plus accommodation, admissions
              and community support. New curricula and resources are added after verification.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {fuoyeTools.map((tool, i) => (
              <Reveal key={tool.label} delay={i * 60}>
                <Link
                  href={tool.href}
                  className={`group home-feature-card h-full ${tool.bg} border ${tool.border} hover:border-cyan-400/50 rounded-2xl p-5 flex flex-col gap-3 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/10`}
                >
                  <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center transition-transform group-hover:scale-110">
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
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6"><IkehAdBanner slot="home_feature_large" variant="large" target="home" /></div>


      {/* Reserved in-content advertising slot. Not shown when no eligible ad exists. */}
      <div className="mx-auto max-w-6xl px-3 pb-5 sm:px-6"><IkehAdBanner slot="home_inline" variant="banner" target="home" dismissKey="home-feature-v3" /></div>


      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-8"><AskYourAi /></div>
      <UniBixInstallPrompt />
    </div>
  )
}
