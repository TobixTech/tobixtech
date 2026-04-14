import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MapPin, Utensils, BookOpen, Users, ShoppingBag, Wifi, ArrowRight, AlertCircle } from "lucide-react"
import Link from "next/link"

const sections = [
  {
    icon: MapPin,
    title: "Where to Stay",
    color: "from-cyan-500 to-teal-500",
    items: [
      { heading: "On-campus hostels", detail: "Limited and competitive. Apply immediately after admission. Cheaper but gets full fast." },
      { heading: "Off-campus near main gate", detail: "Most popular. 2–10 mins walk. Self-contains from ₦15,000/month. Very convenient for classes." },
      { heading: "Oye town centre", detail: "Cheaper options (from ₦10,000/month). A bit farther from campus — okada/keke rides needed." },
      { heading: "AI Negotiation tip", detail: "Use our Accommodation AI to negotiate prices — it knows the minimum price each landlord will accept." },
    ],
  },
  {
    icon: Utensils,
    title: "Food & Eating",
    color: "from-teal-500 to-emerald-500",
    items: [
      { heading: "Mama put bukas", detail: "Cheapest and most filling option. Solid meals from ₦300–₦600. Find them behind the engineering block." },
      { heading: "Campus cafeteria", detail: "More expensive but cleaner. Good for when you have a long day on campus." },
      { heading: "Pepper soup spots", detail: "Popular for evening hangouts. Usually near off-campus hostels in Oye town." },
      { heading: "Cooking tip", detail: "Learning to cook simple meals saves serious money. A bag of rice goes a long way." },
    ],
  },
  {
    icon: Wifi,
    title: "Internet & Utilities",
    color: "from-sky-500 to-cyan-500",
    items: [
      { heading: "MTN & Airtel are best", detail: "Both have decent coverage in Oye-Ekiti. MTN tends to be stronger inside campus." },
      { heading: "Library WiFi", detail: "Free and available. Best for heavy downloads, GitHub pushes, and long study sessions." },
      { heading: "Pre-paid meters", detail: "Most off-campus accommodations use pre-paid meters. Budget ₦2,000–₦4,000/month for electricity." },
      { heading: "Generator backup", detail: "Power cuts are regular. Confirm if your hostel has a generator before paying rent." },
    ],
  },
  {
    icon: BookOpen,
    title: "Academic Tips",
    color: "from-cyan-600 to-blue-500",
    items: [
      { heading: "Register courses early", detail: "Course registration opens at the start of each semester. Latecomers miss out on some courses." },
      { heading: "Build connections early", detail: "Senior students are your best resource. Be respectful and most will help you with notes and past questions." },
      { heading: "Past questions matter", detail: "FUOYE lecturers often repeat or re-style questions. Get at least 3 years of past papers per course." },
      { heading: "CGPA management", detail: "Your 100L and 200L results set the foundation of your CGPA. Take them seriously." },
    ],
  },
  {
    icon: ShoppingBag,
    title: "Shopping & Services",
    color: "from-teal-600 to-cyan-600",
    items: [
      { heading: "Oye town market", detail: "Main market in town. Good for provisions, clothes, and household items at affordable prices." },
      { heading: "Banks & ATMs", detail: "Zenith, GTBank and First Bank ATMs are available in Oye town. Carry some cash — network fails." },
      { heading: "POS transactions", detail: "Common everywhere. Very useful when ATMs are unavailable or networks are slow." },
      { heading: "Printing & photocopy", detail: "Multiple printing spots around FUOYE main gate. Very cheap — always carry documents digitally." },
    ],
  },
  {
    icon: Users,
    title: "Social Life",
    color: "from-cyan-500 to-sky-600",
    items: [
      { heading: "Departmental associations", detail: "Every department has an association. Join early — they organise events, trips and career talks." },
      { heading: "FUOYE orientation week", detail: "Your first week matters. Attend all sessions and meet as many people as possible." },
      { heading: "Night walks caution", detail: "Oye town is generally safe but be cautious at night, especially as a fresh student." },
      { heading: "Side hustle culture", detail: "Many FUOYE students run side hustles. Joining Tobix Tech is a great way to build skills with income potential." },
    ],
  },
]

export default function CampusLifePage() {
  return (
    <main className="min-h-screen bg-white dark:bg-slate-950">
      {/* Hero */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-cyan-950 via-slate-900 to-teal-950">
        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <Badge className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">Insider Guide</Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-white text-balance">
            Surviving & thriving at{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">FUOYE</span>
          </h1>
          <p className="text-slate-400 max-w-xl mx-auto text-lg">
            Real tips from a FUOYE Computer Science student — from where to eat to how to manage CGPA. No fluff, just
            what actually works.
          </p>
        </div>
      </section>

      {/* Alert */}
      <div className="bg-cyan-600/10 border-b border-cyan-500/20 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-start gap-3 text-sm text-cyan-700 dark:text-cyan-300">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>
            This guide is based on real student experience at FUOYE. Some details (prices, regulations) may change each
            session — always verify with current students.
          </span>
        </div>
      </div>

      {/* Sections */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-14">
          {sections.map((section) => {
            const Icon = section.icon
            return (
              <div key={section.title}>
                <div className="flex items-center gap-3 mb-6">
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${section.color} flex items-center justify-center`}
                  >
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">{section.title}</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {section.items.map((item) => (
                    <Card
                      key={item.heading}
                      className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <CardContent className="p-5">
                        <h3 className="text-slate-900 dark:text-white font-semibold text-sm mb-2">{item.heading}</h3>
                        <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{item.detail}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* CTAs */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-cyan-950 to-slate-900">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          {[
            { label: "Find Accommodation", desc: "Use AI to negotiate the best hostel price", href: "/accommodation" },
            { label: "Join the Community", desc: "Connect with other FUOYE students on WhatsApp", href: "/community" },
            { label: "JAMB & Admission Guide", desc: "Step-by-step guide to getting into FUOYE", href: "/jamb-guide" },
          ].map((cta) => (
            <Card key={cta.label} className="bg-slate-800/50 border border-cyan-500/10 hover:border-cyan-500/30 transition-colors">
              <CardContent className="p-6 space-y-3">
                <h3 className="text-white font-bold">{cta.label}</h3>
                <p className="text-slate-400 text-sm">{cta.desc}</p>
                <Button
                  asChild
                  size="sm"
                  className="bg-gradient-to-r from-cyan-500 to-teal-500 text-white border-0 w-full"
                >
                  <Link href={cta.href}>
                    Go <ArrowRight className="ml-2 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </main>
  )
}
