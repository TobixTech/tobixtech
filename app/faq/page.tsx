import Link from "next/link"
import type { Metadata } from "next"
import {
  ChevronRight,
  HelpCircle,
  GraduationCap,
  Home,
  BookOpen,
  MessageCircle,
  Calculator,
} from "lucide-react"
import { FaqLd, BreadcrumbLd } from "@/components/seo/json-ld"
import { ScreeningCalculatorButton } from "@/components/screening-calculator"

const BASE_URL = "https://tobixtech.name.ng"

export const metadata: Metadata = {
  title: "FUOYE FAQ — Cut-off Marks, Screening, JAMB 2026 Answers",
  description:
    "Frequently asked questions about Federal University Oye-Ekiti (FUOYE) — JAMB cut-off marks for 2026/2027, the FUOYE screening formula (UTME + O'Level + sittings = 100), accommodation prices around Oye-Ekiti, hostel safety, course choices, fees, and student life. Answered by a current FUOYE Software Engineering student.",
  keywords: [
    "FUOYE FAQ",
    "FUOYE cut off mark 2026",
    "JAMB cut off FUOYE",
    "FUOYE screening 2026",
    "FUOYE post UTME",
    "does FUOYE write post UTME",
    "FUOYE accommodation FAQ",
    "Oye-Ekiti rent prices",
    "FUOYE school fees",
    "FUOYE departments",
    "FUOYE change of course",
    "Federal University Oye-Ekiti questions",
  ],
  alternates: { canonical: `${BASE_URL}/faq` },
  openGraph: {
    title: "FUOYE FAQ — Cut-off Marks, Screening & JAMB 2026 Answers",
    description:
      "Real answers to the questions every FUOYE candidate asks — cut-off marks, the screening formula, accommodation prices, fees, hostel safety, more.",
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
// All "Post-UTME" wording has been fact-checked against FUOYE's
// actual process: FUOYE does NOT run a Post-UTME exam. They use a
// fixed screening formula (UTME 60 + O'Level 30 + sittings 10 = 100).
// Every answer below now reflects that, and the new "Does FUOYE
// offer Post-UTME?" question makes the correction explicit.
// =====================================================================
const FAQ_GROUPS: { title: string; icon: typeof HelpCircle; items: { q: string; a: string }[] }[] = [
  {
    title: "FUOYE Screening (the big correction)",
    icon: Calculator,
    items: [
      {
        q: "Does FUOYE offer Post-UTME?",
        a: "No. FUOYE does NOT run a traditional Post-UTME aptitude exam — and this is one of the most common misconceptions for candidates coming from secondary school. Instead, FUOYE screens candidates using a fixed formula that combines three numbers into one aggregate out of 100: UTME score (max 60 points, calculated as UTME ÷ 400 × 60), O'Level grades (max 30 points from your best 5 credits), and number of sittings (10 points for 1 sitting, 6 points for 2 sittings). Candidates simply upload their O'Level results on the FUOYE screening portal — there is no physical or computer-based test to attend. Your aggregate is then used to rank you against your chosen department's screening point.",
      },
      {
        q: "How does FUOYE calculate screening points in 2026?",
        a: "FUOYE's screening formula for 2026/2027 is: (UTME score ÷ 400 × 60) + sum of best 5 O'Level credits + sittings bonus = total out of 100. O'Level grades convert as A1 = 6 pts, B2 = 5, B3 = 4, C4 = 3, C5 = 2, C6 = 1. Sittings: 1 sitting = 10 points, 2 sittings = 6 points. A credit pass in English Language and Mathematics is mandatory regardless of your aggregate. Use the screening calculator on this site (or on the /admission page) to compute yours instantly.",
      },
      {
        q: "Is FUOYE screening online or physical?",
        a: "FUOYE screening for 2026/2027 is fully online. After you write JAMB, you log into the FUOYE screening portal (portal.fuoye.edu.ng), pay the screening fee, fill in your O'Level results and the relevant subjects for your course, and submit. The system computes your aggregate using the official formula. There is no exam venue and no computer-based test to attend.",
      },
      {
        q: "How much is the FUOYE screening fee for 2026/2027?",
        a: "The FUOYE screening fee for 2026/2027 is around ₦2,000–₦2,500 (subject to FUOYE's official confirmation each year). Payment is made on the FUOYE portal during the screening application window — usually June to August, after JAMB releases UTME results.",
      },
      {
        q: "What's the difference between JAMB cut-off and FUOYE screening point?",
        a: "JAMB cut-off is the minimum UTME score (out of 400) required to even be considered for a department — for FUOYE, that's typically 160 for general courses and 200+ for competitive ones (Medicine, Nursing, Law, Software Engineering). The screening point is your final aggregate out of 100, computed from UTME + O'Level + sittings. You must meet BOTH: clear the JAMB cut-off and have a screening aggregate at or above the department's screening point. The screening point is what actually decides admission.",
      },
      {
        q: "How many sittings does FUOYE accept for O'Level?",
        a: "FUOYE accepts a maximum of 2 sittings for your O'Level (e.g. May/June WAEC + November/December WAEC, or WAEC + NECO). However, candidates with one sitting earn 10 sitting points, while two sittings earn only 6 — a 4-point penalty that often makes the difference between admission and Change of Course at competitive departments.",
      },
      {
        q: "Does FUOYE accept NABTEB, NECO and GCE for O'Level?",
        a: "Yes. FUOYE accepts WAEC SSCE, NECO SSCE, NABTEB, and GCE (Cambridge or West African) results — as long as the credits cover the required subjects for your chosen course, including English Language and Mathematics. Combined results across two boards in two sittings are accepted (with the 6-point sittings penalty).",
      },
    ],
  },
  {
    title: "Admission & Cut-off Marks",
    icon: GraduationCap,
    items: [
      {
        q: "What is the FUOYE cut-off mark for 2026/2027?",
        a: "FUOYE's general JAMB cut-off mark for 2026/2027 is expected to be 160, but each department then sets its own screening point (out of 100) which is what really decides admission. High-demand courses like Medicine & Surgery typically need 230+ in JAMB plus a screening aggregate of 70+, Nursing 220+ JAMB and 70+ aggregate, Law 220+ JAMB and 65+ aggregate, Computer Science / Software Engineering 200+ JAMB and 65+ aggregate, while Arts and Education courses accept 180+ JAMB and 50+ aggregate. The exact figures are announced after JAMB releases UTME results.",
      },
      {
        q: "How do I apply for admission to FUOYE in 2026/2027?",
        a: "Step 1: register and write JAMB UTME with FUOYE as your first-choice institution. Step 2: when UTME results drop, log into the FUOYE screening portal (portal.fuoye.edu.ng), pay the screening fee, and submit your O'Level results — the system computes your aggregate. Step 3: when admission lists are published, check your status on JAMB CAPS and accept your offer. Step 4: proceed to clearance with your O-Level results, JAMB result slip, birth certificate, and other documents.",
      },
      {
        q: "What JAMB score do I need for Software Engineering at FUOYE?",
        a: "Software Engineering at FUOYE typically requires a JAMB score of 200 or above, plus a screening aggregate of around 65+/100. Competition for the Faculty of Computing has grown sharply in the last three years — aiming for 220+ in JAMB with strong O'Levels (mostly A1/B2 in single sitting) gives you a much safer cushion. Use the screening calculator on /admission to see exactly where you stand.",
      },
      {
        q: "What JAMB score do I need for Medicine at FUOYE?",
        a: "Medicine & Surgery (MBBS) at FUOYE typically requires 230+ in JAMB plus a screening aggregate of 70+/100, which in practice means single-sitting O'Levels with mostly A1s. Nursing follows close behind at 220+ JAMB and 68+ aggregate. These are the two most competitive admissions on the FUOYE campus — every year hundreds of qualified candidates miss out. Have a Plan B department ready.",
      },
      {
        q: "Does FUOYE accept second-choice candidates?",
        a: "FUOYE primarily admits first-choice candidates. If you put FUOYE as second choice you can still be admitted, but only after first-choice candidates have been considered, and usually only if there are unfilled slots — which is rare for competitive courses. To maximise your chances, put FUOYE as your first choice.",
      },
      {
        q: "Will FUOYE increase its cut-off mark in 2026?",
        a: "FUOYE's cut-off mark is set after the JAMB Admission Policy Meeting (typically held in May each year). For 2026/2027 the expectation, based on past years, is that the general cut-off remains at 160 with competitive departments requiring 200+. Whether departmental screening points rise depends on this year's overall UTME performance — when JAMB scores trend higher nationally, FUOYE's bar usually moves up. We update this page within hours of any official change.",
      },
      {
        q: "What if I scored below 160 in JAMB 2026?",
        a: "Scoring below 160 in JAMB 2026 means you do not meet FUOYE's general university cut-off. Your three real options are: (1) Use JAMB's Change of Institution window to switch to a polytechnic or college of education with a 100–140 cut-off, (2) Use Change of Course to a less competitive department in a state university with a lower cut-off, or (3) Take this year to retake JAMB next year with a focused prep plan. FUOYE will not admit below 160.",
      },
      {
        q: "Can I do Change of Institution to FUOYE after JAMB?",
        a: "Yes. JAMB usually opens the Change of Institution / Course window 2–4 weeks after the policy meeting, and it stays open for several weeks. If your UTME score and O'Level grades meet FUOYE's requirements for your target department, you can switch FUOYE in as your first choice via the JAMB portal. Pay the change fee on JAMB, then proceed with FUOYE screening as normal. Don't wait — the window closes without warning when JAMB declares admissions complete.",
      },
      {
        q: "Does FUOYE accept awaiting result for 2026/2027?",
        a: "FUOYE generally does NOT accept awaiting result for clearance — you need your full O'Level result before screening application closes. Some sessions FUOYE has temporarily allowed candidates with awaiting result to apply, on the strict condition that they upload the result before clearance. Check the official FUOYE 2026/2027 brochure on portal.fuoye.edu.ng for that year's exact policy, and assume the strict version (no awaiting result) until proven otherwise.",
      },
      {
        q: "When will the FUOYE 2026/2027 admission list be released?",
        a: "Based on the last 4 admission cycles, FUOYE's first-batch admission list typically drops between September and October, with supplementary lists running through November and into December. Timing depends on when JAMB approves FUOYE's admission list. Check JAMB CAPS daily once screening closes — admission status often shows there before FUOYE officially announces it.",
      },
      {
        q: "Does FUOYE consider catchment area in admission?",
        a: "Yes. FUOYE gives a marginal edge to candidates from its catchment states — Ekiti, Ondo, Osun, Kogi and Kwara. The advantage is small (typically equivalent to 1–3 aggregate points) and only kicks in when two candidates have very close scores. Catchment alone does not save a candidate whose aggregate is well below the department's screening point.",
      },
      {
        q: "How long does FUOYE clearance take in 2026?",
        a: "FUOYE clearance typically takes 1–2 weeks after you accept admission on JAMB CAPS. The actual physical clearance on campus is usually completed in 1–2 days if your documents are complete and verified. Bring originals AND photocopies of: JAMB result slip, JAMB admission letter, O'Level result, birth certificate, state of origin certificate, NIN slip, and 10 passport photos with white background.",
      },
      {
        q: "Can I defer FUOYE admission to next year?",
        a: "Yes — but only after you have formally accepted the admission and completed the initial clearance. You apply for deferral through the Registry/Admissions Office stating valid reasons (medical, family emergency, financial). Approval is at FUOYE's discretion and is granted for a maximum of one academic session. Deferral is NOT the same as 'I'll just wait until next year' — that means losing the offer entirely.",
      },
    ],
  },
  {
    title: "JAMB 2026 (recent jambite questions)",
    icon: BookOpen,
    items: [
      {
        q: "When is JAMB 2026 registration?",
        a: "JAMB UTME registration usually opens between January and February each year, with the exam typically written between April and May. Visit the official JAMB website (jamb.gov.ng) for the current year's exact dates and never pay anyone outside an accredited CBT centre to register on your behalf.",
      },
      {
        q: "How do I prepare for JAMB 2026 if I'm targeting FUOYE?",
        a: "Targeted prep beats general prep. Step 1: confirm your subject combination on JAMB's brochure for your FUOYE course — get this WRONG and your result is invalidated. Step 2: practice past questions from the last 5 years (heavily repeated patterns). Step 3: take timed mock CBT tests weekly using the JAMB CBT app — most candidates lose marks to time pressure, not knowledge. Step 4: focus extra hours on your weakest subject — your final score is your weakest subject's worst day. The /jamb-guide page on this site has FUOYE-specific JAMB tips.",
      },
      {
        q: "How do I check my JAMB 2026 result?",
        a: "Three official ways: (1) SMS — send 'UTMERESULT' to 55019 from the phone number you registered with on JAMB, costs around ₦50, (2) Log into the JAMB e-facility portal (portal.jamb.gov.ng) with your registered email, (3) Check on the official JAMB result-checking page once results drop. Avoid third-party 'result checkers' — they are usually scams that just SMS-check on your behalf for inflated fees.",
      },
      {
        q: "Will JAMB 2026 use the same syllabus as 2025?",
        a: "JAMB syllabus is reviewed every few years and minor updates can happen between sessions. For 2026, treat the 2025 syllabus as your baseline but check JAMB's official site (jamb.gov.ng) within 2 weeks of registration opening for any updates. Subjects most affected by syllabus changes historically are Government, Literature in English, and CRS/IRS — pay extra attention to those.",
      },
      {
        q: "What documents do I need for FUOYE clearance after JAMB?",
        a: "For FUOYE clearance bring: original JAMB result slip, original JAMB admission letter, original O-Level certificate (WAEC/NECO/NABTEB) and a verified scratch card if available, original birth certificate, original state of origin certificate, original NIN slip, 10+ passport photographs (white background), proof of acceptance fee payment, and photocopies of EVERYTHING. A medical fitness certificate from a recognised hospital is also typically required.",
      },
      {
        q: "Can I write JAMB without WAEC/NECO?",
        a: "Yes — you can sit JAMB UTME without an O'Level result in hand, and many awaiting-result candidates do. However, you cannot complete FUOYE screening or clearance without your O'Level — and FUOYE's screening formula adds 30 points from O'Level grades, which is 30% of your aggregate. Going into screening without an O'Level result effectively guarantees you fall short of any competitive department.",
      },
      {
        q: "Does FUOYE require a specific subject combination?",
        a: "Yes — every FUOYE department has a JAMB subject combination listed in the JAMB brochure. For example: Software Engineering = English, Mathematics, Physics, Chemistry; Medicine = English, Biology, Chemistry, Physics; Law = English, Literature, Government, plus one elective. If you sat the wrong combination, FUOYE cannot admit you regardless of your score. Always verify your combination against the JAMB brochure BEFORE registering UTME.",
      },
      {
        q: "What is the penalty for malpractice in JAMB 2026?",
        a: "JAMB has strict zero-tolerance rules. Confirmed malpractice in UTME results in: result cancellation for that year, blacklisting from JAMB for up to 3 years, possible criminal prosecution under the JAMB Act, and a permanent record that follows you to any future application. The candidate AND any complicit invigilator are both liable. Don't risk it — practice fairly, read past questions, and trust your prep.",
      },
      {
        q: "Can I transfer to FUOYE from another university?",
        a: "Yes — inter-university transfer to FUOYE is possible after you have completed at least 100-level (and typically only into the same or similar course). You apply through the FUOYE Registrar's office with your current university's transcript, an official letter of good standing, and your JAMB admission letter. Approval is at FUOYE's discretion and depends on space in the target department. The transfer process takes 1–2 semesters.",
      },
    ],
  },
  {
    title: "Accommodation & Housing",
    icon: Home,
    items: [
      {
        q: "How much does accommodation cost near FUOYE in 2026?",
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
            <p className="text-gray-400 text-sm md:text-base leading-relaxed max-w-2xl mb-5">
              Cut-off marks, the FUOYE screening formula (no, FUOYE doesn&apos;t run a Post-UTME
              exam), accommodation prices, school fees, hostel safety, food cost, campus internet —
              everything answered by a current FUOYE Software Engineering student (Ikeh Dominion).
              Got a question that&apos;s not here?{" "}
              <Link href="/talk" className="text-cyan-400 hover:underline font-semibold">
                Ask Tobix on Talk
              </Link>
              .
            </p>
            {/* Quick CTA — most aspirants landing on the FAQ are
                trying to figure out whether their score gets them in.
                Surface the calculator inside the hero so they can
                resolve that in one tap. */}
            <ScreeningCalculatorButton
              size="lg"
              label="Calculate My Screening Points"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#080d17] shadow-lg shadow-cyan-400/20 transition-all"
            />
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
