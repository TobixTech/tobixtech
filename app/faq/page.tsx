import Link from "next/link"
import type { Metadata } from "next"
import { ChevronRight, HelpCircle, GraduationCap, Home, BookOpen, MessageCircle } from "lucide-react"
import { FaqLd, BreadcrumbLd } from "@/components/seo/json-ld"

const BASE_URL = "https://tobixtech.name.ng"

export const metadata: Metadata = {
  title: "FUOYE FAQ — Cut-off Marks, Accommodation, JAMB 2026 Answers",
  description:
    "Frequently asked questions about Federal University Oye-Ekiti (FUOYE) — JAMB cut-off marks for 2026/2027, post-UTME, accommodation prices around Oye-Ekiti, hostel safety, course choices, fees, and student life. Answered by a current FUOYE Software Engineering student.",
  keywords: [
    "FUOYE FAQ",
    "FUOYE cut off mark 2026",
    "JAMB cut off FUOYE",
    "FUOYE accommodation FAQ",
    "Oye-Ekiti rent prices",
    "FUOYE post UTME",
    "FUOYE school fees",
    "FUOYE departments",
    "is FUOYE good",
    "Federal University Oye-Ekiti questions",
  ],
  alternates: { canonical: `${BASE_URL}/faq` },
  openGraph: {
    title: "FUOYE FAQ — Cut-off Marks, Accommodation & JAMB 2026 Answers",
    description:
      "Real answers to the questions every FUOYE candidate asks — cut-off marks, accommodation prices, post-UTME, fees, hostel safety, more.",
    url: `${BASE_URL}/faq`,
    type: "article",
  },
  robots: { index: true, follow: true },
}

// =====================================================================
// THE FAQ DATA — every entry here becomes:
//   1. An FAQPage schema entry (Google rich result eligible)
//   2. Visible HTML on the page (crawlable text)
//   3. A potential answer snippet in Google AI Overviews
//
// Keep questions phrased exactly how students type them into Google.
// =====================================================================
const FAQ_GROUPS: { title: string; icon: typeof HelpCircle; items: { q: string; a: string }[] }[] = [
  {
    title: "Admission & Cut-off Marks",
    icon: GraduationCap,
    items: [
      {
        q: "What is the FUOYE cut-off mark for 2026/2027?",
        a: "FUOYE's general JAMB cut-off mark for 2026/2027 is expected to be 160, but each department sets its own departmental cut-off after post-UTME. High-demand courses like Medicine & Surgery typically need 230+, Nursing 220+, Law 220+, Computer Science / Software Engineering 200+, Engineering 200+, while Arts and Education courses accept 180+. The exact figures are announced by FUOYE after JAMB releases UTME results.",
      },
      {
        q: "How do I apply for admission to FUOYE?",
        a: "First, register and write JAMB UTME with FUOYE as your first-choice institution. After your UTME score is released, register and pay for FUOYE's post-UTME screening on the FUOYE portal (portal.fuoye.edu.ng). Print your post-UTME slip, attend screening, then check the merit list when admissions are released. You then accept admission on JAMB CAPS and proceed to clearance with your O-Level results, JAMB result slip, birth certificate, and other documents.",
      },
      {
        q: "What JAMB score do I need for Software Engineering at FUOYE?",
        a: "Software Engineering at FUOYE typically requires a JAMB score of 200 or above, plus a strong post-UTME performance. Competition for the Faculty of Computing has grown sharply in the last three years — aiming for 220+ gives you a much safer cushion.",
      },
      {
        q: "Does FUOYE accept second choice candidates?",
        a: "FUOYE primarily admits first-choice candidates. If you put FUOYE as second choice you can still be admitted, but only after first-choice candidates have been considered, and usually only if there are unfilled slots — which is rare for competitive courses.",
      },
      {
        q: "How much is the FUOYE post-UTME form?",
        a: "The FUOYE post-UTME screening fee for 2026/2027 is around ₦2,000–₦2,500 (subject to FUOYE's official confirmation each year). Payment is made on the FUOYE portal during the post-UTME registration window.",
      },
    ],
  },
  {
    title: "Accommodation & Housing",
    icon: Home,
    items: [
      {
        q: "How much does accommodation cost near FUOYE?",
        a: "Accommodation prices around FUOYE depend on the area and room type. Self-contained rooms range from ₦150,000–₦450,000 per year, shared apartments from ₦80,000–₦200,000 per occupant, and hostel beds from ₦70,000–₦150,000. Mask Villa, Ilemoba, and the area behind the Engineering faculty are the most popular zones and tend to be slightly more expensive because they're closest to the gate.",
      },
      {
        q: "Is it safe to stay off-campus near FUOYE?",
        a: "Yes — Oye-Ekiti is generally a safe and quiet town and most FUOYE students live off-campus. The areas closest to the main gate and behind Engineering are well-populated by students, which makes them safer. Always physically inspect a property before paying any rent and avoid sending money to anyone you haven't met or whose listing you can't verify.",
      },
      {
        q: "What are the best areas to stay near FUOYE?",
        a: "Mask Villa, Ilemoba, Oloriewe, and the streets behind the Engineering faculty are the most popular student areas. Mask Villa is closest to the main gate and most expensive; Ilemoba and Oloriewe are slightly further but cheaper. Use the AI Accommodation Finder on this site to see verified, currently-available listings with photos, prices, and landlord WhatsApp contacts.",
      },
      {
        q: "Can I find a roommate to share rent at FUOYE?",
        a: "Yes. The Tobix Tech accommodation finder has a built-in roommate-matching feature — when you select a shared apartment, it pairs you with another verified student looking to split the same place. You both confirm each other before any payment and only pay your share once everyone agrees.",
      },
      {
        q: "When should I start looking for FUOYE accommodation?",
        a: "Start looking as soon as you accept admission on JAMB CAPS — at least 4–6 weeks before resumption. Good rooms in popular areas like Mask Villa get taken quickly. If you wait until the first week of school, you'll either pay a premium or end up far from campus.",
      },
    ],
  },
  {
    title: "JAMB & Post-UTME",
    icon: BookOpen,
    items: [
      {
        q: "When is JAMB 2026 registration?",
        a: "JAMB UTME registration usually opens between January and February each year, with the exam typically written between April and May. Visit the official JAMB website (jamb.gov.ng) for the current year's exact dates and never pay anyone outside an accredited CBT centre to register on your behalf.",
      },
      {
        q: "How do I prepare for FUOYE post-UTME?",
        a: "FUOYE post-UTME is an aptitude test on your subject combination plus general reasoning. Practice past questions from the last 3 years (available on the FUOYE post-UTME guide page on this site), brush up on JAMB syllabus topics for your subjects, and arrive at the venue with your post-UTME slip, JAMB result slip, and a valid ID. The test is computer-based.",
      },
      {
        q: "What documents do I need for FUOYE clearance?",
        a: "For FUOYE clearance you'll need: your original JAMB result slip, original O-Level certificate (WAEC/NECO), admission letter, birth certificate, state of origin certificate, passport photographs (white background, around 10), national ID/NIN slip, and proof of acceptance fee payment. Bring photocopies of everything plus the originals for verification.",
      },
    ],
  },
  {
    title: "Campus Life & Money",
    icon: MessageCircle,
    items: [
      {
        q: "How much do FUOYE students spend on food per month?",
        a: "On average, FUOYE students spend ₦15,000–₦30,000 per month on feeding, depending on whether they cook in their room, eat at canteens on campus, or use food spots in Oye town. Cooking in your room is by far the cheapest — a small gas cylinder, basic utensils, and bulk-bought staples can cut your food cost by half.",
      },
      {
        q: "Is there internet on FUOYE campus?",
        a: "FUOYE provides limited campus Wi-Fi in some buildings, but coverage is inconsistent. Most students rely on personal mobile data — MTN and Airtel have the strongest signal in Oye-Ekiti, followed by Glo. A reliable mobile router or a phone with hotspot capability is essential if you're studying tech-related courses.",
      },
      {
        q: "Can I work or earn money while studying at FUOYE?",
        a: "Yes. Many FUOYE students freelance (graphic design, content writing, web development), tutor JAMB candidates, sell phone accessories, run small food businesses, or take online courses (like Tobix Tech digital marketing) and start running ads for clients. The town has reliable enough internet for remote work if you have your own data plan.",
      },
      {
        q: "What should I bring as a fresh FUOYE student?",
        a: "Bring all original certificates (JAMB, O-Level, birth, state of origin), 10+ passport photos, bedding (mattress, pillow, sheets, blanket), cooking utensils (pot, plates, cutlery, spoon), a rechargeable fan or standing fan, an extension box, your laptop and chargers, basic medications, and enough cash to cover accommodation deposit + first month feeding before you settle in.",
      },
    ],
  },
]

export default function FaqPage() {
  // Flatten for FAQPage schema (Google takes ALL items, no limit needed)
  const flat = FAQ_GROUPS.flatMap((g) => g.items).map((it) => ({
    question: it.q,
    answer: it.a,
  }))

  return (
    <>
      <FaqLd id="schema-faq-page" items={flat} />
      <BreadcrumbLd
        items={[
          { name: "Home", url: BASE_URL },
          { name: "FAQ", url: `${BASE_URL}/faq` },
        ]}
      />

      <div className="min-h-screen bg-[#080d17] text-white pt-20">
        {/* ── Hero ── */}
        <section className="relative px-4 md:px-12 lg:px-24 py-14 md:py-20 overflow-hidden border-b border-white/5">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="max-w-4xl mx-auto relative">
            <div className="flex items-center gap-3 mb-5">
              <div className="h-px w-10 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">
                FUOYE FAQ
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold leading-tight tracking-tight text-pretty mb-5">
              Real answers to the{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-sky-400">
                questions every FUOYE candidate asks
              </span>
            </h1>
            <p className="text-gray-400 text-sm md:text-base leading-relaxed max-w-2xl">
              Cut-off marks, accommodation prices, post-UTME, school fees, hostel safety, food cost,
              campus internet — everything answered by a current FUOYE Software Engineering student
              (Ikeh Dominion). Got a question that&apos;s not here?{" "}
              <Link href="/talk" className="text-cyan-400 hover:underline font-semibold">
                Ask Tobix on Talk
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ── FAQ Groups ── */}
        <section className="px-4 md:px-12 lg:px-24 py-10 md:py-16">
          <div className="max-w-4xl mx-auto space-y-12">
            {FAQ_GROUPS.map((group) => {
              const Icon = group.icon
              return (
                <div key={group.title} className="space-y-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-9 h-9 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                      <Icon className="h-4 w-4 text-cyan-400" />
                    </div>
                    <h2 className="text-lg md:text-xl font-bold">{group.title}</h2>
                  </div>

                  <div className="space-y-3">
                    {group.items.map((it, i) => (
                      <details
                        key={i}
                        className="group bg-[#0f1929] border border-white/8 rounded-2xl overflow-hidden hover:border-cyan-400/30 transition-colors"
                      >
                        <summary className="cursor-pointer list-none px-5 py-4 flex items-start justify-between gap-3">
                          <h3 className="text-white text-sm md:text-base font-semibold leading-snug pr-4">
                            {it.q}
                          </h3>
                          <ChevronRight className="h-4 w-4 text-gray-500 group-open:rotate-90 transition-transform shrink-0 mt-1" />
                        </summary>
                        <div className="px-5 pb-5 -mt-1">
                          <p className="text-gray-400 text-sm leading-relaxed">{it.a}</p>
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="px-4 md:px-12 lg:px-24 py-12 border-t border-white/5">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <h3 className="text-xl md:text-2xl font-bold">Got a question that&apos;s not here?</h3>
            <p className="text-gray-400 text-sm">
              Ask Tobix directly on the community board — every reply is public so future students
              can learn from your question too.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/talk"
                className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold text-sm px-6 py-2.5 rounded-xl transition-colors"
              >
                Ask on Talk to Tobix
              </Link>
              <Link
                href="/admission"
                className="border border-white/15 hover:bg-white/5 text-white text-sm px-6 py-2.5 rounded-xl transition-colors"
              >
                See cut-off marks
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
