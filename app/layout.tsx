import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import Head from 'next/head'

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Tobix Technology - A Tech company By Ikeh Dominion | Web Development & Digital Marketing Courses",
  description: "Learn web development and digital marketing from industry experts Ikeh Dominion and Tobix Technology. Master React, Next.js, and advertising platforms like Facebook Ads, Google Ads, TikTok Ads, and more.",
  keywords: [
    "Ikeh Dominion",
    "Tobix Technology",
    "Tobix Tech",
    "web development",
    "digital marketing",
    "React",
    "Next.js",
    "Facebook Ads",
    "Google Ads",
    "TikTok Ads",
    "online courses",
    "programming",
    "advertising",
  ],
  authors: [{ name: "Tobix Technology", url: "https:                            
  creator: "Ikeh Dominion",
  publisher: "Tobix Technology",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.tobixtech.name.ng",
    siteName: "Tobix Technology",
    title: "Tobix Technology - A Tech company By Ikeh Dominion | Web Development & Digital Marketing Courses",
    description: "Learn web development and digital marketing from industry experts Ikeh Dominion and Tobix Technology. Master modern technologies and advertising platforms.",
    images: [
      {
        url: "/placeholder-logo.png",
        width: 1200,
        height: 630,
        alt: "Tobix Technology",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tobix Technology - A Tech company By Ikeh Dominion | Web Development & Digital Marketing Courses",
    description: "Learn web development and digital marketing from industry experts Ikeh Dominion and Tobix Technology. Master modern technologies and advertising platforms.",
    images: ["/placeholder-logo.png"],
    creator: "@tobixtech",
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
      { url: "/favicon.ico" },
      { url: "/favicon-16x16.jpg", sizes: "16x16", type: "image/jpeg" },
      { url: "/favicon-32x32.jpg", sizes: "32x32", type: "image/jpeg" },
    ],
    apple: [{ url: "/apple-touch-icon.jpg", sizes: "180x180", type: "image/jpeg" }],
  },
  manifest: "/site.webmanifest",
  generator: 'v0.app',
  other: {
    'google-site-verification': 'KsHLVKImP75WO9cPCvAMo6LNrIctfONwIOWxvzYiUEI',
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <Head>
        <script src="https:                                              
      </Head>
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

