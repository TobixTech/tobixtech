import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Toaster } from "@/components/ui/toaster"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  metadataBase: new URL("https://tobixtechnology.com"),
  title: {
    default: "Tobix Technology | Professional Web Development & Digital Marketing Courses",
    template: "%s | Tobix Technology",
  },
  description:
    "Master web development and digital marketing with expert-led courses by Ikeh Dominion. Specializing in React, Next.js, Facebook Ads, and modern web technologies. Join thousands of successful students.",
  keywords: [
    "web development courses",
    "digital marketing training",
    "React tutorials",
    "Next.js bootcamp",
    "Facebook ads course",
    "JavaScript programming",
    "online coding bootcamp",
    "web design training",
    "full stack development",
    "Ikeh Dominion",
    "Tobix Technology",
    "programming courses Nigeria",
    "tech education Africa",
  ],
  authors: [{ name: "Ikeh Dominion", url: "https://tobixtechnology.com" }],
  creator: "Ikeh Dominion",
  publisher: "Tobix Technology",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://tobixtechnology.com",
    siteName: "Tobix Technology",
    title: "Tobix Technology | Professional Web Development & Digital Marketing Courses",
    description:
      "Master web development and digital marketing with expert-led courses. Specializing in React, Next.js, Facebook Ads, and modern web technologies.",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Tobix Technology - Web Development & Digital Marketing Courses",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tobix Technology | Professional Web Development & Digital Marketing Courses",
    description: "Master web development and digital marketing with expert-led courses by Ikeh Dominion.",
    images: ["/og-image.jpg"],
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
  verification: {
    google: "your-google-verification-code",
    yandex: "your-yandex-verification-code",
    yahoo: "your-yahoo-verification-code",
  },
  alternates: {
    canonical: "https://tobixtechnology.com",
    languages: {
      "en-US": "https://tobixtechnology.com",
      "fr-FR": "https://tobixtechnology.com/fr",
    },
  },
  category: "education",
  classification: "Education, Technology, Web Development, Digital Marketing",
  referrer: "origin-when-cross-origin",
  generator: "Next.js",
  applicationName: "Tobix Technology",
  appleWebApp: {
    capable: true,
    title: "Tobix Technology",
    statusBarStyle: "default",
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    other: [
      {
        rel: "mask-icon",
        url: "/safari-pinned-tab.svg",
        color: "#5bbad5",
      },
    ],
  },
  other: {
    "msapplication-TileColor": "#da532c",
    "theme-color": "#ffffff",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Additional SEO Meta Tags */}
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
        <meta name="theme-color" content="#ffffff" />
        <meta name="msapplication-TileColor" content="#da532c" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="format-detection" content="telephone=no" />
        <meta httpEquiv="x-ua-compatible" content="ie=edge" />

        {/* Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "EducationalOrganization",
              name: "Tobix Technology",
              description: "Professional web development and digital marketing courses",
              url: "https://tobixtechnology.com",
              logo: "https://tobixtechnology.com/logo.png",
              founder: {
                "@type": "Person",
                name: "Ikeh Dominion",
              },
              address: {
                "@type": "PostalAddress",
                addressCountry: "Nigeria",
              },
              sameAs: [
                "https://twitter.com/tobixtechnology",
                "https://facebook.com/tobixtechnology",
                "https://linkedin.com/company/tobixtechnology",
              ],
              offers: {
                "@type": "Course",
                name: "Web Development & Digital Marketing Courses",
                description: "Comprehensive courses in React, Next.js, Facebook Ads, and more",
                provider: {
                  "@type": "Organization",
                  name: "Tobix Technology",
                },
              },
            }),
          }}
        />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <Navigation />
          <main className="pt-16">{children}</main>
          <Footer />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
