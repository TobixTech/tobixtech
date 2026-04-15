import { createClient } from "@/lib/supabase/server"
import type { Metadata } from "next"
import Script from "next/script"
import AdmissionClient from "./client"
import { getSiteConfig } from "@/lib/site-config"

const PAGE_URL = "https://tobixtech.name.ng/admission"
const OG_IMAGE = "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg"

export const metadata: Metadata = {
  title: "FUOYE Cut-off Marks 2026/2027 | All Departments & Faculties | Tobix Technology",
  description:
    "Complete FUOYE JAMB cut-off marks and Post-UTME scores for all faculties and departments 2026/2027. Check requirements for Software Engineering, Law, Medicine, Engineering, Sciences and more at Federal University Oye-Ekiti. Updated by Ikeh Dominion, FUOYE Software Engineering student.",
  keywords: [
    "FUOYE cut-off marks 2026",
    "FUOYE cut-off marks 2027",
    "FUOYE JAMB score 2026",
    "Federal University Oye-Ekiti cut-off marks",
    "FUOYE Software Engineering cut-off mark",
    "FUOYE Law cut-off mark",
    "FUOYE Medicine cut-off mark",
    "FUOYE Engineering cut-off",
    "FUOYE post UTME 2026 2027",
    "FUOYE admission requirements 2026",
    "FUOYE departments and cut-off",
    "JAMB score required for FUOYE",
    "how to get admission into FUOYE",
    "FUOYE aggregate score",
    "FUOYE faculties and departments",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: "article",
    locale: "en_NG",
    url: PAGE_URL,
    siteName: "Tobix Technology",
    title: "FUOYE Cut-off Marks 2026/2027 | All Departments & Faculties | Tobix Technology",
    description:
      "Check JAMB cut-off marks and Post-UTME requirements for every department at Federal University Oye-Ekiti (FUOYE) for the 2026/2027 session.",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "FUOYE Cut-off Marks 2026/2027 — Tobix Technology" }],
    authors: ["Ikeh Dominion"],
    publishedTime: "2025-01-01T00:00:00Z",
    modifiedTime: new Date().toISOString(),
    tags: ["FUOYE", "JAMB", "Cut-off marks", "University admission", "Nigeria education"],
  },
  twitter: {
    card: "summary_large_image",
    title: "FUOYE Cut-off Marks 2026/2027 | All Departments",
    description: "JAMB cut-off marks for every FUOYE department. Updated for 2026/2027 session by Ikeh Dominion, FUOYE student.",
    images: [OG_IMAGE],
    creator: "@tobixtechnology",
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
}

export default async function AdmissionPage() {
  const supabase = await createClient()
  const [{ data: faculties }, { data: departments }, { academicYear }] = await Promise.all([
    supabase.from("faculties").select("*").order("name"),
    supabase.from("departments").select("*").order("name"),
    getSiteConfig(),
  ])

  const depts = departments ?? []

  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `FUOYE JAMB Cut-off Marks ${academicYear}`,
    description: `JAMB cut-off marks and Post-UTME scores for all faculties and departments at Federal University Oye-Ekiti (FUOYE) for the ${academicYear} academic session.`,
    url: PAGE_URL,
    creator: { "@type": "Person", name: "Ikeh Dominion", url: "https://tobixtech.name.ng" },
    publisher: { "@type": "Organization", name: "Tobix Technology", url: "https://tobixtech.name.ng" },
    license: "https://creativecommons.org/licenses/by/4.0/",
    keywords: ["FUOYE", "JAMB", "cut-off marks", "Post-UTME", "Federal University Oye-Ekiti", "Nigeria university admission"],
    temporalCoverage: academicYear,
    spatialCoverage: { "@type": "Place", name: "Federal University Oye-Ekiti, Oye-Ekiti, Ekiti State, Nigeria" },
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `What is FUOYE cut-off mark for ${academicYear.split("/")[0]}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `The FUOYE general JAMB cut-off mark for ${academicYear} is 160. Competitive courses such as Software Engineering, Law, and Medicine typically require scores of 200 and above. Use the search tool at tobixtech.name.ng/admission to check your specific department's requirement.`,
        },
      },
      {
        "@type": "Question",
        name: `What is the cut-off mark for FUOYE Software Engineering?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `The FUOYE Software Engineering JAMB cut-off mark is typically between 200 and 220 for the ${academicYear} session. Post-UTME performance also significantly affects final admission. Check the latest figure at tobixtech.name.ng/admission.`,
        },
      },
      {
        "@type": "Question",
        name: "Does FUOYE accept 160 in JAMB?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes, FUOYE accepts a minimum JAMB score of 160 as the general institutional cut-off. However, individual departments may have higher requirements depending on competition. Always confirm your department's specific cut-off mark.",
        },
      },
      {
        "@type": "Question",
        name: "How is FUOYE aggregate score calculated?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "FUOYE aggregate score is typically calculated by combining your JAMB score (weighted) and your Post-UTME score. The exact formula may vary by year — confirm the current method on the FUOYE official website (fuoye.edu.ng) or the Tobix Technology FUOYE guide.",
        },
      },
      {
        "@type": "Question",
        name: `When is FUOYE Post-UTME ${academicYear.split("/")[0]}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `FUOYE Post-UTME ${academicYear.split("/")[0]} typically takes place between June and August after JAMB results are released. Monitor fuoye.edu.ng and tobixtech.name.ng/jamb-guide for the latest dates and registration details.`,
        },
      },
    ],
  }

  const educationalOrgSchema = {
    "@context": "https://schema.org",
    "@type": "CollegeOrUniversity",
    name: "Federal University Oye-Ekiti",
    alternateName: "FUOYE",
    url: "https://fuoye.edu.ng",
    address: { "@type": "PostalAddress", addressLocality: "Oye-Ekiti", addressRegion: "Ekiti State", addressCountry: "NG" },
    geo: { "@type": "GeoCoordinates", latitude: 7.7756, longitude: 5.2986 },
    numberOfDepartments: depts.length > 0 ? depts.length : undefined,
  }

  return (
    <>
      <Script id="schema-admission-dataset" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetSchema) }} />
      <Script id="schema-admission-faq" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <Script id="schema-fuoye-university" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(educationalOrgSchema) }} />
      <AdmissionClient faculties={faculties ?? []} departments={depts} academicYear={academicYear} />
    </>
  )
}
