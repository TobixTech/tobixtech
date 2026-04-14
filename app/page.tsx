import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  ArrowRight,
  Home,
  BookOpen,
  Users,
  Bot,
  MapPin,
  GraduationCap,
  MessageSquare,
  ExternalLink,
  CheckCircle,
  ChevronRight,
  Code2,
  Sparkles,
  Star,
} from "lucide-react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "FUOYE Student Hub | Accommodation, JAMB Guide & Campus Life - Tobix Tech",
  description:
    "Your complete guide to Federal University Oye-Ekiti (FUOYE). Find accommodation with AI negotiation, JAMB cut-off marks, student community, campus life tips. Built by Ikeh Dominion, FUOYE student and founder of Tobix Tech.",
  keywords: [
    "FUOYE accommodation",
    "Federal University Oye-Ekiti",
    "FUOYE JAMB cut-off marks",
    "FUOYE courses",
    "student accommodation Oye-Ekiti",
    "FUOYE admission 2025 2026",
    "FUOYE student guide",
    "Ikeh Dominion FUOYE",
    "Tobix Tech",
    "JAMB FUOYE",
    "FUOYE hostel",
    "Oye-Ekiti accommodation",
  ],
  openGraph: {
    title: "FUOYE Student Hub | Accommodation, JAMB Guide & Campus Life",
    description:
      "Find accommodation, check cut-off marks, join the student community and get JAMB guidance for FUOYE. Built by Ikeh Dominion, FUOYE student and developer.",
    url: "https://tobixtech.name.ng",
    siteName: "Tobix Tech x FUOYE",
    type: "website",
  },
  robots: { index: true, follow: true },
}

const quickLinks = [
  {
    icon: Home,
    label: "Find Accommodation",
    desc: "AI-powered hostel and room finder with smart price negotiation",
    href: "/accommodation",
    color: "text-cyan-400",
    bg: "bg-cyan-400/10",
    border: "border-cyan-400/20 hover:border-cyan-400/50",
    badge: "AI Powered",
  },
  {
    icon: GraduationCap,
    label: "Cut-off Marks & Courses",
    desc: "FUOYE department cut-off marks and course requirements for all faculties",
    href: "/admission",
    color: "text-sky-400",
    bg: "bg-sky-400/10",
    border: "border-sky-400/20 hover:border-sky-400/50",
    badge: "2025/2026",
  },
  {
    icon: BookOpen,
    label: "JAMB Guide",
    desc: "Step-by-step JAMB registration and FUOYE admission process",
    href: "/jamb-guide",
    color: "text-teal-400",
    bg: "bg-teal-400/10",
    border: "border-teal-400/20 hover:border-teal-400/50",
    badge: "Free Guide",
  },
  {
    icon: Users,
    label: "Student Community",
    desc: "Connect with fellow FUOYE students and applicants",
    href: "/community",
    color: "text-cyan-300",
    bg: "bg-cyan-300/10",
    border: "border-cyan-300/20 hover:border-cyan-300/50",
    badge: "Join Now",
  },
  {
    icon: Bot,
    label: "Ask FUOYE AI",
    desc: "Instant answers about FUOYE campus life powered by Groq AI",
    href: "/accommodation#ai-chat",
    color: "text-sky-300",
    bg: "bg-sky-300/10",
    border: "border-sky-300/20 hover:border-sky-300/50",
    badge: "Groq AI",
  },
  {
    icon: MessageSquare,
    label: "WhatsApp Community",
    desc: "Join our active WhatsApp group for real-time student support",
    href: process.env.NEXT_PUBLIC_WHATSAPP_GROUP_URL || "https://wa.me",
    color: "text-green-400",
    bg: "bg-green-400/10",
    border: "border-green-400/20 hover:border-green-400/50",
    badge: "Active Group",
    external: true,
  },
]

const campusFacts = [
  { label: "Founded", value: "2011", icon: "🏛" },
  { label: "Faculties", value: "9+", icon: "📚" },
  { label: "Departments", value: "40+", icon: "🎓" },
  { label: "State", value: "Ekiti", icon: "📍" },
]

const devTips = [
  "Join the FUOYE tech community early and find your tribe",
  "Start freelancing on Fiverr using campus wifi to earn while you learn",
  "Build a portfolio while studying — employers love real side projects",
  "Tobix Tech courses will give you a strong edge over other graduates",
  "Network across departments — the best ideas come from collaboration",
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#080d17] text-white">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center pt-20 pb-16 px-4 md:px-12 lg:px-24 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.04)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-[500px] h-[500px] bg-cyan-500/8 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-sky-500/8 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          {/* Left */}
          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <div className="h-px w-10 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">
                Federal University Oye-Ekiti
              </span>
            </div>

            <div className="space-y-5">
              <h1 className="text-4xl md:text-5xl lg:text-[3.5rem] font-bold leading-[1.1] tracking-tight text-pretty">
                Your Complete{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-sky-400">
                  FUOYE Student Hub
                </span>{" "}
                is Here
              </h1>
              <p className="text-base md:text-lg text-gray-400 max-w-xl leading-relaxed">
                Find accommodation near campus, check JAMB cut-off marks, get admission guidance, and connect
                with fellow students. Built by{" "}
                <span className="text-cyan-400 font-semibold">Ikeh Dominion</span> — a FUOYE student and
                founder of <span className="text-cyan-400 font-semibold">Tobix Tech</span>.
              </p>
            </div>

            <div className="flex flex-wrap gap-4">
              <Button
                asChild
                size="lg"
                className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold px-8 rounded-xl shadow-lg shadow-cyan-400/20 transition-all duration-200 hover:-translate-y-0.5"
              >
                <Link href="/accommodation">
                  Find Accommodation <Home className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/15 text-white hover:bg-white/5 hover:border-cyan-400/40 rounded-xl bg-transparent transition-all duration-200"
              >
                <Link href="/jamb-guide">
                  JAMB Guide <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-4 gap-3 pt-2 border-t border-white/10">
              {campusFacts.map((f) => (
                <div key={f.label} className="text-center">
                  <div className="text-xl mb-1">{f.icon}</div>
                  <div className="text-base font-bold text-cyan-400">{f.value}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{f.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right — Profile card */}
          <div className="flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[360px]">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/15 to-sky-600/10 rounded-3xl blur-2xl scale-110 pointer-events-none" />
              <div className="relative bg-[#0f1929] border border-white/10 rounded-3xl p-6 space-y-5">
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-cyan-400/50">
                      <img
                        src="https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg"
                        alt="Ikeh Dominion - FUOYE Student and Tobix Tech Founder"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-[#0f1929]" />
                  </div>
                  <div>
                    <div className="font-semibold text-white text-sm">Ikeh Dominion</div>
                    <div className="text-xs text-cyan-400 mt-0.5">FUOYE Student & Developer</div>
                    <div className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                      <MapPin className="h-3 w-3" /> Oye-Ekiti, Ekiti State
                    </div>
                  </div>
                </div>

                <div className="h-px bg-white/10" />

                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { v: "50+", l: "Projects" },
                    { v: "3+", l: "Yrs Dev" },
                    { v: "2", l: "Products" },
                  ].map((s) => (
                    <div key={s.l} className="bg-white/5 rounded-xl p-2.5">
                      <div className="text-base font-bold text-cyan-400">{s.v}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{s.l}</div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  {["FUOYE Student", "Full-Stack Dev", "Tobix Tech", "moBix TV", "FrixTalk"].map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-2 py-1 bg-cyan-400/10 text-cyan-400 border border-cyan-400/20 rounded-lg"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <Link
                  href="/about"
                  className="flex items-center justify-between text-xs text-gray-500 hover:text-cyan-400 transition-colors group"
                >
                  <span>View developer portfolio</span>
                  <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Access Grid */}
      <section className="py-20 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 space-y-3">
            <div className="flex items-center justify-center gap-3">
              <div className="h-px w-8 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">Everything You Need</span>
              <div className="h-px w-8 bg-cyan-400" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold">Your FUOYE Toolkit</h2>
            <p className="text-gray-400 max-w-lg mx-auto text-sm leading-relaxed">
              All the resources you need as a FUOYE student or incoming applicant, in one place
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickLinks.map((item) => {
              const Icon = item.icon
              const content = (
                <Card
                  className={`bg-[#0f1929] border ${item.border} hover:scale-[1.02] transition-all duration-200 cursor-pointer group h-full`}
                >
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-start justify-between">
                      <div className={`w-11 h-11 rounded-xl ${item.bg} flex items-center justify-center`}>
                        <Icon className={`h-5 w-5 ${item.color}`} />
                      </div>
                      <Badge className="bg-white/5 text-gray-400 border-white/10 text-xs border">{item.badge}</Badge>
                    </div>
                    <div>
                      <h3 className={`font-semibold text-white group-hover:${item.color} transition-colors flex items-center gap-2 text-sm`}>
                        {item.label}
                        {item.external && <ExternalLink className="h-3 w-3 text-gray-500" />}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">{item.desc}</p>
                    </div>
                    <div className={`flex items-center gap-1 text-xs ${item.color} font-medium`}>
                      <span>Get started</span>
                      <ChevronRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              )

              if (item.external) {
                return (
                  <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer">
                    {content}
                  </a>
                )
              }
              return <Link key={item.label} href={item.href}>{content}</Link>
            })}
          </div>
        </div>
      </section>

      {/* Accommodation AI Preview */}
      <section className="py-20 px-4 md:px-12 lg:px-24 bg-[#080d17] relative overflow-hidden">
        <div className="absolute right-0 top-0 w-1/2 h-full bg-gradient-to-l from-cyan-500/4 to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <Badge className="bg-cyan-400/10 text-cyan-400 border border-cyan-400/30 text-xs">
                AI Accommodation Finder
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold leading-tight text-pretty">
                Find Your Room Near{" "}
                <span className="text-cyan-400">FUOYE Campus</span>
              </h2>
              <p className="text-gray-400 leading-relaxed text-sm">
                Struggling to find accommodation in Oye-Ekiti? Our Groq-powered AI assistant helps you browse
                verified rooms, negotiate prices within the landlord's set range, and generates a unique
                agreement code to confirm your deal via WhatsApp.
              </p>
              <div className="space-y-3">
                {[
                  "Browse verified accommodation listings near FUOYE",
                  "AI negotiates price on your behalf within allowed limits",
                  "Get a unique agreement code for WhatsApp confirmation",
                  "View room photos, prices, and amenities upfront",
                ].map((point) => (
                  <div key={point} className="flex items-start gap-3 text-sm text-gray-300">
                    <CheckCircle className="h-4 w-4 text-cyan-400 mt-0.5 shrink-0" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
              <Button
                asChild
                className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold rounded-xl shadow-lg shadow-cyan-400/20"
              >
                <Link href="/accommodation">
                  Browse Accommodation <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>

            {/* Chat preview */}
            <div className="bg-[#0f1929] border border-white/10 rounded-2xl overflow-hidden">
              <div className="bg-[#0c1220] border-b border-white/10 px-4 py-3 flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                </div>
                <span className="ml-2 text-xs text-gray-500 font-medium">FUOYE Accommodation AI</span>
                <div className="ml-auto flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                  <span className="text-xs text-green-400">Powered by Groq</span>
                </div>
              </div>
              <div className="p-5 space-y-4">
                {[
                  { role: "ai", text: "Hi! I'm your FUOYE accommodation assistant. What is your monthly budget?" },
                  { role: "user", text: "I have around ₦25,000 per month" },
                  {
                    role: "ai",
                    text: "I found 3 options near the main gate within your range. The best option at ₦23,000 includes water and electricity. Want me to negotiate a lower price?",
                  },
                  { role: "user", text: "Yes please!" },
                  {
                    role: "ai",
                    text: `Deal confirmed at ₦22,000/month! Your agreement code is FX-7821. Share this with the landlord on WhatsApp to complete your booking.`,
                    highlight: true,
                  },
                ].map((msg, i) => (
                  <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
                    {msg.role === "ai" && (
                      <div className="w-7 h-7 rounded-full bg-cyan-400/15 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="h-3.5 w-3.5 text-cyan-400" />
                      </div>
                    )}
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed max-w-[80%] ${
                        msg.role === "ai"
                          ? "bg-white/5 text-gray-300 rounded-tl-sm"
                          : "bg-cyan-400/15 border border-cyan-400/25 text-cyan-100 rounded-tr-sm"
                      }`}
                    >
                      {msg.highlight
                        ? "Deal confirmed at "
                        : null}
                      {msg.highlight && <span className="text-cyan-400 font-semibold">₦22,000/month</span>}
                      {msg.highlight
                        ? "! Your agreement code is "
                        : null}
                      {msg.highlight && <span className="font-mono text-cyan-400 font-bold">FX-7821</span>}
                      {msg.highlight
                        ? ". Share this with the landlord on WhatsApp to complete your booking."
                        : msg.text}
                    </div>
                  </div>
                ))}
                <div className="pt-1">
                  <Button
                    asChild
                    size="sm"
                    className="w-full bg-cyan-400/10 text-cyan-400 border border-cyan-400/25 hover:bg-cyan-400/20 rounded-xl text-xs font-medium"
                  >
                    <Link href="/accommodation#ai-chat">Start Real Conversation</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* JAMB & Admission */}
      <section className="py-20 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 space-y-3">
            <div className="flex items-center justify-center gap-3">
              <div className="h-px w-8 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">Admission</span>
              <div className="h-px w-8 bg-cyan-400" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold">FUOYE Admission Made Simple</h2>
            <p className="text-gray-400 max-w-lg mx-auto text-sm">
              Check cut-off marks for all departments and follow our step-by-step JAMB guide
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link href="/admission">
              <Card className="bg-[#0f1929] border border-sky-400/20 hover:border-sky-400/50 hover:scale-[1.02] transition-all duration-200 cursor-pointer group h-full">
                <CardContent className="p-8 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-sky-400/10 flex items-center justify-center">
                    <GraduationCap className="h-6 w-6 text-sky-400" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-sky-400 transition-colors">
                    Cut-off Marks & Courses
                  </h3>
                  <p className="text-gray-400 leading-relaxed text-sm">
                    Find JAMB and post-UTME cut-off marks for all FUOYE departments including Engineering,
                    Sciences, Arts, Law, Agriculture, and more.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {["Engineering", "Sciences", "Arts", "Law", "Agriculture", "Education"].map((f) => (
                      <span
                        key={f}
                        className="text-xs px-2 py-1 bg-white/5 text-gray-400 rounded-lg border border-white/10"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 text-sky-400 text-sm font-medium">
                    View Cut-off Marks
                    <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link href="/jamb-guide">
              <Card className="bg-[#0f1929] border border-teal-400/20 hover:border-teal-400/50 hover:scale-[1.02] transition-all duration-200 cursor-pointer group h-full">
                <CardContent className="p-8 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-teal-400/10 flex items-center justify-center">
                    <BookOpen className="h-6 w-6 text-teal-400" />
                  </div>
                  <h3 className="text-xl font-bold group-hover:text-teal-400 transition-colors">
                    Complete JAMB Guide
                  </h3>
                  <p className="text-gray-400 leading-relaxed text-sm">
                    Step-by-step guide from JAMB registration to FUOYE clearance. Know exactly what to do,
                    when to do it, and the mistakes to avoid as a first-timer.
                  </p>
                  <div className="space-y-2">
                    {[
                      "JAMB registration steps",
                      "Post-UTME preparation tips",
                      "Clearance documents checklist",
                      "Full admission timeline",
                    ].map((s) => (
                      <div key={s} className="flex items-center gap-2 text-xs text-gray-400">
                        <CheckCircle className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 text-teal-400 text-sm font-medium">
                    Read the Guide
                    <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      </section>

      {/* Developer / Tobix Tech Section */}
      <section className="py-20 px-4 md:px-12 lg:px-24 bg-[#080d17] relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.02)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
        <div className="max-w-7xl mx-auto relative">
          <div className="bg-gradient-to-br from-cyan-400/8 via-[#0f1929] to-sky-600/8 border border-cyan-400/15 rounded-3xl p-8 md:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
              <div className="space-y-6">
                <Badge className="bg-cyan-400/10 text-cyan-400 border border-cyan-400/30 text-xs">
                  Get Familiar with Tobix Tech
                </Badge>
                <h2 className="text-3xl md:text-4xl font-bold leading-tight text-pretty">
                  Learn to Code While at{" "}
                  <span className="text-cyan-400">FUOYE</span>
                </h2>
                <p className="text-gray-400 leading-relaxed text-sm">
                  Ikeh Dominion built Tobix Tech as a FUOYE student. As a student here, you can access courses
                  in web development and digital marketing that help you earn real income before graduation.
                </p>
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-gray-300 uppercase tracking-wide">
                    Developer tips for FUOYE students:
                  </div>
                  {devTips.map((tip, i) => (
                    <div key={i} className="flex items-start gap-3 text-xs text-gray-400">
                      <Star className="h-3.5 w-3.5 text-cyan-400 mt-0.5 shrink-0" />
                      <span>{tip}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button
                    asChild
                    className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold rounded-xl shadow-lg shadow-cyan-400/20"
                  >
                    <Link href="/courses">
                      Explore Courses <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="border-white/15 text-white hover:bg-white/5 rounded-xl bg-transparent"
                  >
                    <Link href="/about">
                      About Tobix Tech <ChevronRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
                  Products built by a FUOYE student:
                </div>
                <Link href="/projects/mobix-tv">
                  <div className="flex items-center gap-4 bg-white/4 hover:bg-white/7 border border-white/8 hover:border-cyan-400/30 rounded-2xl p-4 transition-all group cursor-pointer">
                    <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0">
                      <img
                        src="https://tobixtech.publit.io/file/1763334604246.jpg"
                        alt="moBix TV streaming platform"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-white text-sm group-hover:text-cyan-400 transition-colors">
                        moBix TV
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">Premium streaming entertainment platform</div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-gray-600 group-hover:text-cyan-400 transition-colors shrink-0" />
                  </div>
                </Link>

                <Link href="/projects/frixtalk">
                  <div className="flex items-center gap-4 bg-white/4 hover:bg-white/7 border border-white/8 hover:border-cyan-400/30 rounded-2xl p-4 transition-all group cursor-pointer">
                    <div className="w-11 h-11 rounded-xl bg-cyan-400/15 flex items-center justify-center shrink-0">
                      <MessageSquare className="h-5 w-5 text-cyan-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-white text-sm group-hover:text-cyan-400 transition-colors">
                        FrixTalk
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">Mental wellness communication platform</div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-gray-600 group-hover:text-cyan-400 transition-colors shrink-0" />
                  </div>
                </Link>

                <div className="bg-white/4 border border-white/8 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-cyan-400" />
                    <span className="text-sm font-semibold text-white">This very platform</span>
                    <Badge className="bg-cyan-400/10 text-cyan-400 border-cyan-400/20 text-xs border">
                      Built at FUOYE
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    This student hub was designed and built by a FUOYE student using Next.js, Groq AI,
                    and Tailwind CSS — proving you can ship real products while in school.
                  </p>
                </div>

                <Button
                  asChild
                  variant="outline"
                  className="w-full border-white/15 text-white hover:bg-white/5 rounded-xl bg-transparent text-sm"
                >
                  <Link href="/projects">
                    View All Projects <Sparkles className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Community CTA */}
      <section className="py-20 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <Badge className="bg-cyan-400/10 text-cyan-400 border border-cyan-400/30 text-xs">
            FUOYE Student Community
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-pretty">
            Don&apos;t Navigate FUOYE Alone
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto text-sm leading-relaxed">
            Join hundreds of FUOYE students and applicants. Get tips on accommodation, academics, campus life,
            and how to build a tech career while studying.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              asChild
              size="lg"
              className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold rounded-xl px-8 shadow-lg shadow-cyan-400/20"
            >
              <Link href="/community">
                Join the Community <Users className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/15 text-white hover:bg-white/5 rounded-xl bg-transparent"
            >
              <a
                href={process.env.NEXT_PUBLIC_WHATSAPP_GROUP_URL || "https://wa.me"}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp Group <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
