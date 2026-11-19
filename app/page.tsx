import Link from "next/link"
import { Button } from "@/components/ui/button"
import IkehAdBanner from "@/components/ikeh-ad-banner"
import { ChatDemo } from "@/components/chat-demo"
import { Reveal } from "@/components/reveal"
import {
  ArrowRight,
  Home,
  BookOpen,
  Users,
  GraduationCap,
  Briefcase,
  MapPin,
  MessageCircle,
  HelpCircle,
  UserPlus,
  ShieldCheck,
} from "lucide-react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Tobix Technology | FUOYE Accommodation, Cut-off Marks, JAMB Guide & Student Tools",
  description:
    "The all-in-one platform for Federal University Oye-Ekiti (FUOYE) students. Find verified accommodation and negotiate with TobixAI, check JAMB and Post-UTME cut-off marks, follow the admission guide, match with roommates, and learn web development & digital marketing — all in one place.",
  keywords: [
    "FUOYE accommodation finder",
    "FUOYE hostels",
    "FUOYE cut-off marks",
    "FUOYE Post-UTME",
    "JAMB guide FUOYE",
    "FUOYE roommate finder",
    "Federal University Oye-Ekiti",
    "Tobix Technology",
    "web development courses Nigeria",
    "digital marketing courses Nigeria",
    "Ikeh Dominion",
  ],
  openGraph: {
    title: "Tobix Technology | Everything FUOYE Students Need in One Platform",
    description:
      "Verified accommodation with AI price negotiation, cut-off marks, JAMB admission guide, roommate matching, a student community, and skill courses — built for FUOYE students.",
    url: "https://tobixfuoye.com.ng",
    siteName: "Tobix Technology",
    type: "website",
  },
  robots: { index: true, follow: true },
}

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
    desc: "JAMB and Post-UTME cut-off marks for every FUOYE faculty and department.",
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
    icon: UserPlus,
    label: "Find a Roommate",
    desc: "Match with compatible FUOYE students to share accommodation and split costs.",
    href: "/accommodation/roommate",
    color: "text-violet-400",
    bg: "bg-violet-400/8",
    border: "border-violet-400/20",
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

// NEW (optional section, delete the block marked NEW below if you don't want it)
const steps = [
  ["01", "Browse & chat", "Find a verified room and negotiate the price with TobixAI."],
  ["02", "Pay into escrow", "Your money is held safely, not handed to an agent."],
  ["03", "Room inspection", "You or Tobix staff inspect the room before anything is released."],
  ["04", "Payment released", "Everything checks out? Funds go to the lister."],
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#080d17] text-white selection:bg-cyan-400 selection:text-black">

      {/* ── Hero ── */}
      <section className="relative min-h-0 flex items-center overflow-hidden px-3 pb-10 pt-24 sm:min-h-[70vh] sm:px-6 sm:pb-16 md:px-12 lg:min-h-[85vh] lg:px-24">
        {/* grid + glow */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.04)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-[500px] h-[500px] bg-cyan-500/6 rounded-full blur-[130px] animate-pulse pointer-events-none" />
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
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[3.4rem] font-bold leading-[1.1] tracking-tight text-balance">
                Everything you need to{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-sky-400">
                  start and survive school
                </span>{" "}
                at FUOYE
              </h1>
              <p className="text-base md:text-lg text-gray-400 leading-relaxed max-w-xl">
                Find verified accommodation and negotiate the price with TobixAI, check cut-off marks,
                follow the JAMB admission guide, match with a roommate, and pick up real digital skills —
                all in one trusted platform built for Federal University Oye-Ekiti students.
              </p>
              <p className="text-sm text-gray-500 leading-relaxed max-w-lg">
                Payments stay protected in escrow until you or the Tobix staff inspect your room, so you never get scammed
                searching for a place to stay.
              </p>
            </div>

            <div className="flex flex-wrap gap-4">
              <Button
                asChild
                size="lg"
                className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold px-5 sm:px-8 rounded-xl shadow-lg shadow-cyan-400/20 hover:shadow-cyan-400/40 transition-all duration-200 hover:-translate-y-0.5"
              >
                <Link href="/accommodation">
                  Find Accommodation <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/15 text-white hover:bg-white/5 rounded-xl bg-transparent transition-all duration-200 hover:-translate-y-0.5"
              >
                <Link href="/admission">Check Cut-off Marks</Link>
              </Button>
            </div>

            {/* Trust signals (unchanged) */}
            <div className="flex items-center gap-3 flex-wrap pt-2">
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                <span>Verified rooms near campus</span>
              </div>
              <span className="text-white/20">·</span>
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <MessageCircle className="h-3.5 w-3.5 text-cyan-400" />
                <span>TobixAI negotiates for you</span>
              </div>
              <span className="text-white/20">·</span>
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <Briefcase className="h-3.5 w-3.5 text-cyan-400" />
                <span>Escrow-protected payments</span>
              </div>
            </div>
          </div>

          {/* Right — live chat demo (kept) */}
          <ChatDemo />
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
                { icon: Home, label: "Accommodation", desc: "Verified rooms" },
                { icon: GraduationCap, label: "Admission", desc: "Cut-offs & JAMB" },
                { icon: UserPlus, label: "Roommates", desc: "Find a match" },
                { icon: BookOpen, label: "Skill Courses", desc: "Web & ads" },
              ].map((s) => (
                <div key={s.label} className="bg-white/3 hover:bg-white/6 transition-colors rounded-xl p-4 space-y-2">
                  <s.icon className="h-4 w-4 text-cyan-400" />
                  <div>
                    <p className="text-white font-semibold text-sm">{s.label}</p>
                    <p className="text-gray-500 text-xs mt-0.5">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-cyan-400/5 border border-cyan-400/15 rounded-xl p-4">
              <p className="text-xs text-gray-500 mb-2">Need answers fast?</p>
              <p className="text-white text-sm font-semibold">Talk to Tobix — a real FUOYE student</p>
              <Link href="/talk" className="text-cyan-400 text-xs mt-1 inline-flex items-center gap-1 hover:text-cyan-300">
                Ask anything <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── Skills (your original badges) ── */}
      <section className="py-12 px-4 md:px-12 lg:px-24 border-y border-white/5">
        <div className="max-w-7xl mx-auto">
          <p className="text-xs text-gray-600 uppercase tracking-widest mb-5">Skills & Stack</p>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <span
                key={s}
                className="bg-white/4 border border-white/8 text-gray-300 text-xs px-3.5 py-1.5 rounded-full hover:border-cyan-400/30 hover:text-cyan-400 transition-colors"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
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
              I&apos;m a student at FUOYE — so I built tools to help
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed">
              As a Software Engineering student at Federal University Oye-Ekiti, I know first-hand how
              hard it is to find accommodation, understand admission requirements, and navigate campus life.
              I built these resources so the next student has it easier.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {fuoyeTools.map((tool, i) => (
              <Reveal key={tool.label} delay={i * 60}>
                <Link
                  href={tool.href}
                  className={`group h-full ${tool.bg} border ${tool.border} hover:border-cyan-400/50 rounded-2xl p-5 flex flex-col gap-3 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-cyan-500/10`}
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

      {/* ── NEW (optional): how escrow works. Delete this whole section if you don't want it ── */}
      <section className="py-20 px-4 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto space-y-10">
          <Reveal className="max-w-2xl space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-px w-8 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" /> How escrow protects you
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-pretty">Your money moves only when you&apos;re happy</h2>
          </Reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map(([n, title, d], i) => (
              <Reveal key={n} delay={i * 80}>
                <div className="h-full bg-[#0c1525] border border-white/8 rounded-2xl p-5 space-y-2">
                  <p className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-sky-400">{n}</p>
                  <p className="font-semibold text-white text-sm">{title}</p>
                  <p className="text-gray-500 text-xs leading-relaxed">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Reserved in-content advertising slot. Not shown when no eligible ad exists. */}
      <div className="mx-auto max-w-6xl px-3 pb-5 sm:px-6"><IkehAdBanner slot="home_inline" variant="banner" target="home" dismissKey="home-feature-v3" /></div>

      {/* ── In-App Ad — Courses (unchanged) ── */}
      <IkehAdBanner variant="floating" target="home" adIndex={0} dismissKey="home-floating-ad" />

    </div>
  )
}
