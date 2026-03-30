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

export const metadata: Metadata = {
  title: "Ikeh Dominion – Tobix Technology | Web Development & Digital Marketing Courses",
  description:
    "Master web development and digital marketing with Tobix Technology. Learn React, Next.js, Google Ads, Facebook Ads, TikTok Ads, Pinterest Ads, and more from industry expert Ikeh Dominion.",
  keywords: [
    "web development",
    "digital marketing",
    "React",
    "Next.js",
    "Facebook Ads",
    "Google Ads",
    "TikTok Ads",
    "Pinterest Ads",
    "Snapchat Ads",
    "online courses",
    "programming",
    "advertising",
    "Ikeh Dominion",
    "Tobix Technology",
    "moBix",
    "moBix TV",
    "streaming",
    "tobix",
    "tech",
    "dominion",
    "ikeh",
    "full-stack developer",
    "digital marketing expert",
    "web developer Nigeria",
    "tech courses",
    "ads management",
  ],
  authors: [{ name: "Ikeh Dominion – Tobix Technology", url: "https://tobixtech.name.ng" }],
  creator: "Ikeh Dominion",
  publisher: "Tobix Technology",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://tobixtech.name.ng",
    siteName: "Tobix Technology",
    title: "Ikeh Dominion – Tobix Technology | Web Development & Digital Marketing Courses",
    description:
      "Master web development and digital marketing with Tobix Technology. Learn from industry expert Ikeh Dominion.",
    images: [
      {
        url: "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg",
        width: 1200,
        height: 630,
        alt: "Ikeh Dominion - Tobix Technology",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ikeh Dominion – Tobix Technology | Web Development & Digital Marketing Courses",
    description:
      "Master web development and digital marketing with Tobix Technology. Learn from industry expert Ikeh Dominion.",
    images: [
      "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg",
    ],
    creator: "@tobixtechnology",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-light-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-dark-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/apple-icon.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/apple-touch-icon.jpg", sizes: "180x180", type: "image/jpeg" },
    ],
  },
  manifest: "/site.webmanifest",
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="google-site-verification" content="KsHLVKImP75WO9cPCvAMo6LNrIctfONwIOWxvzYiUEI" />
        <meta name="author" content="Ikeh Dominion" />
        <meta name="creator" content="Ikeh Dominion" />
        <script src="https://js.paystack.co/v1/inline.js" async></script>

        <Script
          id="schema-person"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: "Ikeh Dominion",
              url: "https://tobixtech.name.ng",
              image:
                "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg",
              description: "Full-Stack Web Developer and Digital Marketing Expert. Founder of Tobix Technology.",
              jobTitle: "Web Developer & Digital Marketing Expert",
              worksFor: {
                "@type": "Organization",
                name: "Tobix Technology",
                url: "https://tobixtech.name.ng",
              },
              sameAs: [
                "https://linkedin.com/in/ikeh-dominion",
                "https://github.com/ikeh-dominion",
                "https://x.com/tobixtechnology",
              ],
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "Customer Service",
                email: "tobixtech@gmail.com",
              },
            }),
          }}
        />

        <Script
          id="schema-org"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "Tobix Technology",
              url: "https://tobixtech.name.ng",
              logo: "https://tobixtech.name.ng/favicon.ico",
              description:
                "Web development and digital marketing courses founded by Ikeh Dominion. Learn React, Next.js, Google Ads, Facebook Ads, TikTok Ads, Pinterest Ads, and Snapchat Ads. Building innovative projects like moBix TV and FrixTalk.",
              foundingDate: "2019",
              founder: {
                "@type": "Person",
                name: "Ikeh Dominion",
              },
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "Customer Service",
                email: "tobixtech@gmail.com",
              },
              owns: [
                {
                  "@type": "SoftwareApplication",
                  name: "FrixTalk",
                  url: "https://frixtalk.space",
                  description: "Mental wellness communication platform",
                },
                {
                  "@type": "SoftwareApplication",
                  name: "moBix TV",
                  url: "https://mobixtv.online",
                  description: "Premium streaming entertainment platform",
                },
              ],
              sameAs: [
                "https://linkedin.com/company/tobix-technology",
                "https://github.com/tobix-technology",
                "https://x.com/tobixtechnology",
              ],
            }),
          }}
        />

        <Script
          id="schema-website"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "Tobix Technology",
              url: "https://tobixtech.name.ng",
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: "https://tobixtech.name.ng/search?q={search_term_string}",
                },
                query_input: "required name=search_term_string",
              },
            }),
          }}
        />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <div className="relative min-h-screen flex flex-col">
            <div className="fixed inset-0 bg-gradient-to-br from-cyan-50 via-blue-50 to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 -z-10" />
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
