import {policy} from "@/lib/revenue/core"
import {launchEnabled} from "@/lib/unibix/launch-controls"
import {ShareButton} from "@/components/talk/share-button"
import { createClient } from "@/lib/supabase/server"
import type { Metadata } from "next"
import Script from "next/script"
import Link from "next/link"
import { MessageCircle, ArrowRight, Users } from "lucide-react"
import AccommodationClient from "./client"
import { AccommodationStudyLink } from "@/components/accommodation-study-link"

const PAGE_URL = "https://tobixfuoye.com.ng/accommodation"
const OG_IMAGE = "https://tobixfuoye.com.ng/tbxfuoye.png"

export const metadata: Metadata = {
  title: "Student Accommodation Near FUOYE 2026/2027 | Verified Rooms Oye-Ekiti | Tobix Technology",
  description:
    "Find verified, affordable student accommodation near Federal University Oye-Ekiti (FUOYE) in Oye-Ekiti, Ekiti State 2026/2027. Browse self-contained rooms, shared flats, and hostels. Negotiate the best price using TobixAI — built by Ikeh Dominion, a FUOYE Software Engineering student.",
  keywords: [
    "FUOYE accommodation 2026",
    "FUOYE accommodation 2026 2027",
    "student accommodation near FUOYE",
    "rooms for rent Oye-Ekiti 2026",
    "FUOYE hostel 2026 2027",
    "cheap student rooms FUOYE",
    "off-campus accommodation Federal University Oye-Ekiti",
    "self-contained rooms near FUOYE",
    "student housing Oye-Ekiti Ekiti State",
    "FUOYE off campus room price 2026",
    "how to find accommodation FUOYE",
    "FUOYE room rent self contained",
    "AI accommodation negotiation FUOYE",
    "Tobix Technology FUOYE accommodation",
    "Ikeh Dominion FUOYE accommodation",
    "FUOYE roommate finder",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: PAGE_URL,
    siteName: "Tobix Technology",
    title: "Student Accommodation Near FUOYE 2026/2027 | Negotiate with AI | Tobix Technology",
    description:
      "Browse verified student rooms and hostels near FUOYE (Federal University Oye-Ekiti) 2026/2027. Use TobixAI to negotiate the best price. Built by Ikeh Dominion, FUOYE student.",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "FUOYE Student Accommodation 2026 — Tobix Technology" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Student Accommodation Near FUOYE 2026/2027 | Negotiate with AI",
    description: "Browse verified rooms near FUOYE and negotiate prices with TobixAI. Built by Ikeh Dominion.",
    images: [OG_IMAGE],
    creator: "@tobixtechnology",
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
}

export default async function AccommodationPage() {
  const supabase = await createClient()
  const { data: accommodations } = await supabase
    .from("accommodations")
    .select("*")
    .eq("is_available", true)
    .order("created_at", { ascending: false })

  const managed = !!(await policy())?.rentals && await launchEnabled("accommodations")
  const listings = accommodations ?? []

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Student Accommodation Near FUOYE",
    description: "Verified student rooms, self-contained apartments, and hostels near Federal University Oye-Ekiti (FUOYE) in Oye-Ekiti, Ekiti State.",
    url: PAGE_URL,
    numberOfItems: listings.length,
    itemListElement: listings.map((l, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Accommodation",
        name: l.name,
        description: l.description ?? `${l.type} accommodation near FUOYE in ${l.location}`,
        address: { "@type": "PostalAddress", addressLocality: l.location ?? "Oye-Ekiti", addressRegion: "Ekiti State", addressCountry: "NG" },
        priceRange: `NGN ${l.min_price?.toLocaleString()} - NGN ${l.max_price?.toLocaleString()}`,
        amenityFeature: (l.amenities ?? []).map((a: string) => ({ "@type": "LocationFeatureSpecification", name: a, value: true })),
      },
    })),
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How much does accommodation near FUOYE cost?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Student accommodation near FUOYE in Oye-Ekiti varies by room type and location. Self-contained rooms (single room with private bathroom and kitchen) typically cost between NGN 250,000 and NGN 350,000 per year. Shared rooms and face-me-I-face-you flats are cheaper, ranging from NGN 80,000 to NGN 150,000 per year. Browse current verified listings and negotiate prices at tobixfuoye.com.ng/accommodation.",
        },
      },
      {
        "@type": "Question",
        name: "Where can I find verified rooms near FUOYE?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Tobix Technology (built by FUOYE student Ikeh Dominion) has a verified accommodation listing page at tobixfuoye.com.ng/accommodation where you can browse self-contained rooms and shared flats near FUOYE campus in Oye-Ekiti. You can also use TobixAI on the page to negotiate the best price with landlords.",
        },
      },
      {
        "@type": "Question",
        name: "What areas are close to FUOYE campus?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Areas close to FUOYE campus include Oye-Ekiti town centre, New Town, Unity Road, Arogbo area, and Emure road. Most students find accommodation within a 5 to 20 minute walk from the main campus gate. Proximity to campus generally increases rent price.",
        },
      },
      {
        "@type": "Question",
        name: "Is off-campus accommodation safe near FUOYE?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Most off-campus accommodations near FUOYE are relatively safe. It is advisable to verify listings, visit the property in person before paying any money, and use a trusted platform like Tobix Technology which lists verified accommodations with landlord contacts and community reviews.",
        },
      },
    ],
  }

  return (
    <>
      <Script id="schema-accommodation-list" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }} />
      <Script id="schema-accommodation-faq" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      {/* Talk-to-Tobix banner — server-rendered CTA so the link is in the
          initial HTML and Googlebot can follow it from this high-priority
          page into community threads. Also gives users a path to ask
          accommodation questions when no AI chat is open. */}
      <div className="mx-auto max-w-6xl px-4 py-2"><ShareButton title="FUOYE Student Accommodation" url="https://tobixfuoye.com.ng/accommodation" label="Share accommodation"/></div>
      <div className="bg-gradient-to-r from-cyan-500/10 via-cyan-400/5 to-transparent border-b border-cyan-400/20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-cyan-400/15 flex items-center justify-center flex-shrink-0">
              <MessageCircle className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="text-sm text-foreground leading-snug">
              <span className="font-semibold text-cyan-400">Have questions about FUOYE accommodation?</span>{" "}
              <span className="text-muted-foreground">Ask Tobix and other students directly.</span>
            </p>
          </div>
          <Link
            href="/talk"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#080d17] bg-cyan-400 hover:bg-cyan-300 px-3 py-1.5 rounded-lg transition-colors"
          >
            Talk to Tobix <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-6">
        <Link href="/accommodation/roommate" className="group flex items-center justify-between gap-4 rounded-2xl border border-cyan-400/25 bg-gradient-to-r from-cyan-500/10 to-teal-500/10 p-5 transition-colors hover:border-cyan-300/50">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300"><Users className="h-5 w-5" /></div>
            <div><h2 className="font-bold text-foreground">Find a Roommate</h2><p className="text-sm text-muted-foreground">Tell us your room status and budget, then connect with a compatible student.</p></div>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 text-cyan-300 transition-transform group-hover:translate-x-1" />
        </Link>
        <AccommodationStudyLink />
      </div>
      <div className="mx-auto max-w-6xl px-4 pt-4"><Link className="inline-flex min-h-11 items-center text-sm font-semibold text-cyan-500" href="/plus?view=rentals#rentals">Track my Tobix enquiries →</Link></div>
      <AccommodationClient managed={managed} accommodations={listings} sharedBookingEnabled={process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED === "1"} />
    </>
  )
}
