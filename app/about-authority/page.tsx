import type { Metadata } from "next"
import AuthorityClientPage from "./client-page"

// Metadata for E-E-A-T signals
export const metadata: Metadata = {
  title: "About Ikeh Dominion - Web Developer & Digital Marketing Expert | Tobix Technology",
  description:
    "Learn about Ikeh Dominion, founder of Tobix Technology. Expertise in web development, digital marketing, Google Ads, Facebook Ads, and online courses. 5+ years of experience helping businesses succeed.",
  keywords: [
    "Ikeh Dominion biography",
    "Tobix Technology founder",
    "web developer Nigeria",
    "digital marketing expert",
    "Google Ads specialist",
    "Facebook Ads expert",
    "web development courses",
    "digital marketing courses",
    "tech entrepreneur",
  ],
  openGraph: {
    title: "About Ikeh Dominion - Web Developer & Digital Marketing Expert",
    description: "Discover the expertise and background of Ikeh Dominion, founder of Tobix Technology",
    type: "profile",
    url: "https://tobixtech.name.ng/about-authority",
    images: [
      {
        url: "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg",
        width: 1200,
        height: 630,
      },
    ],
  },
}

export default function AuthorityPage() {
  return <AuthorityClientPage />
}
