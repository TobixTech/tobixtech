import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MessageCircle, Users, BookOpen, Home, Cpu, Heart, ArrowRight, ExternalLink } from "lucide-react"
import Link from "next/link"

const WHATSAPP_GROUP_LINK = "https://chat.whatsapp.com/FUOYE-STUDENTS-GROUP"

const groups = [
  {
    icon: Home,
    name: "FUOYE Fresh Students 2025",
    desc: "The main group for students just arriving FUOYE. Ask anything — accommodation, orientation, clearance tips.",
    members: "500+ members",
    link: WHATSAPP_GROUP_LINK,
    color: "from-cyan-500 to-teal-500",
  },
  {
    icon: BookOpen,
    name: "FUOYE Academics Hub",
    desc: "Past questions, timetables, lecture notes, and study groups for all departments.",
    members: "300+ members",
    link: WHATSAPP_GROUP_LINK,
    color: "from-teal-500 to-emerald-500",
  },
  {
    icon: Home,
    name: "FUOYE Accommodation Tips",
    desc: "Students helping each other find rooms, share prices, warn about bad landlords and recommend good ones.",
    members: "200+ members",
    link: WHATSAPP_GROUP_LINK,
    color: "from-sky-500 to-cyan-500",
  },
  {
    icon: Cpu,
    name: "FUOYE Tech Builders",
    desc: "For Computer Science, Engineering and tech students. Coding, projects, hackathons and developer career advice.",
    members: "150+ members",
    link: WHATSAPP_GROUP_LINK,
    color: "from-cyan-600 to-blue-500",
  },
]

const topics = [
  { icon: Home, title: "Accommodation", desc: "Find rooms, negotiate prices, share landlord reviews" },
  { icon: BookOpen, title: "Academics", desc: "Past questions, CGPA tips, course registration help" },
  { icon: Users, title: "Social & Campus Life", desc: "Events, clubs, where to eat, things to do in Oye" },
  { icon: Cpu, title: "Tech & Development", desc: "Coding, projects, developer career guidance at FUOYE" },
  { icon: Heart, title: "Mental Wellness", desc: "A safe space for stress, burnout and student struggles" },
  { icon: MessageCircle, title: "General Discussion", desc: "Anything FUOYE — no topic is too small or too big" },
]

const testimonials = [
  {
    name: "Adaeze O.",
    dept: "Computer Science, 200L",
    content:
      "This community saved me when I first arrived FUOYE. I found my room through the accommodation group and got my lecture timetable from the academics channel before orientation even ended.",
  },
  {
    name: "Emeka T.",
    dept: "Electrical Engineering, 300L",
    content:
      "The tech builders group introduced me to Tobix Tech courses. I've been learning React since 200L and I already have two portfolio projects. Ikeh's content is really practical.",
  },
  {
    name: "Funmilayo A.",
    dept: "Economics, 100L",
    content:
      "I was confused about FUOYE admission and clearance. Someone in the fresh students group walked me through everything step by step. Can not thank this community enough.",
  },
]

export default function CommunityPage() {
  return (
    <main className="min-h-screen bg-white dark:bg-slate-950">
      {/* Hero */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-cyan-950 via-slate-900 to-teal-950">
        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <Badge className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">Student Community</Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-white text-balance">
            You are not alone at{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">FUOYE</span>
          </h1>
          <p className="text-slate-400 max-w-xl mx-auto text-lg leading-relaxed">
            Join thousands of FUOYE students sharing tips, helping each other out, and making university life more
            manageable — and a lot more fun.
          </p>
          <Button
            asChild
            size="lg"
            className="bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white border-0"
          >
            <Link href={WHATSAPP_GROUP_LINK} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="mr-2 h-4 w-4" />
              Join the Main WhatsApp Group
              <ExternalLink className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* WhatsApp groups */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-900">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-3">
              Join a WhatsApp Group
            </h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-lg mx-auto text-sm">
              Real-time conversations with fellow FUOYE students. Pick the group that fits your current needs.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {groups.map((group) => {
              const Icon = group.icon
              return (
                <Card
                  key={group.name}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-cyan-400 dark:hover:border-cyan-500 transition-all duration-300"
                >
                  <CardContent className="p-6 flex flex-col gap-4">
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-12 h-12 rounded-xl bg-gradient-to-br ${group.color} flex items-center justify-center flex-shrink-0`}
                      >
                        <Icon className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-slate-900 dark:text-white font-bold">{group.name}</h3>
                        <span className="text-slate-400 text-xs">{group.members}</span>
                      </div>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{group.desc}</p>
                    <Button
                      asChild
                      size="sm"
                      className="bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white border-0 mt-auto"
                    >
                      <Link href={group.link} target="_blank" rel="noopener noreferrer">
                        Join Group
                        <ExternalLink className="ml-2 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* Topics */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-10 text-center">
            What we talk about
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {topics.map((topic) => {
              const Icon = topic.icon
              return (
                <div
                  key={topic.title}
                  className="flex items-start gap-4 p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700"
                >
                  <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-900/30 flex items-center justify-center flex-shrink-0">
                    <Icon className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
                  </div>
                  <div>
                    <h3 className="text-slate-900 dark:text-white font-bold text-sm mb-1">{topic.title}</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">{topic.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-cyan-950 to-slate-900">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-10 text-center">What students say</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div
                key={t.name}
                className="bg-slate-800/50 border border-cyan-500/10 rounded-2xl p-6 space-y-4 hover:border-cyan-500/30 transition-colors"
              >
                <p className="text-slate-300 text-sm leading-relaxed">&ldquo;{t.content}&rdquo;</p>
                <div>
                  <div className="text-white font-bold text-sm">{t.name}</div>
                  <div className="text-slate-400 text-xs">{t.dept}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center space-y-6">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white text-balance">
            Still need to find accommodation?
          </h2>
          <p className="text-slate-500 dark:text-slate-400">
            Our AI can help you negotiate the best hostel price near FUOYE and generate a secure agreement code for your
            landlord.
          </p>
          <Button
            asChild
            size="lg"
            className="bg-gradient-to-r from-cyan-500 to-teal-500 text-white border-0"
          >
            <Link href="/accommodation">
              Find Accommodation <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  )
}
