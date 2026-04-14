import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  ArrowRight,
  Home,
  BookOpen,
  Users,
  Map,
  Bot,
  ChevronRight,
  GraduationCap,
  MessageCircle,
  Star,
  Code,
  Zap,
  ExternalLink,
  CheckCircle,
} from "lucide-react"

const quickLinks = [
  {
    icon: Home,
    title: "Find Accommodation",
    desc: "AI-powered negotiation for the best hostel prices near FUOYE",
    href: "/accommodation",
    color: "from-cyan-500 to-teal-500",
    badge: "AI Powered",
  },
  {
    icon: GraduationCap,
    title: "Cut-off Marks & Courses",
    desc: "All FUOYE departments, cut-off marks, and admission requirements",
    href: "/admission",
    color: "from-sky-500 to-cyan-500",
    badge: "Updated 2025",
  },
  {
    icon: BookOpen,
    title: "JAMB Guide",
    desc: "Step-by-step admission guide for FUOYE applicants",
    href: "/jamb-guide",
    color: "from-teal-500 to-emerald-500",
    badge: "Free",
  },
  {
    icon: Users,
    title: "Student Community",
    desc: "Connect with current FUOYE students, join WhatsApp groups",
    href: "/community",
    color: "from-cyan-600 to-blue-500",
    badge: "Active",
  },
  {
    icon: Map,
    title: "Campus Life Guide",
    desc: "Where to stay, eat, shop and survive your first days at FUOYE",
    href: "/campus-life",
    color: "from-sky-600 to-teal-600",
    badge: "Insider Tips",
  },
  {
    icon: Bot,
    title: "Ask FUOYE AI",
    desc: "Ask any question about FUOYE, admission, courses or campus life",
    href: "/fuoye-ai",
    color: "from-teal-400 to-cyan-600",
    badge: "Groq Powered",
  },
]

const stats = [
  { value: "30+", label: "Accommodations Listed" },
  { value: "80+", label: "Courses Indexed" },
  { value: "500+", label: "Students Helped" },
  { value: "13", label: "Faculties Covered" },
]

const campusTips = [
  "Arrive early for clearance — queues get very long after the first week",
  "Explore off-campus options in Oye town, prices are often more negotiable",
  "Join your department WhatsApp group on the first day of orientation",
  "The library opens at 8am — best time for serious study before noise begins",
  "Learn to cook basics. Buka prices around campus rise every semester",
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">

      {/* HERO */}
      <section className="relative min-h-[92vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-950 via-slate-900 to-teal-950" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-cyan-500/20 via-transparent to-transparent" />
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "linear-gradient(rgba(34,211,238,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.3) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center w-full">
          {/* Left */}
          <div className="space-y-8">
            <div className="flex flex-wrap gap-3">
              <Badge className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-3 py-1">
                FUOYE Student Hub
              </Badge>
              <Badge className="bg-teal-500/20 text-teal-300 border border-teal-500/30 px-3 py-1">
                Built by a FUOYE Student
              </Badge>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight text-balance">
                Everything you need{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">
                  for FUOYE
                </span>{" "}
                in one place
              </h1>
              <p className="text-lg text-slate-300 max-w-xl leading-relaxed">
                Accommodation finder with AI negotiation, cut-off marks, JAMB guide, campus life tips, and a student
                community — built by{" "}
                <span className="text-cyan-400 font-semibold">Ikeh Dominion</span>, a Computer Science student and
                developer at FUOYE.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                asChild
                size="lg"
                className="bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white border-0 shadow-lg shadow-cyan-500/25"
              >
                <Link href="/accommodation">
                  Find Accommodation <Home className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/10 bg-transparent"
              >
                <Link href="/admission">
                  Check Cut-off Marks <ChevronRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
              {stats.map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="text-2xl font-bold text-cyan-400">{stat.value}</div>
                  <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right */}
          <div className="relative flex flex-col items-center gap-6">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-3xl blur-2xl opacity-30" />
              <div className="relative bg-slate-800/60 backdrop-blur-sm border border-cyan-500/20 rounded-3xl p-6 flex flex-col items-center gap-4 w-72">
                <div className="relative">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-cyan-400/50">
                    <Image
                      src="https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg"
                      alt="Ikeh Dominion - FUOYE CS student and founder of Tobix Tech"
                      width={96}
                      height={96}
                      className="object-cover w-full h-full"
                    />
                  </div>
                  <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-cyan-500 rounded-full flex items-center justify-center">
                    <Code className="h-4 w-4 text-white" />
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-white font-bold text-lg">Ikeh Dominion</div>
                  <div className="text-cyan-400 text-sm">CS Student @ FUOYE</div>
                  <div className="text-slate-400 text-xs mt-1">Founder, Tobix Tech</div>
                </div>
                <div className="w-full space-y-2">
                  {[
                    "Built moBix TV & FrixTalk",
                    "Teaching dev at Tobix Tech",
                    "Helping FUOYE students daily",
                  ].map((point) => (
                    <div key={point} className="flex items-center gap-2 bg-slate-700/50 rounded-xl px-3 py-2">
                      <CheckCircle className="h-4 w-4 text-cyan-400 flex-shrink-0" />
                      <span className="text-slate-300 text-xs">{point}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-r from-cyan-500/10 to-teal-500/10 border border-cyan-500/20 rounded-2xl px-6 py-4 text-center max-w-xs">
              <div className="text-cyan-400 font-semibold text-sm">Federal University Oye-Ekiti</div>
              <div className="text-slate-400 text-xs mt-1">Oye-Ekiti, Ekiti State, Nigeria</div>
              <div className="flex justify-center gap-4 mt-3">
                <div className="text-center">
                  <div className="text-white font-bold text-sm">2011</div>
                  <div className="text-slate-500 text-xs">Founded</div>
                </div>
                <div className="text-center">
                  <div className="text-white font-bold text-sm">13</div>
                  <div className="text-slate-500 text-xs">Faculties</div>
                </div>
                <div className="text-center">
                  <div className="text-white font-bold text-sm">NUC</div>
                  <div className="text-slate-500 text-xs">Accredited</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACCESS */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-900">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <Badge className="bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 mb-4">
              All-in-One Platform
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4 text-balance">
              What can we help you with?
            </h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              Everything a FUOYE student or applicant needs, built by someone who lives it every day.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {quickLinks.map((item) => {
              const Icon = item.icon
              return (
                <Link key={item.title} href={item.href} className="group">
                  <Card className="h-full border border-slate-200 dark:border-slate-700 hover:border-cyan-400 dark:hover:border-cyan-500 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/10 bg-white dark:bg-slate-800">
                    <CardContent className="p-6 flex flex-col gap-4 h-full">
                      <div className="flex items-start justify-between">
                        <div
                          className={`w-12 h-12 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}
                        >
                          <Icon className="h-6 w-6 text-white" />
                        </div>
                        <Badge className="bg-cyan-50 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400 text-xs border-0">
                          {item.badge}
                        </Badge>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{item.desc}</p>
                      </div>
                      <div className="flex items-center text-cyan-600 dark:text-cyan-400 text-sm font-medium">
                        <span>Get started</span>
                        <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* ACCOMMODATION HIGHLIGHT */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-6">
            <Badge className="bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300">
              AI Accommodation Finder
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white leading-tight text-balance">
              Find and negotiate your{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-teal-500">
                perfect hostel
              </span>{" "}
              with AI
            </h2>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              Browse available accommodations near FUOYE. Our AI assistant helps you negotiate the best price within the
              landlord&apos;s acceptable range. A custom agreement code is generated for secure confirmation on WhatsApp.
            </p>
            <ul className="space-y-3">
              {[
                "Chat with AI to negotiate room prices",
                "AI works within landlord's real price limits",
                "Get a custom code to confirm your agreement",
                "Share code with landlord on WhatsApp to seal the deal",
              ].map((point) => (
                <li key={point} className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                  <CheckCircle className="h-5 w-5 text-cyan-500 flex-shrink-0" />
                  <span className="text-sm">{point}</span>
                </li>
              ))}
            </ul>
            <Button
              asChild
              size="lg"
              className="bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white border-0"
            >
              <Link href="/accommodation">
                Browse Accommodations <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {/* AI Chat preview */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-3xl blur-2xl opacity-10" />
            <div className="relative bg-slate-900 rounded-3xl border border-slate-700 overflow-hidden shadow-2xl">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-700 bg-slate-800">
                <div className="w-3 h-3 rounded-full bg-cyan-400" />
                <span className="text-slate-300 text-sm font-medium">FUOYE Accommodation AI</span>
                <Badge className="ml-auto bg-teal-500/20 text-teal-400 text-xs border-0">Groq Powered</Badge>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center flex-shrink-0">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                  <div className="bg-slate-800 rounded-2xl rounded-tl-none px-4 py-3 max-w-xs">
                    <p className="text-slate-200 text-sm">
                      Hi! I can help you find accommodation near FUOYE. What is your budget per month?
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 justify-end">
                  <div className="bg-cyan-600 rounded-2xl rounded-tr-none px-4 py-3 max-w-xs">
                    <p className="text-white text-sm">Around 15,000 Naira per month if possible</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center flex-shrink-0">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                  <div className="bg-slate-800 rounded-2xl rounded-tl-none px-4 py-3 max-w-xs">
                    <p className="text-slate-200 text-sm">
                      I found 3 options near the campus gate. I negotiated Mama Bisi&apos;s hostel down to{" "}
                      <span className="text-cyan-400 font-semibold">16,500 Naira</span> — best deal available. Want
                      your agreement code?
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-2">
                  <div className="flex-1 bg-slate-700 rounded-full px-4 py-2 text-slate-400 text-sm">
                    Type your message...
                  </div>
                  <div className="w-8 h-8 rounded-full bg-cyan-500 flex items-center justify-center">
                    <ArrowRight className="h-4 w-4 text-white" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CAMPUS TIPS */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-cyan-950 to-slate-900">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <Badge className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 mb-4">Insider Knowledge</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 text-balance">
              Campus life tips from a FUOYE student
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Real tips from Ikeh Dominion — someone actually living the FUOYE experience.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {campusTips.map((tip, i) => (
              <div
                key={i}
                className="bg-slate-800/50 border border-cyan-500/10 rounded-2xl p-5 flex gap-4 hover:border-cyan-500/30 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {i + 1}
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
          <div className="text-center">
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/10 bg-transparent"
            >
              <Link href="/campus-life">
                See Full Campus Guide <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* COMMUNITY CTA */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <Badge className="bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300">
              Student Community
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white text-balance">
              Connect with other FUOYE students
            </h2>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              Join thousands of FUOYE students sharing accommodation tips, course notes, campus gist and helping each
              other navigate university life. There is also a WhatsApp group for fresh students.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                asChild
                size="lg"
                className="bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white border-0"
              >
                <Link href="/community">
                  <MessageCircle className="mr-2 h-4 w-4" />
                  Join the Community
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-teal-500/50 text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/20 bg-transparent"
              >
                <Link href="/jamb-guide">
                  <BookOpen className="mr-2 h-4 w-4" />
                  JAMB Guide
                </Link>
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Star, label: "WhatsApp Group", value: "Fresh Students 2025", color: "text-cyan-500" },
              { icon: Users, label: "Community Members", value: "500+ Students", color: "text-teal-500" },
              { icon: MessageCircle, label: "Topics Covered", value: "Accommodation, CGPA, Social", color: "text-sky-500" },
              { icon: GraduationCap, label: "Courses Discussed", value: "All Departments", color: "text-cyan-600" },
            ].map((item) => {
              const Icon = item.icon
              return (
                <Card key={item.label} className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <CardContent className="p-5">
                    <Icon className={`h-6 w-6 ${item.color} mb-3`} />
                    <div className="text-slate-900 dark:text-white font-bold text-sm">{item.value}</div>
                    <div className="text-slate-500 text-xs mt-1">{item.label}</div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* TOBIX TECH PROMO */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-900">
        <div className="max-w-7xl mx-auto">
          <div className="bg-gradient-to-br from-cyan-950 via-slate-900 to-teal-950 rounded-3xl p-8 sm:p-12 border border-cyan-500/20">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <Badge className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  Get Familiar with Tobix Tech
                </Badge>
                <h2 className="text-3xl font-bold text-white text-balance">
                  Learn to build the next big thing — while still in school
                </h2>
                <p className="text-slate-400 leading-relaxed">
                  Ikeh Dominion built Tobix Tech, moBix TV, and FrixTalk while studying Computer Science at FUOYE. You
                  can learn the same skills — web development, digital marketing, and how to ship real products.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button
                    asChild
                    size="lg"
                    className="bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white border-0"
                  >
                    <Link href="/courses">
                      Explore Courses <Zap className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 bg-transparent"
                  >
                    <Link href="/about">
                      About Tobix Tech <ExternalLink className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { name: "moBix TV", desc: "Streaming platform", href: "https://mobixtv.online", color: "from-cyan-500 to-blue-500", external: true },
                  { name: "FrixTalk", desc: "Mental wellness app", href: "https://frixtalk.space", color: "from-teal-500 to-cyan-500", external: true },
                  { name: "Web Dev Courses", desc: "React, Next.js & more", href: "/courses", color: "from-sky-500 to-teal-500", external: false },
                  { name: "Ads Mastery", desc: "Google, Meta, TikTok", href: "/courses", color: "from-cyan-600 to-teal-600", external: false },
                ].map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                  >
                    <div className="bg-slate-800/60 border border-slate-700 hover:border-cyan-500/40 rounded-2xl p-4 hover:bg-slate-800 transition-all duration-300 group cursor-pointer h-full">
                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}
                      >
                        <Zap className="h-5 w-5 text-white" />
                      </div>
                      <div className="text-white font-semibold text-sm">{item.name}</div>
                      <div className="text-slate-400 text-xs mt-1">{item.desc}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DEVELOPER TIPS */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto text-center">
          <Badge className="bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 mb-4">
            For FUOYE Developers
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4 text-balance">
            Developer things to do at FUOYE
          </h2>
          <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto mb-12">
            Tips from a developer who is actively building while studying. You can do both — here is how.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { num: "01", title: "Join the CS Dept WhatsApp", desc: "Network with senior students and get notes, past questions and project ideas" },
              { num: "02", title: "Use the FUOYE Library WiFi", desc: "Best internet on campus for downloading resources and pushing code to GitHub" },
              { num: "03", title: "Start your portfolio early", desc: "Build at least one project every semester. By 300L, you will have a solid portfolio" },
              { num: "04", title: "Learn Tobix Tech courses", desc: "Practical skills in React, Next.js and digital marketing that employers actually want" },
            ].map((item) => (
              <Card
                key={item.title}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-cyan-400 dark:hover:border-cyan-500 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/10"
              >
                <CardContent className="p-6 text-left">
                  <div className="text-4xl font-black text-cyan-500/20 dark:text-cyan-500/30 mb-3">{item.num}</div>
                  <h3 className="text-slate-900 dark:text-white font-bold mb-2 text-sm">{item.title}</h3>
                  <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="mt-10">
            <Button asChild size="lg" className="bg-gradient-to-r from-cyan-500 to-teal-500 text-white border-0">
              <Link href="/about">
                Learn More About Ikeh Dominion & Tobix Tech <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
