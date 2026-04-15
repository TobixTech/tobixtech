import type { Metadata } from "next"
import AuthorityClientPage from "./client-page"

// Metadata for E-E-A-T signals
export const metadata: Metadata = {
  title: "Ikeh Dominion — FUOYE Software Engineering Student, Developer & Digital Marketing Expert | Tobix Technology",
  description:
    "Ikeh Dominion is a Software Engineering student at Federal University Oye-Ekiti (FUOYE) and founder of Tobix Technology. Expert in full-stack web development, Google Ads, Facebook Ads, TikTok Ads, and building EdTech tools for Nigerian students. Courses available online.",
  keywords: [
    "Ikeh Dominion",
    "Ikeh Dominion FUOYE",
    "Ikeh Dominion developer",
    "Ikeh Dominion Tobix Technology",
    "Tobix Technology founder",
    "FUOYE Software Engineering",
    "web developer Nigeria",
    "digital marketing expert Nigeria",
    "Google Ads specialist Nigeria",
    "Facebook Ads expert Nigeria",
    "TikTok Ads Nigeria",
    "full stack developer Nigeria",
    "EdTech Nigeria",
    "FUOYE student platform",
    "Nigerian tech entrepreneur",
  ],
  alternates: { canonical: "https://tobixtech.name.ng/about-authority" },
  openGraph: {
    title: "Ikeh Dominion — FUOYE Student, Developer & Founder of Tobix Technology",
    description: "Software Engineering student at FUOYE, full-stack developer, digital marketing expert. Founder of Tobix Technology — Nigeria's FUOYE student platform.",
    type: "profile",
    url: "https://tobixtech.name.ng/about-authority",
    images: [
      {
        url: "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg",
        width: 1200,
        height: 630,
        alt: "Ikeh Dominion — Tobix Technology",
      },
    ],
  },
}

export default function AuthorityPage() {
  return <AuthorityClientPage />
}
