import type React from "react"
import type { Metadata } from "next"
import Script from "next/script"
import { Inter } from "next/font/google"
import "./globals.css"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { TobixEducationalOrgLd } from "@/components/seo/json-ld"
import { ScreeningCalculatorProvider } from "@/components/screening-calculator"
import { UserTrackingProvider } from "@/components/user-tracking-provider"
import { InterstitialAdManager } from "@/components/interstitial-ad-manager"
import { SitewideAdPlacements } from "@/components/ads/sitewide-ad-placements"
import { WeeklyFeedbackPrompt } from "@/components/weekly-feedback-prompt"

const inter = Inter({ subsets: ["latin"] })

const BASE_URL = "https://tobixfuoye.com.ng"
// Image of Ikeh Dominion — served from the SAME origin as the site. Google's
// image crawler strongly prefers same-origin images; the previous Vercel Blob
// URL was on a different domain which is why the photo kept dropping out of
// image search results. Keep this relative path; NEVER point this back to
// an external blob URL again.
const OG_IMAGE = `${BASE_URL}/tbxfuoye.png`
const IKEH_PHOTO_URL = `${BASE_URL}/ikeh-dominion.jpg`
const LOGO_URL = IKEH_PHOTO_URL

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
    "FUOYE accommodation 2026",
    "FUOYE accommodation 2026 2027",
    "student accommodation near FUOYE",
    "rooms near Federal University Oye-Ekiti",
    "FUOYE hostel 2026 2027",
    "cheap rooms Oye-Ekiti",
    "off-campus accommodation FUOYE",
    "student housing Oye-Ekiti Ekiti State",
    "self contained room FUOYE",
    "FUOYE roommate finder",
    // FUOYE admissions (high search volume)
    "FUOYE cut-off marks 2026",
    "FUOYE cut-off marks 2026 2027",
    "FUOYE JAMB cut-off 2026 2027",
    "Federal University Oye-Ekiti admission",
    "FUOYE post UTME 2026",
    "FUOYE admission requirements 2026 2027",
    "FUOYE Software Engineering cut-off mark",
    "FUOYE departments cut-off marks",
    "JAMB score for FUOYE",
    "JAMB update 2026",
    "JAMB registration 2026",
    "how to get into FUOYE",
    // FUOYE general
    "Federal University Oye-Ekiti",
    "FUOYE student guide",
    "FUOYE student community",
    "life at FUOYE",
    "FUOYE news 2026",
    "FUOYE information",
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
  // Favicon — ONLY the official Tobix Tech logo (/tobix-logo.jpg). Per request,
  // every browser tab, bookmark, home-screen and PWA shortcut should show this
  // single image. The ?v=4 cache-bust forces browsers to discard any previously
  // cached icon (icon.svg, favicon.ico, apple-icon.png, icon-dark-32x32.png).
  // Bump the "v" number again if you replace the logo file.
  icons: {
    icon: [{ url: "/tobix-logo.jpg?v=4", type: "image/jpeg" }],
    shortcut: "/tobix-logo.jpg?v=4",
    apple: [{ url: "/tobix-logo.jpg?v=4", type: "image/jpeg" }],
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
        <meta name="google-adsense-account" content="ca-pub-5476195682810266" />
        <Script id="adsense-global" strategy="beforeInteractive" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5476195682810266" crossOrigin="anonymous" />
        <meta name="geo.region" content="NG-EK" />
        <meta name="geo.placename" content="Oye-Ekiti, Ekiti State, Nigeria" />
        <meta name="geo.position" content="7.7756;5.2986" />
        <meta name="ICBM" content="7.7756, 5.2986" />
        {/* SINGLE-SOURCE favicon — only /tobix-logo.jpg. We deliberately do NOT
            list icon.svg / favicon.ico / icon-dark-32x32.png / apple-icon.png
            anymore so browsers can't fall back to the old cached icons that kept
            reappearing. The ?v=4 query string is the cache-bust; bump it if you
            ever replace the logo file. */}
        <link rel="icon" href="/tobix-logo.jpg?v=4" type="image/jpeg" />
        <link rel="shortcut icon" href="/tobix-logo.jpg?v=4" type="image/jpeg" />
        <link rel="apple-touch-icon" href="/tobix-logo.jpg?v=4" />
        <script src="https://js.paystack.co/v1/inline.js" async></script>

        {/* Person Schema — Ikeh Dominion */}
        <Script id="schema-person" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          name: "Ikeh Dominion",
          url: BASE_URL,
          image: OG_IMAGE,
          description: "Ikeh Dominion is a Full-Stack Web Developer, Digital Marketing Expert, and Software Engineering student at Federal University Oye-Ekiti (FUOYE). He is the founder of Tobix Technology — a Nigerian EdTech platform he built specifically to make life easier for incoming FUOYE students. He built an AI-powered accommodation finder (tobixfuoye.com.ng/accommodation) to help students find and negotiate verified rooms near FUOYE campus, a JAMB cut-off marks database covering all departments and faculties (tobixfuoye.com.ng/admission), a step-by-step JAMB admission guide (tobixfuoye.com.ng/jamb-guide), and a student community platform — all free tools designed to solve real problems he experienced as a FUOYE student himself.",
          jobTitle: "Full-Stack Developer & Digital Marketing Expert",
          alumniOf: { "@type": "CollegeOrUniversity", name: "Federal University Oye-Ekiti", alternateName: "FUOYE", url: "https://fuoye.edu.ng" },
          worksFor: { "@type": "Organization", name: "Tobix Technology", url: BASE_URL },
          knowsAbout: ["Web Development", "React", "Next.js", "Digital Marketing", "Google Ads", "Facebook Ads", "TikTok Ads", "FUOYE accommodation finder", "FUOYE cut-off marks", "FUOYE JAMB admissions guide", "student tools Nigeria"],
          hasCreativeWork: [
            { "@type": "WebApplication", name: "FUOYE AI Accommodation Finder", url: `${BASE_URL}/accommodation`, description: "AI-powered tool for finding and negotiating verified student accommodation near FUOYE campus in Oye-Ekiti." },
            { "@type": "WebApplication", name: "FUOYE Cut-off Marks Database", url: `${BASE_URL}/admission`, description: "Complete JAMB cut-off marks for all FUOYE departments and faculties, updated each session." },
            { "@type": "WebApplication", name: "FUOYE JAMB Admission Guide", url: `${BASE_URL}/jamb-guide`, description: "Step-by-step guide from JAMB registration to FUOYE clearance, written by a FUOYE student." },
          ],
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

        {/* ImageObject Schema — gives Google Image Search a clean, standalone
            record of Ikeh Dominion's photo. Published separately from the Person
            schema so the image itself can be indexed, crawled, and shown as its
            own result in Google Images / AI Overviews image carousels. */}
        <Script id="schema-ikeh-image" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ImageObject",
          "@id": `${BASE_URL}/#ikeh-dominion-photo`,
          contentUrl: IKEH_PHOTO_URL,
          url: IKEH_PHOTO_URL,
          name: "Ikeh Dominion — Founder of Tobix Technology",
          caption: "Ikeh Dominion, FUOYE Software Engineering student and founder of Tobix Technology",
          description: "Official profile photo of Ikeh Dominion — Full-Stack Developer, Digital Marketing Expert, and Software Engineering student at Federal University Oye-Ekiti (FUOYE). Founder of Tobix Technology.",
          creditText: "Tobix Technology",
          creator: { "@type": "Person", name: "Ikeh Dominion", url: BASE_URL },
          copyrightHolder: { "@type": "Organization", name: "Tobix Technology", url: BASE_URL },
          copyrightNotice: "© Tobix Technology. All rights reserved.",
          license: `${BASE_URL}/privacy`,
          acquireLicensePage: `${BASE_URL}/contact`,
          creditRecipient: "Ikeh Dominion",
          representativeOfPage: true,
          width: 1200,
          height: 1500,
          encodingFormat: "image/jpeg",
          keywords: "Ikeh Dominion, Tobix Technology founder, FUOYE student, Nigerian developer, Ikeh Dominion photo",
          about: { "@type": "Person", name: "Ikeh Dominion", url: `${BASE_URL}/about` },
          subjectOf: [
            { "@type": "WebPage", url: `${BASE_URL}/about`, name: "About Ikeh Dominion" },
            { "@type": "WebPage", url: `${BASE_URL}/about-authority`, name: "Ikeh Dominion — Authority Profile" },
            { "@type": "WebPage", url: `${BASE_URL}/tobix-ai`, name: "TobixAI by Ikeh Dominion" },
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
        {/* Sitewide EducationalOrganization schema — tells Google / AI
            crawlers on every single page that Tobix Technology is the
            authoritative FUOYE student-resource org. Helps brand searches
            and qualifies the whole domain for Discussions/Forums rich
            results when individual /talk threads are indexed. */}
        <TobixEducationalOrgLd />
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
          <UserTrackingProvider>
          {/* Screening calculator provider — mounts ONE shared dialog at
              the document root so any page, any post-body $Cal$ link,
              any department card, and any future trigger can pop the
              same modal without each route bundling its own copy. */}
          <ScreeningCalculatorProvider>
            <div className="relative min-h-screen flex flex-col bg-background text-foreground">
              <Navigation />
              <main className="flex-1">{children}</main>
              <SitewideAdPlacements />
               <Footer />
            </div>
          </ScreeningCalculatorProvider>
          </UserTrackingProvider>
  <Toaster />
  <InterstitialAdManager />
          <WeeklyFeedbackPrompt />
  </ThemeProvider>
      </body>
    </html>
  )
}
