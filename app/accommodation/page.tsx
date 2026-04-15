import { createClient } from "@/lib/supabase/server"
import type { Metadata } from "next"
import Script from "next/script"
import AccommodationClient from "./client"

const PAGE_URL = "https://tobixtech.name.ng/accommodation"
const OG_IMAGE = "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg"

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
          text: "Student accommodation near FUOYE in Oye-Ekiti varies by room type and location. Self-contained rooms (single room with private bathroom and kitchen) typically cost between NGN 250,000 and NGN 350,000 per year. Shared rooms and face-me-I-face-you flats are cheaper, ranging from NGN 80,000 to NGN 150,000 per year. Browse current verified listings and negotiate prices at tobixtech.name.ng/accommodation.",
        },
      },
      {
        "@type": "Question",
        name: "Where can I find verified rooms near FUOYE?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Tobix Technology (built by FUOYE student Ikeh Dominion) has a verified accommodation listing page at tobixtech.name.ng/accommodation where you can browse self-contained rooms and shared flats near FUOYE campus in Oye-Ekiti. You can also use TobixAI on the page to negotiate the best price with landlords.",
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
      <AccommodationClient accommodations={listings} />
    </>
  )
}
