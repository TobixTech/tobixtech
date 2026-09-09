import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Users,
  MessageSquare,
  ExternalLink,
  Home,
  BookOpen,
  GraduationCap,
  Code2,
  ChevronRight,
  Star,
} from "lucide-react"
import Link from "next/link"
import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = {
  title: "FUOYE Student Community | Connect, Learn & Grow | Tobix Tech",
  description:
    "Join the FUOYE student community. Get campus tips, connect with fellow students, find accommodation support, and learn about opportunities at Federal University Oye-Ekiti.",
}

const topics = [
  {
    icon: Home,
    title: "Accommodation Tips",
    desc: "Real reviews of hostels near FUOYE, pricing info, and advice from students already on campus",
    color: "text-cyan-400",
    bg: "bg-cyan-400/10",
    border: "border-cyan-400/20",
    posts: 48,
  },
  {
    icon: GraduationCap,
    title: "Admission & JAMB",
    desc: "Questions and answers about JAMB, post-UTME, clearance, and the admission process",
    color: "text-sky-400",
    bg: "bg-sky-400/10",
    border: "border-sky-400/20",
    posts: 73,
  },
  {
    icon: BookOpen,
    title: "Academics & Courses",
    desc: "Study tips, course reviews, textbook recommendations, and department-specific advice",
    color: "text-teal-400",
    bg: "bg-teal-400/10",
    border: "border-teal-400/20",
    posts: 61,
  },
  {
    icon: Code2,
    title: "Tech & Development",
    desc: "Web development, programming resources, tech clubs at FUOYE, and Tobix Tech opportunities",
    color: "text-cyan-300",
    bg: "bg-cyan-300/10",
    border: "border-cyan-300/20",
    posts: 34,
  },
  {
    icon: Users,
    title: "Campus Life",
    desc: "Events, social activities, clubs, food spots, and everything about life at FUOYE",
    color: "text-green-400",
    bg: "bg-green-400/10",
    border: "border-green-400/20",
    posts: 92,
  },
  {
    icon: Star,
    title: "Student Opportunities",
    desc: "Internships, scholarships, freelancing tips, and ways to earn while studying at FUOYE",
    color: "text-amber-400",
    bg: "bg-amber-400/10",
    border: "border-amber-400/20",
    posts: 27,
  },
]

const faqs = [
  {
    q: "Is it safe to stay off-campus near FUOYE?",
    a: "Yes, Oye-Ekiti is generally a safe and quiet town. Many students prefer off-campus accommodation for more privacy and flexibility. Always visit before paying and ask other students for area recommendations.",
  },
  {
    q: "What are the best areas to stay near FUOYE?",
    a: "The areas closest to the main gate are most popular. Streets behind the Engineering faculty and roads leading to Oye town are common student areas. Our accommodation finder has verified listings with exact locations.",
  },
  {
    q: "How much does feeding cost per month at FUOYE?",
    a: "On average, students spend between ₦15,000–₦25,000 per month on food depending on their lifestyle. There are affordable canteens on campus and local food spots in Oye town.",
  },
  {
    q: "Is there internet access on the FUOYE campus?",
    a: "FUOYE has campus wifi in some areas, but coverage can be inconsistent. Most students use mobile data. MTN and Airtel have the strongest signals in the Oye-Ekiti area.",
  },
  {
    q: "Can I learn programming while studying at FUOYE?",
    a: "Absolutely. Ikeh Dominion built Tobix Tech while studying here. You can access Tobix Tech courses, join campus tech clubs, and start freelancing. The tech community at FUOYE is growing.",
  },
  {
    q: "What should I bring when coming to FUOYE for the first time?",
    a: "Bring your important documents (JAMB result, admission letter, certificates), bedding and personal items, a laptop if possible, cooking utensils, a fan, and enough cash for your first month until you settle in.",
  },
]

const whatToBring = [
  "Admission letter and all original certificates",
  "JAMB result slip (multiple printed copies)",
  "National ID / NIN card",
  "Birth certificate and state of origin",
  "10+ passport photographs (white background)",
  "Bedding: mattress, pillow, bed sheet, blanket",
  "Cooking utensils (pot, plates, cutlery)",
  "Personal care items and medications",
  "A rechargeable fan or standing fan",
  "Extension box and phone chargers",
  "A laptop or tablet for studying",
  "Enough cash for first 2 months (accommodation + feeding)",
]

export default async function CommunityPage() {
  const supabase = await createClient()
  const { data: setting } = await supabase.from("site_settings").select("value").eq("key", "community_config").maybeSingle()
  let config: { whatsappUrl?: string; topics?: Array<{ title: string; desc: string; posts: number; whatsappUrl?: string }> } = {}
  try { config = setting?.value ? JSON.parse(setting.value) : {} } catch { config = {} }
  const waUrl = config.whatsappUrl || process.env.NEXT_PUBLIC_WHATSAPP_GROUP_URL || "https://wa.me"
  const managedTopics = config.topics?.length ? config.topics.map((topic, index) => ({ ...topics[index % topics.length], ...topic })) : topics

  return (
    <div className="min-h-screen bg-[#080d17] text-white pt-20">
      {/* Header */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="h-px w-8 bg-cyan-400" />
                <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">FUOYE Students</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-bold text-pretty">
                Connect with the{" "}
                <span className="text-cyan-400">FUOYE Community</span>
              </h1>
              <p className="text-gray-400 text-sm leading-relaxed max-w-lg">
                You don&apos;t have to figure out FUOYE alone. Join hundreds of students and applicants who share
                tips on accommodation, academics, campus life, and tech opportunities.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button className="bg-green-500 hover:bg-green-400 text-white font-bold rounded-xl shadow-lg shadow-green-500/20">
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Join WhatsApp Group
                    <ExternalLink className="ml-2 h-3.5 w-3.5" />
                  </Button>
                </a>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { value: "500+", label: "Students in community", color: "text-cyan-400" },
                { value: "Active", label: "WhatsApp group", color: "text-green-400" },
                { value: "Free", label: "All resources here", color: "text-sky-400" },
                { value: "Daily", label: "New questions answered", color: "text-teal-400" },
              ].map((s) => (
                <div
                  key={s.label}
                  className="bg-[#0f1929] border border-white/8 rounded-2xl p-5 text-center"
                >
                  <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-xs text-gray-400 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Topics */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-[#080d17]">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold">Community Topics</h2>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              Ask in WhatsApp group <ChevronRight className="h-3 w-3" />
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {managedTopics.map((topic, index) => {
              const Icon = topic.icon
              const topicUrl = (topic as typeof topic & { whatsappUrl?: string }).whatsappUrl || waUrl
              return (
                <a key={`${topic.title}-${index}`} href={topicUrl} target="_blank" rel="noopener noreferrer">
                  <Card
                    className={`bg-[#0f1929] border ${topic.border} hover:scale-[1.02] transition-all duration-200 cursor-pointer group h-full`}
                  >
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className={`w-10 h-10 rounded-xl ${topic.bg} flex items-center justify-center`}>
                          <Icon className={`h-5 w-5 ${topic.color}`} />
                        </div>
                        <Badge className="bg-white/5 text-gray-500 border-white/10 border text-xs">
                          {topic.posts} posts
                        </Badge>
                      </div>
                      <div>
                        <h3 className="font-semibold text-white text-sm group-hover:text-cyan-400 transition-colors">
                          {topic.title}
                        </h3>
                        <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">{topic.desc}</p>
                      </div>
                      <div className={`flex items-center gap-1 text-xs ${topic.color} font-medium`}>
                        <span>Join discussion</span>
                        <ExternalLink className="h-3 w-3" />
                      </div>
                    </CardContent>
                  </Card>
                </a>
              )
            })}
          </div>
        </div>
      </section>

      {/* What to Bring */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div className="space-y-5">
              <Badge className="bg-cyan-400/10 text-cyan-400 border border-cyan-400/30 text-xs">
                First Time at FUOYE?
              </Badge>
              <h2 className="text-2xl font-bold text-pretty">
                What to Bring When You First Come to{" "}
                <span className="text-cyan-400">Oye-Ekiti</span>
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                Coming to FUOYE for the first time can be overwhelming. Here is a comprehensive list from
                students who have been through it so you don&apos;t arrive missing something important.
              </p>
              <div className="grid grid-cols-1 gap-2">
                {whatToBring.map((item, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs text-gray-300">
                    <div className="w-5 h-5 rounded-full bg-cyan-400/15 flex items-center justify-center text-cyan-400 font-bold shrink-0 mt-0.5 text-[10px]">
                      {i + 1}
                    </div>
                    <span className="leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* FAQs */}
            <div className="space-y-3">
              <h3 className="text-lg font-bold mb-5">Frequently Asked Questions</h3>
              {faqs.map((faq, i) => (
                <div key={i} className="bg-[#0f1929] border border-white/8 rounded-2xl p-5 space-y-2">
                  <div className="font-semibold text-white text-sm flex items-start gap-2">
                    <span className="text-cyan-400 shrink-0">Q.</span>
                    {faq.q}
                  </div>
                  <div className="text-xs text-gray-400 leading-relaxed pl-5">{faq.a}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-[#080d17]">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <h3 className="text-2xl font-bold">Still Have Questions?</h3>
          <p className="text-gray-400 text-sm">
            Join our WhatsApp community to get answers from real FUOYE students in real time.
            Or use our AI accommodation finder to sort your housing before you arrive.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a href={waUrl} target="_blank" rel="noopener noreferrer">
              <Button className="bg-green-500 hover:bg-green-400 text-white font-bold rounded-xl">
                <MessageSquare className="mr-2 h-4 w-4" />
                WhatsApp Community
                <ExternalLink className="ml-2 h-3.5 w-3.5" />
              </Button>
            </a>
            <Button
              asChild
              variant="outline"
              className="border-white/15 text-white hover:bg-white/5 rounded-xl bg-transparent"
            >
              <Link href="/accommodation">Find Accommodation</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
