import type React from "react"
import type { Metadata } from "next"
import Script from "next/script"
import { Inter } from "next/font/google"
import "./globals.css"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"

const inter = Inter({ subsets: ["latin"] })

const BASE_URL = "https://tobixtech.name.ng"
const OG_IMAGE = "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg"
const LOGO_URL = "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/1002834394-dmIxWDzCRXfYkPAI0aJxHDDrEtbN24.jpg"

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Ikeh Dominion | Tobix Technology — FUOYE Student, Developer & Digital Marketer",
    template: "%s | Tobix Technology",
  },
  description:
    "Ikeh Dominion is a Full-Stack Developer, Digital Marketing Expert, and Software Engineering student at Federal University Oye-Ekiti (FUOYE). Founder of Tobix Technology — building tools for FUOYE students including AI-powered accommodation finder, JAMB cut-off marks guide, and professional web & digital marketing courses.",
  keywords: [
    // Personal brand
    "Ikeh Dominion",
    "Tobix Technology",
    "Tobix Tech",
    "Ikeh Dominion FUOYE",
    "Ikeh Dominion developer Nigeria",
    // FUOYE accommodation (high search volume)
    "FUOYE accommodation",
    "student accommodation near FUOYE",
    "rooms near Federal University Oye-Ekiti",
    "FUOYE hostel 2025 2026",
    "cheap rooms Oye-Ekiti",
    "off-campus accommodation FUOYE",
    "student housing Oye-Ekiti Ekiti State",
    // FUOYE admissions (high search volume)
    "FUOYE cut-off marks 2025",
    "FUOYE JAMB cut-off 2025 2026",
    "Federal University Oye-Ekiti admission",
    "FUOYE post UTME 2025",
    "FUOYE admission requirements",
    "FUOYE Software Engineering cut-off mark",
    "FUOYE departments cut-off marks",
    "JAMB score for FUOYE",
    // FUOYE general
    "Federal University Oye-Ekiti",
    "FUOYE student guide",
    "FUOYE student community",
    "life at FUOYE",
    // Courses
    "web development course Nigeria",
    "digital marketing course Nigeria",
    "Google Ads course Nigeria",
    "Facebook Ads course Nigeria",
    "TikTok Ads course Nigeria",
    "React Next.js course Nigeria",
    "online courses for Nigerian students",
  ],
  authors: [{ name: "Ikeh Dominion", url: BASE_URL }],
  creator: "Ikeh Dominion",
  publisher: "Tobix Technology",
  category: "Education, Technology, Student Resources",
  classification: "Education / Technology / Student Resources",
  alternates: {
    canonical: BASE_URL,
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: BASE_URL,
    siteName: "Tobix Technology",
    title: "Ikeh Dominion | Tobix Technology — FUOYE Student, Developer & Digital Marketer",
    description:
      "Ikeh Dominion is a FUOYE Software Engineering student and founder of Tobix Technology. Explore AI-powered FUOYE accommodation, cut-off marks, JAMB guide, web dev & digital marketing courses.",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Ikeh Dominion — Tobix Technology, FUOYE Student Developer",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@tobixtechnology",
    creator: "@tobixtechnology",
    title: "Ikeh Dominion | Tobix Technology — FUOYE Student, Developer & Digital Marketer",
    description:
      "AI-powered FUOYE accommodation, cut-off marks, JAMB guide, web dev & digital marketing courses. By Ikeh Dominion, FUOYE Software Engineering student.",
    images: [OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: LOGO_URL, type: "image/jpeg" },
      { url: "/icon-dark-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    shortcut: LOGO_URL,
    apple: [{ url: LOGO_URL, sizes: "180x180", type: "image/jpeg" }],
  },
  manifest: "/site.webmanifest",
  verification: {
    google: "KsHLVKImP75WO9cPCvAMo6LNrIctfONwIOWxvzYiUEI",
  },
  other: {
    "theme-color": "#0a7ea4",
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
  },
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="bg-background">
      <head>
        <meta name="author" content="Ikeh Dominion" />
        <meta name="geo.region" content="NG-EK" />
        <meta name="geo.placename" content="Oye-Ekiti, Ekiti State, Nigeria" />
        <meta name="geo.position" content="7.7756;5.2986" />
        <meta name="ICBM" content="7.7756, 5.2986" />
        <script src="https://js.paystack.co/v1/inline.js" async></script>

        {/* Person Schema — Ikeh Dominion */}
        <Script id="schema-person" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          name: "Ikeh Dominion",
          url: BASE_URL,
          image: OG_IMAGE,
          description: "Full-Stack Web Developer, Digital Marketing Expert, and Software Engineering student at Federal University Oye-Ekiti (FUOYE). Founder of Tobix Technology — building tools for Nigerian students and businesses.",
          jobTitle: "Full-Stack Developer & Digital Marketing Expert",
          alumniOf: { "@type": "CollegeOrUniversity", name: "Federal University Oye-Ekiti", alternateName: "FUOYE", url: "https://fuoye.edu.ng" },
          worksFor: { "@type": "Organization", name: "Tobix Technology", url: BASE_URL },
          knowsAbout: ["Web Development", "React", "Next.js", "Digital Marketing", "Google Ads", "Facebook Ads", "TikTok Ads", "FUOYE accommodation", "FUOYE admissions"],
          sameAs: ["https://linkedin.com/in/ikeh-dominion", "https://github.com/TobixTech", "https://x.com/tobixtechnology"],
          contactPoint: { "@type": "ContactPoint", contactType: "Customer Service", email: "tobixtech@gmail.com" },
        })}} />

        {/* Organization Schema — Tobix Technology */}
        <Script id="schema-org" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Tobix Technology",
          alternateName: "Tobix Tech",
          url: BASE_URL,
          logo: { "@type": "ImageObject", url: LOGO_URL, width: 180, height: 180 },
          image: OG_IMAGE,
          description: "Nigerian EdTech company founded by Ikeh Dominion, offering web development and digital marketing courses, FUOYE student tools (accommodation finder, JAMB guide, cut-off marks), and innovative software projects.",
          foundingDate: "2019",
          foundingLocation: { "@type": "Place", name: "Oye-Ekiti, Ekiti State, Nigeria" },
          founder: { "@type": "Person", name: "Ikeh Dominion" },
          contactPoint: { "@type": "ContactPoint", contactType: "Customer Service", email: "tobixtech@gmail.com", areaServed: "NG" },
          areaServed: { "@type": "Country", name: "Nigeria" },
          owns: [
            { "@type": "SoftwareApplication", name: "FrixTalk", url: "https://frixtalk.space", description: "Mental wellness communication platform" },
            { "@type": "SoftwareApplication", name: "moBix TV", url: "https://mobixtv.online", description: "Premium streaming entertainment platform" },
          ],
          sameAs: ["https://linkedin.com/company/tobix-technology", "https://github.com/TobixTech", "https://x.com/tobixtechnology"],
        })}} />

        {/* WebSite Schema with SearchAction */}
        <Script id="schema-website" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Tobix Technology",
          url: BASE_URL,
          description: "FUOYE student tools — AI accommodation finder, cut-off marks, JAMB guide — plus web development and digital marketing courses by Ikeh Dominion.",
          inLanguage: "en-NG",
          potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${BASE_URL}/admission?q={search_term_string}` }, "query-input": "required name=search_term_string" },
        })}} />

        {/* FAQPage Schema — FUOYE top searched questions */}
        <Script id="schema-faq" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            { "@type": "Question", name: "What is the JAMB cut-off mark for FUOYE 2025?", acceptedAnswer: { "@type": "Answer", text: "The general FUOYE JAMB cut-off mark for 2025/2026 is 160. However, competitive courses like Medicine, Law, and Software Engineering typically require 200 and above. Check the full department-by-department cut-off marks at tobixtech.name.ng/admission." } },
            { "@type": "Question", name: "How do I find cheap accommodation near FUOYE?", acceptedAnswer: { "@type": "Answer", text: "Tobix Technology (built by Ikeh Dominion, a FUOYE student) offers an AI-powered accommodation finder at tobixtech.name.ng/accommodation. You can browse verified listings near FUOYE campus in Oye-Ekiti and negotiate prices with TobixAI." } },
            { "@type": "Question", name: "What are the FUOYE Post-UTME requirements for 2025?", acceptedAnswer: { "@type": "Answer", text: "FUOYE Post-UTME requires a minimum JAMB score of 160. Candidates must register on the FUOYE official portal (fuoye.edu.ng), pay the screening fee, and sit for the screening exam on campus. The combined aggregate of your JAMB and Post-UTME scores determines admission." } },
            { "@type": "Question", name: "What courses does FUOYE offer?", acceptedAnswer: { "@type": "Answer", text: "Federal University Oye-Ekiti (FUOYE) offers courses in Engineering, Sciences, Social Sciences, Law, Management Sciences, Humanities, Agriculture, and Computing (including Software Engineering and Computer Science)." } },
            { "@type": "Question", name: "How much is accommodation near FUOYE?", acceptedAnswer: { "@type": "Answer", text: "Student accommodation near FUOYE in Oye-Ekiti typically ranges from NGN 30,000 to NGN 150,000 per year depending on room type (self-contained, shared room, or flat). Browse current listings at tobixtech.name.ng/accommodation and negotiate directly with AI." } },
            { "@type": "Question", name: "Who is Ikeh Dominion?", acceptedAnswer: { "@type": "Answer", text: "Ikeh Dominion is a Full-Stack Web Developer, Digital Marketing Expert, and Software Engineering student at Federal University Oye-Ekiti (FUOYE). He is the founder of Tobix Technology, a Nigerian EdTech company that builds web development courses, digital marketing training, and student tools for FUOYE students." } },
          ],
        })}} />

        {/* BreadcrumbList Schema */}
        <Script id="schema-breadcrumb" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: BASE_URL },
            { "@type": "ListItem", position: 2, name: "FUOYE Accommodation", item: `${BASE_URL}/accommodation` },
            { "@type": "ListItem", position: 3, name: "FUOYE Cut-off Marks", item: `${BASE_URL}/admission` },
            { "@type": "ListItem", position: 4, name: "JAMB Guide", item: `${BASE_URL}/jamb-guide` },
            { "@type": "ListItem", position: 5, name: "Courses", item: `${BASE_URL}/courses` },
            { "@type": "ListItem", position: 6, name: "Blog", item: `${BASE_URL}/blog` },
          ],
        })}} />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
          <div className="relative min-h-screen flex flex-col bg-background text-foreground">
            <Navigation />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
